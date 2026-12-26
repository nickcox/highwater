//! In-memory queries over one coherent revision. The caller supplies one
//! entry per session, in stable order, without catalogue or list filters.
mod calendar;
pub mod figures;

use crate::{
    domain::Harness,
    statistics::{CallSubtotal, Daily, Totals},
};
pub use calendar::{Grain, Interval, Period};
use chrono::NaiveDate as Date;
pub use figures::{Figures, Metric, Missing};
use std::collections::{BTreeMap, BTreeSet};

pub struct Session<'a> {
    pub key: &'a str,
    pub project: Option<&'a str>,
    pub agent: Harness,
    /// Catalogue ownership is known even before the daily read finishes.
    pub is_child: bool,
    /// None if neither read is available. The caller retains the reason.
    pub daily: Option<&'a Daily>,
}

#[derive(Default)]
pub struct Filters<'a> {
    // Outer None is unfiltered, Some(None) selects the unnamed group.
    pub project: Option<Option<&'a str>>,
    pub agent: Option<Harness>,
    pub model: Option<Option<&'a str>>,
    pub provider: Option<Option<&'a str>>,
}

#[derive(Clone, Copy, Default, serde::Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum Dimension {
    #[default]
    Project,
    Agent,
    Model,
    Provider,
}

#[derive(Clone, Copy)]
pub enum Selection {
    Range,
    /// The first included date of a chart interval, even on another page.
    Interval(Date),
    Undated,
}

pub struct Query<'a> {
    pub period: Period,
    pub grain: Grain,
    pub selection: Selection,
    pub filters: Filters<'a>,
    pub group: Dimension,
    pub metric: Metric,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    InvalidRange,
    InvalidSelection,
    UnsafeCount,
    DuplicateSession,
    PageTooLarge,
}

pub const MAX_POINTS: usize = 4096;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum Group<'a> {
    // Harness::as_str for Agent. None means No project or an unknown target.
    Key(Option<&'a str>),
    Other,
}

pub struct Row<'a> {
    pub key: &'a str,
    /// Matching direct call counts by exact model name, including unnamed calls.
    pub models: BTreeMap<Option<&'a str>, u64>,
    pub totals: Totals,
}

pub struct Point {
    pub interval: Interval,
    pub figures: Figures,
    /// Same order as Report::series, including groups with no activity here.
    pub groups: Vec<Figures>,
}

pub struct Report<'a> {
    pub range: Option<Interval>,
    pub selected: Option<Interval>,
    pub intervals: usize,
    pub series: Vec<Group<'a>>,
    pub chart: Vec<Point>,
    pub undated: Figures,
    pub figures: Figures,
    pub breakdown: Vec<(Group<'a>, Figures)>,
    pub rows: Vec<Row<'a>>,
}

#[derive(Default)]
struct Reads<'a> {
    overall: Missing,
    groups: BTreeMap<Group<'a>, Missing>,
}

impl Missing {
    fn add(&mut self, other: Self) {
        self.calls += other.calls;
        self.prompts += other.prompts;
    }
}

#[derive(Default)]
struct Bucket<'a> {
    overall: Figures,
    groups: BTreeMap<Group<'a>, Figures>,
}

#[derive(Clone, Copy)]
enum Event<'a> {
    Call(&'a CallSubtotal),
    Prompts(u64),
}

impl<'a> Bucket<'a> {
    fn add(
        &mut self,
        index: usize,
        group: Option<Group<'a>>,
        event: Event<'a>,
    ) -> Result<(), Error> {
        self.overall.add(index, event)?;
        if let Some(group) = group {
            self.groups.entry(group).or_default().add(index, event)?;
        }
        Ok(())
    }

    fn point(
        mut self,
        interval: Interval,
        series: &[Group<'a>],
        reads: &Reads,
        shared: bool,
    ) -> Point {
        self.overall.missing = reads.overall;
        let groups = series
            .iter()
            .map(|key| {
                let mut group = self.groups.remove(key).unwrap_or_default();
                group.finish(*key, &self.overall, reads, shared);
                group
            })
            .collect();
        Point {
            interval,
            figures: self.overall,
            groups,
        }
    }

    fn rank(
        mut self,
        metric: Metric,
        reads: &Reads,
        shared: bool,
    ) -> (Figures, Vec<(Group<'a>, Figures)>) {
        self.overall.missing = reads.overall;
        for (key, group) in &mut self.groups {
            group.finish(*key, &self.overall, reads, shared);
        }
        let mut groups: Vec<_> = self.groups.into_iter().collect();
        groups.sort_unstable_by(|(ka, a), (kb, b)| {
            // Measurements are finite and non-negative. Unknowns follow zero.
            b.value(metric)
                .unwrap_or(-1.)
                .total_cmp(&a.value(metric).unwrap_or(-1.))
                .then(ka.cmp(kb))
        });
        (self.overall, groups)
    }
}

impl Figures {
    fn finish(&mut self, key: Group, overall: &Figures, reads: &Reads, shared: bool) {
        if shared {
            self.prompts = overall.prompts;
            self.missing = reads.overall;
        } else {
            self.missing = reads.groups.get(&key).copied().unwrap_or_default();
        }
    }

    fn add(&mut self, index: usize, event: Event) -> Result<(), Error> {
        match event {
            Event::Call(call) => self.calls(index, &call.totals),
            Event::Prompts(n) => figures::count(&mut self.prompts, n),
        }
    }
}

impl Query<'_> {
    fn session_group<'a>(&self, session: &Session<'a>) -> Option<Group<'a>> {
        match self.group {
            Dimension::Project => Some(Group::Key(session.project)),
            Dimension::Agent => Some(Group::Key(Some(session.agent.as_str()))),
            Dimension::Model | Dimension::Provider => None,
        }
    }

    fn events<'a>(
        &self,
        session: &Session<'a>,
        mut visit: impl FnMut(Option<Date>, Option<Group<'a>>, Event<'a>) -> Result<(), Error>,
    ) -> Result<(), Error> {
        let Some(daily) = session.daily else {
            return Ok(());
        };
        let own = self.session_group(session);
        if let Some(calls) = &daily.calls {
            for call in calls {
                if call.totals.calls == 0 {
                    continue;
                }
                let model = call.model.as_deref();
                let provider = call.provider.as_deref();
                if self.filters.model.is_some_and(|m| m != model)
                    || self.filters.provider.is_some_and(|p| p != provider)
                {
                    continue;
                }
                let group = match self.group {
                    Dimension::Model => Some(Group::Key(model)),
                    Dimension::Provider => Some(Group::Key(provider)),
                    _ => own,
                };
                visit(call.date, group, Event::Call(call))?;
            }
        }
        if let Some(prompts) = daily.prompts.as_ref().filter(|_| !session.is_child) {
            for (&day, &n) in prompts {
                if n != 0 {
                    visit(day, own, Event::Prompts(n))?;
                }
            }
        }
        Ok(())
    }

    /// Offset and limit count chart intervals only. The caller can request
    /// zero points for a breakdown or a row page. No empty dates outside the
    /// requested page are materialised.
    pub fn run<'a>(
        &self,
        sessions: &[Session<'a>],
        today: Date,
        offset: usize,
        limit: usize,
    ) -> Result<Report<'a>, Error> {
        let fixed = self.period.resolve(today)?;
        let mut range = fixed;
        let mut reads = Reads::default();
        let mut full = Bucket::default();
        let mut undated = Figures::default();
        let shared = matches!(self.group, Dimension::Model | Dimension::Provider);
        let mut keys = BTreeSet::new();
        let included = sessions.iter().enumerate().filter(|(_, s)| {
            self.filters.project.is_none_or(|p| p == s.project)
                && self.filters.agent.is_none_or(|a| a == s.agent)
        });
        for (i, session) in included.clone() {
            if !keys.insert(session.key) {
                return Err(Error::DuplicateSession);
            }
            let missing = Missing {
                calls: usize::from(session.daily.and_then(|d| d.calls.as_ref()).is_none()),
                prompts: usize::from(
                    !session.is_child && session.daily.and_then(|d| d.prompts.as_ref()).is_none(),
                ),
            };
            reads.overall.add(missing);
            if let Some(group) = self.session_group(session) {
                reads.groups.entry(group).or_default().add(missing);
            }
            self.events(session, |date, group, event| {
                let Some(day) = date else {
                    return undated.add(i, event);
                };
                if fixed.is_none_or(|r| r.contains(day)) {
                    Interval::include(&mut range, day);
                    full.add(i, group, event)?;
                }
                Ok(())
            })?;
        }
        undated.missing = reads.overall;
        let (overall, ranked) = full.rank(self.metric, &reads, shared);
        let mut series: Vec<_> = ranked.iter().take(5).map(|(key, _)| *key).collect();
        if ranked.len() > 5 {
            series.push(Group::Other);
            let mut other = Missing::default();
            for (key, _) in &ranked[5..] {
                if let Some(missing) = reads.groups.get(key) {
                    other.add(*missing);
                }
            }
            reads.groups.insert(Group::Other, other);
        }
        let intervals = range.map_or(0, |r| self.grain.index(r.start, r.end) + 1);
        let selected = match self.selection {
            Selection::Range => range,
            Selection::Undated => None,
            Selection::Interval(day) => {
                let r = range
                    .filter(|r| r.contains(day))
                    .ok_or(Error::InvalidSelection)?;
                let span = self.grain.interval(r, self.grain.index(r.start, day))?;
                if day != span.start {
                    return Err(Error::InvalidSelection);
                }
                Some(span)
            }
        };
        let end = intervals.min(offset.saturating_add(limit));
        if end.saturating_sub(offset) > MAX_POINTS {
            return Err(Error::PageTooLarge);
        }
        let mut page: Vec<_> = (offset..end).map(|_| Bucket::default()).collect();
        let mut focus = Bucket::default();
        let mut rows = Vec::new();
        // Revisit contributions after ranking. This avoids storing every
        // group on every date and counts a session in Other at most once.
        for (i, session) in included {
            let mut row = Row {
                key: session.key,
                models: BTreeMap::new(),
                totals: Totals::default(),
            };
            self.events(session, |date, group, event| {
                if let (Some(day), Some(r)) = (date, range) {
                    if !r.contains(day) {
                        return Ok(());
                    }
                    let index = self.grain.index(r.start, day);
                    if (offset..end).contains(&index) {
                        let series_key = group.map(|key| {
                            if series.contains(&key) {
                                key
                            } else {
                                Group::Other
                            }
                        });
                        page[index - offset].add(i, series_key, event)?;
                    }
                }
                let matches = match (date, selected) {
                    (None, _) => matches!(self.selection, Selection::Undated),
                    (Some(day), Some(r)) => r.contains(day),
                    _ => false,
                };
                if matches {
                    if !matches!(self.selection, Selection::Range) {
                        focus.add(i, group, event)?;
                    }
                    if let Event::Call(call) = event {
                        let count = row.models.entry(call.model.as_deref()).or_default();
                        figures::count(count, call.totals.calls)?;
                        figures::merge(&mut row.totals, &call.totals)?;
                    }
                }
                Ok(())
            })?;
            if row.totals.calls != 0 {
                rows.push(row);
            }
        }
        let mut chart = Vec::new();
        if let Some(r) = range {
            for (index, bucket) in (offset..end).zip(page) {
                chart.push(bucket.point(self.grain.interval(r, index)?, &series, &reads, shared));
            }
        }
        let (figures, breakdown) = if matches!(self.selection, Selection::Range) {
            (overall, ranked)
        } else {
            focus.rank(self.metric, &reads, shared)
        };
        Ok(Report {
            range,
            selected,
            intervals,
            series,
            chart,
            undated,
            figures,
            breakdown,
            rows,
        })
    }
}

#[cfg(test)]
mod tests;
