//! What the published report keeps when the session list or a source changes.
use super::*;
use std::{collections::BTreeMap, io::Write};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Shown {
    Read(u64),
    /// Waiting for a newer read, with the prompts last read.
    Earlier(u64),
    Pending,
    Changed,
    Conflict,
    Unavailable,
}
use Shown::*;

fn prompts(daily: &Daily) -> u64 {
    daily.prompts.as_ref().unwrap()[&None]
}

/// What the published report shows for each listed file, by name.
fn shown(catalog: &SessionCatalog) -> BTreeMap<String, Shown> {
    let snapshot = catalog.snapshot().unwrap();
    let published = snapshot.statistics.expect("published report");
    published
        .rows()
        .map(|(index, result)| {
            let state = match (published.earlier(index), result) {
                (Some(daily), None | Some(Err(StatisticsError::Changed))) => {
                    Earlier(prompts(daily))
                }
                (Some(_), _) => panic!("earlier figures beside a result"),
                (None, None) => Pending,
                (None, Some(Ok(daily))) => Read(prompts(daily)),
                (None, Some(Err(StatisticsError::Changed))) => Changed,
                (None, Some(Err(StatisticsError::Conflict))) => Conflict,
                (None, Some(Err(StatisticsError::Unavailable))) => Unavailable,
            };
            (snapshot.sessions[index].file_name.clone(), state)
        })
        .collect()
}

fn all(states: &[(&str, Shown)]) -> BTreeMap<String, Shown> {
    states
        .iter()
        .map(|(name, state)| (name.to_string(), *state))
        .collect()
}

/// Append `count` prompts to the selected branch of a Pi log.
fn append(path: &Path, from: usize, count: usize) {
    let mut file = fs::OpenOptions::new().append(true).open(path).unwrap();
    for i in from..from + count {
        let parent = if i == 0 {
            "b".into()
        } else {
            format!("n{}", i - 1)
        };
        writeln!(file, r#"{{"type":"message","id":"n{i}","parentId":"{parent}","message":{{"role":"user","content":[{{"type":"text","text":"again"}}]}}}}"#).unwrap();
    }
}

/// Sessions `0.jsonl`, `1.jsonl` and so on, with 1, 2 and so on prompts, all read.
struct Loaded {
    f: Fixture,
    scanner: MixedScanner,
    catalog: SessionCatalog,
    worker: Worker,
}

impl Loaded {
    fn new(count: usize) -> Self {
        let f = Fixture::new(count);
        for i in 1..count {
            append(&f.sources.pi_roots[0].join(format!("{i}.jsonl")), 0, i);
        }
        let scanner = f.scanner();
        let catalog = activate(scan(&scanner), true);
        let mut worker = f.worker();
        finish(&mut worker, &catalog, &scanner);
        Self {
            f,
            scanner,
            catalog,
            worker,
        }
    }
    fn path(&self, name: &str) -> PathBuf {
        self.f.sources.pi_roots[0].join(name)
    }
    fn listed(&self) -> Vec<SessionFile> {
        let mut sessions = self.catalog.snapshot().unwrap().sessions.to_vec();
        sessions.sort_by_key(|s| s.file_name.clone());
        sessions
    }
    /// A new scan, in name order.
    fn scan(&self) -> Vec<SessionFile> {
        let mut sessions = scan(&self.scanner);
        sessions.sort_by_key(|s| s.file_name.clone());
        sessions
    }
    fn install(&self, sessions: Vec<SessionFile>) {
        self.catalog.install(sessions, true).unwrap();
    }
    /// Run one daily batch at a chosen time and publish it.
    fn batch(&mut self, now: Deadline, calendar: Calendar) {
        let snapshot = self.catalog.snapshot().unwrap();
        let stop = watch::channel(false).1;
        self.worker
            .daily_batch(&snapshot, Some(&self.scanner), &stop, now, Some(calendar));
        if let Some((scan, result)) = self.worker.daily.publication.take() {
            self.catalog.publish_statistics(scan, result);
        }
    }
}

#[test]
fn writes_never_remove_figures_and_quiet_brings_new_ones() {
    let mut t = Loaded::new(2);
    let calendar = local().unwrap();
    let path = t.path("0.jsonl");
    let start = Deadline::now();
    let mut now = start;
    // A write and a new listing every 400 ms, so the file is never quiet.
    for i in 0..7 {
        append(&path, i, 1);
        let mut sessions = t.scan();
        sessions[0].modified_at = Some(chrono::Utc::now());
        t.install(sessions);
        let expected = all(&[("0.jsonl", Earlier(1)), ("1.jsonl", Read(2))]);
        assert_eq!(shown(&t.catalog), expected, "listed {i}");
        now = start + Duration::from_millis(400 * i as u64);
        t.batch(now, calendar.clone());
        assert_eq!(shown(&t.catalog), expected, "read {i}");
    }
    // The writes stop and the file becomes quiet.
    let mut sessions = t.scan();
    sessions[0].modified_at = Some(chrono::Utc::now() - QUIET);
    t.install(sessions);
    t.batch(now + QUIET, calendar);
    assert_eq!(
        shown(&t.catalog),
        all(&[("0.jsonl", Read(8)), ("1.jsonl", Read(2))])
    );
}

#[test]
fn a_session_that_grows_keeps_its_figures_and_other_changes_remove_them() {
    // The changes are made to the second session, which has grown once: it has two prompts.
    type Change = fn(&Loaded) -> Vec<SessionFile>;
    let grown: Change = |t| {
        append(&t.path("1.jsonl"), 1, 1);
        t.scan()
    };
    let truncated: Change = |t| {
        // Back to the log before its second prompt.
        fs::write(t.path("1.jsonl"), PI.replace("example", "session1")).unwrap();
        t.scan()
    };
    let rewritten: Change = |t| {
        let mut sessions = t.listed();
        sessions[1].modified_nanos = sessions[1].modified_nanos.map(|at| at + 1);
        sessions
    };
    let replaced: Change = |t| {
        append(&t.path("1.jsonl"), 1, 1);
        let mut sessions = t.scan();
        sessions[1].started_at = Some(chrono::Utc::now());
        sessions
    };
    let new_parent: Change = |t| {
        append(&t.path("1.jsonl"), 1, 1);
        let mut sessions = t.scan();
        sessions[1].parent_reference = Some("parent".into());
        sessions
    };
    let deleted: Change = |t| {
        fs::remove_file(t.path("1.jsonl")).unwrap();
        t.scan()
    };
    for (name, change, expected) in [
        ("grown", grown, Some(Earlier(2))),
        ("truncated", truncated, Some(Pending)),
        ("rewritten", rewritten, Some(Pending)),
        ("replaced", replaced, Some(Pending)),
        ("new parent", new_parent, Some(Pending)),
        ("deleted", deleted, None),
    ] {
        let t = Loaded::new(2);
        let sessions = change(&t);
        t.install(sessions);
        assert_eq!(
            shown(&t.catalog).get("1.jsonl").copied(),
            expected,
            "{name}"
        );
    }
}

#[test]
fn a_new_zone_or_new_rules_and_a_deletion_before_the_scan_remove_earlier_figures() {
    for calendar in [
        Calendar::new("different", b"rules"),
        Calendar::new(&local().unwrap().zone, b"new rules"),
    ] {
        let t = Loaded::new(1);
        append(&t.path("0.jsonl"), 0, 1);
        let mut sessions = t.scan();
        sessions[0].modified_at = Some(chrono::Utc::now());
        t.install(sessions);
        assert_eq!(shown(&t.catalog), all(&[("0.jsonl", Earlier(1))]));
        // The worker notices the calendar before any request has.
        let snapshot = t.catalog.snapshot().unwrap();
        let old = snapshot.statistics.unwrap();
        t.catalog.publish_statistics(
            snapshot.statistics_scan.unwrap(),
            Some(Arc::new(Snapshot {
                calendar,
                revision: old.revision + 1,
                rows: vec![(0, None)],
                unreadable_traces: Default::default(),
                earlier: Default::default(),
            })),
        );
        assert_eq!(shown(&t.catalog), all(&[("0.jsonl", Pending)]));
    }
    let mut t = Loaded::new(1);
    append(&t.path("0.jsonl"), 0, 1);
    let mut sessions = t.scan();
    sessions[0].modified_at = Some(chrono::Utc::now());
    t.install(sessions);
    fs::remove_file(t.path("0.jsonl")).unwrap();
    t.batch(Deadline::now(), local().unwrap());
    assert_eq!(shown(&t.catalog), all(&[("0.jsonl", Unavailable)]));
}

#[test]
fn a_new_listing_follows_sessions_rather_than_positions() {
    let mut t = Loaded::new(3);
    let read = all(&[
        ("0.jsonl", Read(1)),
        ("1.jsonl", Read(2)),
        ("2.jsonl", Read(3)),
    ]);
    assert_eq!(shown(&t.catalog), read);
    // Mark the second session's traces as unreadable.
    let flagged = |t: &Loaded| {
        let snapshot = t.catalog.snapshot().unwrap();
        let traces = &snapshot.statistics.as_ref().unwrap().unreadable_traces;
        traces
            .iter()
            .map(|&index| snapshot.sessions[index].file_name.clone())
            .collect::<Vec<_>>()
    };
    let snapshot = t.catalog.snapshot().unwrap();
    let mut marked = (*snapshot.statistics.unwrap()).clone();
    marked.revision += 1;
    marked.unreadable_traces = (0..3)
        .filter(|&i| snapshot.sessions[i].file_name == "1.jsonl")
        .collect();
    t.catalog
        .publish_statistics(snapshot.statistics_scan.unwrap(), Some(Arc::new(marked)));
    // Reordered twice before the worker runs.
    let mut sessions = t.listed();
    sessions.reverse();
    t.install(sessions.clone());
    assert_eq!(shown(&t.catalog), read);
    assert_eq!(flagged(&t), ["1.jsonl"]);
    sessions.rotate_left(1);
    t.install(sessions);
    assert_eq!(shown(&t.catalog), read);
    assert_eq!(flagged(&t), ["1.jsonl"]);
    finish(&mut t.worker, &t.catalog, &t.scanner);

    // Becoming a child and ceasing to be one both change what counts.
    let mut sessions = t.listed();
    let others = [("0.jsonl", Read(1)), ("2.jsonl", Read(3))];
    for parent in [Some("parent".to_owned()), None] {
        sessions[1].parent_reference = parent;
        t.install(sessions.clone());
        assert_eq!(
            shown(&t.catalog),
            all(&[others[0], others[1], ("1.jsonl", Pending)])
        );
        finish(&mut t.worker, &t.catalog, &t.scanner);
    }

    // A second file claiming a session's reference, and its removal.
    let copy = t.path("copy.jsonl");
    fs::copy(t.path("0.jsonl"), &copy).unwrap();
    let mut conflicting = t.scan();
    let copied = conflicting.len() - 1;
    conflicting[copied].id = conflicting[0].id.clone();
    t.install(conflicting);
    let shown_now = shown(&t.catalog);
    assert_eq!(shown_now.values().filter(|s| **s == Conflict).count(), 1);
    assert_eq!(
        shown_now.len(),
        3,
        "the conflicting reference is shown once"
    );
    finish(&mut t.worker, &t.catalog, &t.scanner);
    fs::remove_file(copy).unwrap();
    t.install(t.scan());
    assert_eq!(
        shown(&t.catalog),
        all(&[
            ("0.jsonl", Pending),
            ("1.jsonl", Read(2)),
            ("2.jsonl", Read(3))
        ])
    );
}
