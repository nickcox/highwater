//! List controls never change the input to Query::run.
use super::*;
use crate::{
    statistics::Totals,
    statistics_query::{figures, Row},
};
use std::{cmp::Ordering, collections::HashMap};

const BRANCH_LIMIT: usize = 20;

#[derive(Deserialize, Default, Copy, Clone)]
#[serde(rename_all = "camelCase")]
enum Sort {
    #[default]
    Changed,
    Started,
    Size,
    Title,
    Project,
    Agent,
    Model,
    Calls,
    Cost,
    Peak,
    Duration,
}

#[derive(Clone, Deserialize, Default)]
#[serde(default, deny_unknown_fields, rename_all = "camelCase")]
pub(super) struct Controls {
    pub text: String,
    since: Option<chrono::DateTime<chrono::Utc>>,
    changed_today: bool,
    over: Option<f64>,
    unknown_cost: bool,
    pub catalogue: bool,
    tree: bool,
    parent: Option<String>,
    sort: Sort,
    ascending: bool,
    model_session: Option<String>,
    #[serde(deserialize_with = "object")]
    pub models: Page,
}
impl Controls {
    pub fn for_catalogue(&mut self, calendar: bool) -> bool {
        self.catalogue = true;
        if matches!(
            self.sort,
            Sort::Model | Sort::Calls | Sort::Cost | Sort::Peak
        ) {
            self.sort = Sort::Changed;
            self.ascending = false;
        }
        self.over.is_none() && !self.unknown_cost && (calendar || !self.changed_today)
    }

    pub fn validate(&self) -> Result<()> {
        if (self.changed_today && self.since.is_some())
            || self.over.is_some_and(|x| self.unknown_cost || x < 0.)
            || (!self.tree && self.parent.is_some())
            || (self.models.offset != 0 && self.model_session.is_none())
        {
            return Err("invalidRequest");
        }
        if self.text.chars().nth(1000).is_some()
            || (!self.text.trim().is_empty() && prompt_index::expression(&self.text).is_none())
        {
            return Err("invalidSearch");
        }
        Ok(())
    }
    pub(super) fn matches_change(
        &self,
        modified: Option<chrono::DateTime<chrono::Utc>>,
        today: Option<Date>,
    ) -> bool {
        if self.changed_today {
            return today.is_some()
                && modified.and_then(|at| crate::statistics::local_date(at.timestamp_millis()))
                    == today;
        }
        self.since
            .is_none_or(|since| modified.is_some_and(|at| at >= since))
    }

    fn matches(
        &self,
        e: &Entry,
        row: Option<&Row>,
        hits: &HashMap<String, String>,
        words: &[String],
        today: Option<Date>,
    ) -> bool {
        let s = e.file;
        if !self.matches_change(s.modified_at, today) {
            return false;
        }
        let cost = row.and_then(|r| figures::bounds(&r.totals));
        if self
            .over
            .is_some_and(|x| cost.is_none_or(|(lo, _)| lo <= x))
            || (self.unknown_cost && (row.is_none() || cost.is_some()))
        {
            return false;
        }
        if words.is_empty() || hits.contains_key(&s.id) {
            return true;
        }
        let names = [
            Some(s.display_name.as_str()),
            e.session.project,
            s.working_directory.as_deref(),
            s.first_prompt.as_deref(),
            s.git_branch.as_deref(),
            Some(&s.id),
            Some(&s.file_name),
        ];
        let text = names
            .into_iter()
            .flatten()
            .chain(s.git_branches.iter().map(String::as_str))
            .chain(
                row.into_iter()
                    .flat_map(|r| r.models.keys().flatten().copied()),
            )
            .collect::<Vec<_>>()
            .join(" ")
            .to_lowercase();
        words.iter().all(|w| text.contains(w))
    }
}

#[derive(Default)]
struct Branch {
    count: usize,
    totals: Totals,
    children: usize,
}
impl Branch {
    fn add(&mut self, count: usize, t: &Totals) -> Result<()> {
        self.count += count;
        figures::merge(&mut self.totals, t).map_err(|_| "unavailable")
    }
}

// Visit each descendant once, even for deep trees. Break malformed cycles
// by showing their members as roots rather than dropping matching sessions.
fn roll_up(parents: &mut [Option<usize>], branches: &mut [Branch]) -> Result<()> {
    let mut left = vec![0; parents.len()];
    for &p in parents.iter().flatten() {
        left[p] += 1;
    }
    let mut ready: Vec<_> = (0..left.len()).filter(|&i| left[i] == 0).collect();
    while let Some(i) = ready.pop() {
        if let Some(p) = parents[i] {
            if branches[i].count > 0 {
                let mut parent = std::mem::take(&mut branches[p]);
                parent.children += 1;
                parent.add(branches[i].count, &branches[i].totals)?;
                branches[p] = parent;
            }
            left[p] -= 1;
            if left[p] == 0 {
                ready.push(p)
            }
        }
    }
    for (i, n) in left.into_iter().enumerate() {
        if n != 0 {
            parents[i] = None
        }
    }
    Ok(())
}

fn compare<T: Ord>(a: Option<T>, b: Option<T>, asc: bool) -> Ordering {
    match (a, b) {
        (Some(a), Some(b)) if !asc => b.cmp(&a),
        (Some(a), Some(b)) => a.cmp(&b),
        (None, None) => Ordering::Equal,
        (None, _) => Ordering::Greater,
        (_, None) => Ordering::Less,
    }
}
// Match SessionCalls::of for display only. The query retains every raw key.
fn named_models<'r, 'a: 'r>(row: Option<&'r Row<'a>>) -> impl Iterator<Item = (&'a str, u64)> + 'r {
    row.into_iter()
        .flat_map(|r| &r.models)
        .filter_map(|(&name, &n)| {
            name.filter(|name| !name.is_empty() && *name != "<synthetic>")
                .map(|name| (name, n))
        })
}

#[derive(Clone, Copy, Default)]
struct Models<'a> {
    leading: Option<&'a str>,
    count: usize,
}

fn summary<'a>(models: impl Iterator<Item = (&'a str, u64)>) -> Models<'a> {
    let mut count = 0;
    let leading = models
        .inspect(|_| count += 1)
        .max_by_key(|&(name, n)| (n, std::cmp::Reverse(name)))
        .map(|(name, _)| name);
    Models { leading, count }
}

// Siblings on the requested level have disjoint subtrees. Accumulate one
// branch at a time, not a copy of each descendant's map at every ancestor.
fn branch_models<'a>(
    root: usize,
    children: &[Vec<usize>],
    direct: &[Option<&Row<'a>>],
) -> HashMap<&'a str, u64> {
    let mut counts = HashMap::new();
    let mut pending = vec![root];
    while let Some(i) = pending.pop() {
        for (name, n) in named_models(direct[i]) {
            // roll_up already checked the sum of all calls, including unnamed ones.
            *counts.entry(name).or_default() += n;
        }
        pending.extend(&children[i]);
    }
    counts
}

pub(super) fn page(
    r: &Request,
    entries: &[Entry],
    filters: &Filters,
    rows: &[Row],
    hits: &HashMap<String, String>,
    today: Option<Date>,
) -> Result<Value> {
    let list = &r.list;
    let by_id: HashMap<_, _> = entries
        .iter()
        .enumerate()
        .map(|(i, e)| (e.session.key, i))
        .collect();
    let mut direct = vec![None; entries.len()];
    for row in rows {
        direct[by_id[row.key]] = Some(row)
    }
    let mut parents: Vec<_> = entries
        .iter()
        .map(|e| {
            e.file
                .parent_reference
                .as_deref()
                .and_then(|id| by_id.get(id).copied())
        })
        .collect();
    let mut branches: Vec<_> = entries.iter().map(|_| Branch::default()).collect();
    let words: Vec<_> = list
        .text
        .split_whitespace()
        .map(str::to_lowercase)
        .collect();
    let mut matched = vec![false; entries.len()];
    for (i, e) in entries.iter().enumerate() {
        let browse = list.catalogue
            && filters.project.is_none_or(|p| p == e.session.project)
            && filters.agent.is_none_or(|a| a == e.session.agent);
        if (browse || direct[i].is_some()) && list.matches(e, direct[i], hits, &words, today) {
            matched[i] = true;
            if let Some(row) = direct[i] {
                branches[i].add(1, &row.totals)?
            } else {
                branches[i].count = 1
            }
        } else {
            direct[i] = None
        }
    }
    let matches = matched.iter().filter(|m| **m).count();
    let parent = list
        .parent
        .as_deref()
        .map(|id| by_id.get(id).copied().ok_or("unknownReference"))
        .transpose()?;
    if list.tree {
        roll_up(&mut parents, &mut branches)?;
    }
    let mut visible: Vec<_> = (0..entries.len())
        .filter(|&i| branches[i].count > 0 && (!list.tree || parents[i] == parent))
        .collect();
    let mut children = vec![Vec::new(); entries.len()];
    if list.tree {
        for (i, &p) in parents.iter().enumerate() {
            if let Some(p) = p {
                if branches[i].count > 0 {
                    children[p].push(i);
                }
            }
        }
    }
    let mut models = vec![Models::default(); entries.len()];
    for &i in &visible {
        models[i] = if children[i].is_empty() {
            summary(named_models(direct[i]))
        } else {
            summary(branch_models(i, &children, &direct).into_iter())
        };
    }
    let asc = list.ascending;
    visible.sort_unstable_by(|&i, &j| {
        let (a, b) = (entries[i].file, entries[j].file);
        let data = |i: usize| (branches[i].totals.calls > 0).then_some(&branches[i].totals);
        // Non-negative finite dollars sort in the same order as their unsigned bits.
        let cost = |i| data(i).and_then(figures::bounds).map(|b| b.0.to_bits());
        let duration = |i: usize| entries[i].duration();
        match list.sort {
            Sort::Changed => compare(a.modified_at, b.modified_at, asc),
            Sort::Started => compare(a.started_at, b.started_at, asc),
            Sort::Size => compare(a.byte_size, b.byte_size, asc),
            Sort::Title => compare(Some(&a.display_name), Some(&b.display_name), asc),
            Sort::Project => compare(entries[i].session.project, entries[j].session.project, asc),
            Sort::Agent => compare(Some(a.harness.as_str()), Some(b.harness.as_str()), asc),
            Sort::Model => compare(
                models[i]
                    .leading
                    .map(|name| (name, branches[i].totals.calls)),
                models[j]
                    .leading
                    .map(|name| (name, branches[j].totals.calls)),
                asc,
            ),
            Sort::Calls => compare(data(i).map(|t| t.calls), data(j).map(|t| t.calls), asc),
            Sort::Cost => compare(cost(i), cost(j), asc),
            Sort::Peak => compare(
                data(i).and_then(|t| t.peak_input),
                data(j).and_then(|t| t.peak_input),
                asc,
            ),
            Sort::Duration => compare(duration(i), duration(j), asc),
        }
        .then_with(|| b.modified_at.cmp(&a.modified_at))
        .then_with(|| a.id.cmp(&b.id))
    });
    let mut result = json!({"matches":matches,"total":visible.len()});
    let item = |&i: &usize| {
        let e = &entries[i];
        let s = e.file;
        let branch = &branches[i];
        let own = summary(named_models(direct[i]));
        let combined =
            (list.tree && branch.totals.calls > 0).then(|| output::totals(&branch.totals));
        json!({
            "id": s.id,
            "parent": parents[i].map(|p| entries[p].session.key),
            "matched": matched[i],
            "promptMatch": hits.contains_key(&s.id),
            "promptSnippet": hits.get(&s.id).filter(|_| matched[i]),
            "children": branch.children,
            "matches": branch.count,
            "metadata": {
                "title": s.display_name, "firstPrompt": s.first_prompt,
                "fallbackId": s.fallback_id,
                "isChild": s.parent_reference.is_some(),
                "project": e.session.project, "agent": s.harness,
                "gitBranch": s.git_branch,
                "gitBranches": &s.git_branches[..s.git_branches.len().min(BRANCH_LIMIT)],
                "moreBranches": s.git_branches.len().saturating_sub(BRANCH_LIMIT),
                "started": s.started_at, "changed": s.modified_at, "size": s.byte_size,
                "durationMs": e.duration(),
            },
            "read": e.status,
            "traceFallback": e.trace,
            "direct": direct[i].map(|r| output::totals(&r.totals)),
            "model": models[i].leading,
            "modelCount": models[i].count,
            "directModel": own.leading,
            "directModelCount": own.count,
            "combined": combined,
        })
    };
    result["items"] = Value::Array(r.sessions.slice(&visible)?.iter().map(item).collect());
    if let Some(id) = list.model_session.as_deref() {
        let &i = by_id.get(id).ok_or("unknownReference")?;
        if branches[i].totals.calls == 0 {
            return Err("unknownReference");
        }
        let mut counts: Vec<_> = branch_models(i, &children, &direct).into_iter().collect();
        counts.sort_unstable_by_key(|&(name, n)| (std::cmp::Reverse(n), name));
        list.models.check(counts.len())?;
        let items: Vec<_> = counts.iter()
            .skip(list.models.offset)
            .take(list.models.limit)
            .map(|(name, n)| json!({"name":name,"calls":n,"ref":reference(Dimension::Model,Some(name))}))
            .collect();
        result["models"] = json!({"total":counts.len(),"items":items});
    }
    Ok(result)
}

impl Entry<'_> {
    fn duration(&self) -> Option<i64> {
        let ms = (self.last_activity? - self.file.started_at?).num_milliseconds();
        (ms >= 0).then_some(ms)
    }
}
