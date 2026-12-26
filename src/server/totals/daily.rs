use super::*;
use calendar::Calendar;
use tokio::time::Instant as Deadline;

#[cfg(test)]
mod tests;

const MAX_BATCH: usize = 128;
const SIDECAR_INTERVAL: Duration = Duration::from_secs(2);
const RETRY_SECONDS: [u64; 3] = [3, 15, 60];

pub(in crate::server) fn local() -> Option<Calendar> {
    calendar::local()
}

type Outcome = Result<Arc<Daily>, StatisticsError>;

#[derive(Clone, Debug)]
pub(in crate::server) struct Snapshot {
    pub calendar: Calendar,
    pub revision: u64,
    /// These sessions have usable fallback calls, but the trace read failed.
    pub unreadable_traces: HashSet<usize>,
    // Indices always refer to the catalogue's current sessions.
    rows: Vec<(usize, Option<Outcome>)>,
    /// The last complete figures of sessions still waiting for a newer read, by index.
    earlier: HashMap<usize, Arc<Daily>>,
}

/// How a session's new listing compares with the one its figures were published for.
pub(in crate::server) enum Listed {
    Unchanged,
    /// A grown file or a newer database revision, as in the session list.
    Newer,
    Replaced,
}

fn complete(daily: &Daily) -> bool {
    daily.calls.is_some() && daily.prompts.is_some()
}

fn waits(row: &Option<Outcome>) -> bool {
    matches!(row, None | Some(Err(StatisticsError::Changed)))
}

impl Snapshot {
    /// The complete figures this publication shows for a session, current or earlier.
    fn last_complete(&self, index: usize) -> Option<&Arc<Daily>> {
        self.earlier.get(&index).or_else(|| {
            // Rows are in catalogue order.
            let row = self.rows.binary_search_by_key(&index, |row| row.0).ok()?;
            match &self.rows[row].1 {
                Some(Ok(daily)) if complete(daily) => Some(daily),
                _ => None,
            }
        })
    }

    /// Whether two publications of the same listing show the same report.
    pub(in crate::server) fn shows_the_same(&self, other: &Self) -> bool {
        self.calendar == other.calendar
            && self.rows == other.rows
            && self.earlier == other.earlier
            && self.unreadable_traces == other.unreadable_traces
    }

    pub(in crate::server) fn earlier(&self, index: usize) -> Option<&Daily> {
        self.earlier.get(&index).map(Arc::as_ref)
    }

    /// Carry figures into a publication of the same listing, for sessions it has yet to read.
    pub(in crate::server) fn keep_earlier(this: &mut Arc<Self>, old: &Self) {
        if this.calendar != old.calendar {
            return;
        }
        let kept: Vec<_> = this
            .rows
            .iter()
            .filter(|(index, row)| waits(row) && !this.earlier.contains_key(index))
            .filter_map(|&(index, _)| Some((index, Arc::clone(old.last_complete(index)?))))
            .collect();
        if kept.is_empty() {
            return;
        }
        let this = Arc::make_mut(this);
        for (index, daily) in kept {
            if old.unreadable_traces.contains(&index) {
                this.unreadable_traces.insert(index);
            }
            this.earlier.insert(index, daily);
        }
    }

    /// This publication for a new listing, until the worker publishes its own. Sessions listed
    /// unchanged keep their results, grown ones keep their figures while they wait for a read,
    /// other changed or new ones are pending and deleted ones are gone.
    pub(in crate::server) fn relisted(
        &self,
        old: &[SessionFile],
        new: &[SessionFile],
        compare: impl Fn(&SessionFile, &SessionFile) -> Listed,
    ) -> Self {
        let published: HashMap<_, _> = self
            .rows
            .iter()
            .map(|(index, result)| (old[*index].source_locator(), (*index, result)))
            .collect();
        let mut unreadable_traces = HashSet::new();
        let mut earlier = HashMap::new();
        let rows = distinct_sessions(new.iter().enumerate())
            .map(|(index, conflict)| {
                if conflict {
                    return (index, Some(Err(StatisticsError::Conflict)));
                }
                let session = &new[index];
                let Some(&(at, result)) =
                    published
                        .get(session.source_locator())
                        .filter(|(at, result)| {
                            !matches!(result, Some(Err(StatisticsError::Conflict)))
                                && old[*at].id == session.id
                        })
                else {
                    return (index, None);
                };
                let (row, kept) = match compare(&old[at], session) {
                    Listed::Unchanged => (result.clone(), self.earlier.get(&at)),
                    Listed::Newer => (None, self.last_complete(at)),
                    Listed::Replaced => return (index, None),
                };
                if let Some(daily) = kept {
                    earlier.insert(index, Arc::clone(daily));
                }
                if self.unreadable_traces.contains(&at) {
                    unreadable_traces.insert(index);
                }
                (index, row)
            })
            .collect();
        Self {
            calendar: self.calendar.clone(),
            revision: self.revision,
            unreadable_traces,
            rows,
            earlier,
        }
    }

    pub(in crate::server) fn rows(
        &self,
    ) -> impl Iterator<Item = (usize, Option<Result<&Daily, StatisticsError>>)> {
        self.rows.iter().map(|(index, result)| {
            (
                *index,
                result.as_ref().map(|r| r.as_deref().map_err(|e| *e)),
            )
        })
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
enum Revision {
    File(Identity),
    Database(Identity),
}

fn has_sidecar(session: &SessionFile) -> bool {
    matches!(session.harness, Harness::VsCodeCopilot | Harness::Copilot)
}

fn revision(
    snapshot: &CatalogSnapshot,
    session: &SessionFile,
) -> Result<Revision, StatisticsError> {
    let key = snapshot
        .total_key(session.source_locator())
        .ok_or(StatisticsError::Unavailable)?;
    let child = session.parent_reference.is_some();
    if let Some((path, native, listing)) = session.opencode_listing() {
        // Instance and revision counters are local to one database tracker.
        let mut hash = blake3::Hasher::new();
        hash_bytes(&mut hash, path.as_os_str().as_encoded_bytes());
        hash_bytes(&mut hash, native.as_bytes());
        hash.update(&listing.instance.to_le_bytes());
        hash.update(&listing.revision.to_le_bytes());
        hash.update(&[u8::from(child)]);
        return Ok(Revision::Database(*hash.finalize().as_bytes()));
    }
    match key.file_revision() {
        FileRevision::Current(identity) => {
            let mut hash = blake3::Hasher::new();
            hash.update(&identity);
            hash.update(&[u8::from(child)]);
            hash.update(session.harness.as_str().as_bytes());
            Ok(Revision::File(*hash.finalize().as_bytes()))
        }
        FileRevision::Changed => Err(StatisticsError::Changed),
        FileRevision::Unavailable => Err(StatisticsError::Unavailable),
    }
}

#[derive(Default)]
struct Failure {
    attempts: usize,
    retry: Option<Deadline>,
    unreadable_traces: bool,
}

impl Failure {
    fn record(&mut self, now: Deadline, unreadable_traces: bool) {
        self.unreadable_traces = unreadable_traces;
        self.retry = RETRY_SECONDS
            .get(self.attempts)
            .map(|s| now + Duration::from_secs(*s));
        self.attempts += 1;
    }
}

#[derive(Default)]
pub(super) struct Refresh {
    scan: Option<u64>,
    rescan: u64,
    prune_attempt: Option<(u64, u64)>,
    sidecars: Vec<(usize, Result<Revision, StatisticsError>)>,
    check_sidecars: Option<Deadline>,
    failures: HashMap<String, Failure>,
    calendar: Option<Calendar>,
    revision: u64,
    checked: HashMap<String, (Revision, Outcome)>,
    /// Each session's listed modification time when its figures were last read.
    read: HashMap<String, Option<chrono::DateTime<chrono::Utc>>>,
    rows: Vec<(usize, Option<Outcome>)>,
    pending: Vec<(usize, Revision)>,
    pub(super) independent_jobs_done: bool,
    quiet: Vec<(Deadline, usize, Revision)>,
    // Membership at the last complete scan as writer, including pending reads.
    listed: Option<HashSet<String>>,
    // A publication with no snapshot withdraws the current scan's results.
    pub(super) publication: Option<(u64, Option<Arc<Snapshot>>)>,
}

impl Refresh {
    pub(super) fn has_work(&self, snapshot: &CatalogSnapshot) -> bool {
        self.scan != snapshot.statistics_scan
            || (!self.independent_jobs_done && !self.pending.is_empty())
    }

    pub(super) fn shared_reads(&self, snapshot: &CatalogSnapshot) -> HashSet<usize> {
        if self.scan != snapshot.statistics_scan {
            return HashSet::new();
        }
        self.pending
            .iter()
            .map(|(row, _)| self.rows[*row].0)
            .collect()
    }

    fn next_retry(&self) -> Option<Deadline> {
        self.failures.values().filter_map(|f| f.retry).min()
    }

    fn suspend(&mut self, scan: u64) {
        // Keep queued work and retry budgets, but ignore expired deadlines
        // until a successful request wakes the worker and replans this scan.
        self.scan = None;
        self.publication = Some((scan, None));
    }

    pub(super) fn wait(&self) -> Option<Duration> {
        self.scan?;
        self.check_sidecars
            .into_iter()
            .chain(self.next_retry())
            .chain(self.quiet.iter().map(|(at, _, _)| *at))
            .min()
            .map(|at| at.saturating_duration_since(Deadline::now()))
    }

    fn sidecars_changed(&self, snapshot: &CatalogSnapshot) -> bool {
        self.sidecars
            .iter()
            .any(|&(index, stamp)| revision(snapshot, &snapshot.sessions[index]) != stamp)
    }

    fn plan(&mut self, snapshot: &CatalogSnapshot, calendar: &Calendar, now: Deadline) {
        if self.calendar.as_ref() != Some(calendar) {
            self.checked.clear();
            self.calendar = Some(calendar.clone());
        }
        self.scan = snapshot.statistics_scan;
        self.independent_jobs_done = false;
        self.sidecars.clear();
        // Keep the queue order of revisions that are still waiting. New edits
        // must not repeatedly move a busy session ahead of older work.
        let waiting: HashMap<_, _> = self
            .pending
            .drain(..)
            .rev()
            .chain(self.quiet.drain(..).map(|(_, row, stamp)| (row, stamp)))
            .enumerate()
            .map(|(i, (_, stamp))| (stamp, i))
            .collect();
        self.rows.clear();
        let mut previous = std::mem::take(&mut self.checked);
        let mut failures = std::mem::take(&mut self.failures);
        for (index, conflict) in selections(snapshot) {
            let session = &snapshot.sessions[index];
            let stamp = if conflict {
                Err(StatisticsError::Conflict)
            } else {
                let stamp = revision(snapshot, session);
                if has_sidecar(session) {
                    self.sidecars.push((index, stamp));
                }
                stamp
            };
            let result = match stamp {
                Err(e) => {
                    if e == StatisticsError::Unavailable {
                        let mut failure = failures.remove(&session.id).unwrap_or_default();
                        if failure.attempts == 0 || failure.retry.is_some_and(|at| at <= now) {
                            failure.record(now, false);
                        }
                        self.failures.insert(session.id.clone(), failure);
                    }
                    Some(Err(e))
                }
                Ok(stamp) => {
                    let mut cached = previous
                        .remove(&session.id)
                        .filter(|(old, _)| *old == stamp);
                    // A due retry has left checked but still owns its attempt
                    // count while queued or waiting for a quiet file.
                    if cached.is_some() || waiting.contains_key(&stamp) {
                        if let Some(mut failure) = failures.remove(&session.id) {
                            if failure.retry.is_some_and(|at| at <= now) {
                                failure.retry = None;
                                cached = None;
                            }
                            self.failures.insert(session.id.clone(), failure);
                        }
                    }
                    if let Some((_, result)) = cached {
                        self.checked
                            .insert(session.id.clone(), (stamp, result.clone()));
                        Some(result)
                    } else {
                        self.pending.push((self.rows.len(), stamp));
                        None
                    }
                }
            };
            self.rows.push((index, result));
        }
        // A commit changes the revision of every session in a database. Put those still
        // showing figures for an unchanged session last, so others cannot be left unread.
        let shown: HashSet<usize> = snapshot
            .statistics
            .iter()
            .flat_map(|s| {
                s.rows()
                    .filter(|(index, row)| {
                        matches!(row, Some(Ok(_))) || s.earlier(*index).is_some()
                    })
                    .map(|(index, _)| index)
            })
            .collect();
        self.pending.sort_by_key(|&(row, stamp)| {
            let index = self.rows[row].0;
            let session = &snapshot.sessions[index];
            (
                shown.contains(&index) && self.read.get(&session.id) == Some(&session.modified_at),
                waiting.get(&stamp).copied().unwrap_or(usize::MAX),
            )
        });
        self.pending.reverse();
        self.check_sidecars = (!self.sidecars.is_empty()).then_some(now + SIDECAR_INTERVAL);
    }

    fn record_read(
        &mut self,
        session: &SessionFile,
        row: usize,
        stamp: Revision,
        result: Outcome,
        unreadable_traces: bool,
        now: Deadline,
    ) {
        if unreadable_traces
            || matches!(&result, Err(StatisticsError::Unavailable))
            || result
                .as_ref()
                .is_ok_and(|d| d.calls.is_none() || d.prompts.is_none())
        {
            self.failures
                .entry(session.id.clone())
                .or_default()
                .record(now, unreadable_traces);
        } else {
            self.failures.remove(&session.id);
        }
        self.checked
            .insert(session.id.clone(), (stamp, result.clone()));
        if result.is_ok() {
            self.read.insert(session.id.clone(), session.modified_at);
        }
        self.rows[row].1 = Some(result);
    }

    // A failed listing retains the last good catalogue for browsing. The
    // database tracker can already have observed a different revision.
    fn invalidate_databases(
        &mut self,
        snapshot: &CatalogSnapshot,
        scanner: Option<&MixedScanner>,
        now: Deadline,
        kept: &mut Vec<(usize, Arc<Daily>)>,
    ) -> bool {
        let mut checks = HashMap::new();
        let mut changed = false;
        for (index, outcome) in &mut self.rows {
            let session = &snapshot.sessions[*index];
            let Some((path, _, _)) = session.opencode_listing() else {
                continue;
            };
            if !matches!(outcome, Some(Ok(_))) {
                continue;
            }
            if let Err(error) = *checks
                .entry(path)
                .or_insert_with(|| check_database(scanner, session))
            {
                // A commit after a complete read does not make its figures unusable.
                if let (StatisticsError::Changed, Some(Ok(daily))) = (error, &*outcome) {
                    if complete(daily) {
                        kept.push((*index, Arc::clone(daily)));
                    }
                }
                *outcome = Some(Err(error));
                if let Some((_, result)) = self.checked.get_mut(&session.id) {
                    *result = Err(error);
                }
                if error == StatisticsError::Unavailable {
                    self.failures
                        .entry(session.id.clone())
                        .or_default()
                        .record(now, false);
                } else {
                    self.failures.remove(&session.id);
                }
                changed = true;
            }
        }
        changed
    }

    fn reconcile(&mut self, snapshot: &CatalogSnapshot, cache: Option<&Cache>, scan: u64) {
        // A partial scan may both omit old rows and add new ones. Reconcile
        // disk membership once the catalogue is complete again.
        if !snapshot.complete {
            self.listed = None;
            return;
        }
        let Some(cache) = cache.filter(|c| c.is_writer()) else {
            return;
        };
        if self.prune_attempt.is_some_and(|(last, rescan)| {
            last == scan && (self.listed.is_some() || rescan == snapshot.statistics_rescan)
        }) {
            return;
        }
        self.prune_attempt = Some((scan, snapshot.statistics_rescan));
        let current = snapshot.sessions.iter().map(|s| s.id.clone()).collect();
        let unchanged = self
            .listed
            .as_ref()
            .is_some_and(|old| old.is_subset(&current));
        self.listed = (unchanged || cache.prune_daily(&current).is_ok()).then_some(current);
    }
}

impl Worker {
    /// Run on a fresh thread: chrono caches the local rules in thread-local
    /// storage and does not always notice replacements of the target TZif file.
    pub(super) fn daily_batch(
        &mut self,
        snapshot: &CatalogSnapshot,
        scanner: Option<&MixedScanner>,
        stop: &watch::Receiver<bool>,
        now: Deadline,
        calendar: Option<Calendar>,
    ) -> Option<Batch> {
        let scan = snapshot.statistics_scan?;
        let Some(calendar) = calendar else {
            self.daily.suspend(scan);
            return None;
        };
        let cache = self.cache.as_ref().filter(|c| c.is_disk());
        let mut kept = Vec::new();
        let state = &mut self.daily;
        state.reconcile(snapshot, cache, scan);
        let rescanned = state.rescan != snapshot.statistics_rescan;
        state.rescan = snapshot.statistics_rescan;
        let poll = state.check_sidecars.is_some_and(|at| at <= now);
        if poll {
            state.check_sidecars = Some(now + SIDECAR_INTERVAL);
        }
        state.quiet.retain(|&(at, row, stamp)| {
            if at <= now {
                state.pending.push((row, stamp));
                false
            } else {
                true
            }
        });
        if state.scan != Some(scan)
            || state.calendar.as_ref() != Some(&calendar)
            || state.next_retry().is_some_and(|at| at <= now)
            || ((rescanned || poll) && state.sidecars_changed(snapshot))
        {
            state.plan(snapshot, &calendar, now);
            state.pending.retain(|&(row, stamp)| {
                let session = &snapshot.sessions[state.rows[row].0];
                // A database read is one transaction, so only files need to be quiet.
                if session.opencode.is_none()
                    && self
                        .checked
                        .get(session.source_locator())
                        .is_some_and(|old| {
                            snapshot.total_key(session.source_locator()) != Some(&old.key)
                        })
                {
                    if let Some(wait) = quiet_wait(session) {
                        state.quiet.push((now + wait, row, stamp));
                        return false;
                    }
                }
                true
            });
        } else if state.pending.is_empty()
            && snapshot.statistics.is_some()
            && !(rescanned
                && !snapshot.complete
                && state.invalidate_databases(snapshot, scanner, now, &mut kept))
        {
            return None;
        }
        let started = Instant::now();
        let keys: Vec<_> = state
            .pending
            .iter()
            .rev()
            .take(MAX_BATCH)
            .filter_map(|&(row, stamp)| {
                let Revision::File(id) = stamp else {
                    return None;
                };
                Some((snapshot.sessions[state.rows[row].0].id.as_str(), id))
            })
            .collect();
        let mut hits = cache
            .filter(|_| !keys.is_empty())
            .and_then(|c| c.daily_hits(&keys, &calendar.metadata).ok())
            .unwrap_or_default();
        let mut jobs = Vec::new();
        let mut reads = Vec::new();
        let mut writes = Vec::new();
        for i in 0..MAX_BATCH {
            if *stop.borrow() || (i > 0 && started.elapsed() >= BATCH) {
                break;
            }
            let Some((row, stamp)) = state.pending.pop() else {
                break;
            };
            let session = &snapshot.sessions[state.rows[row].0];
            let key = snapshot
                .total_key(session.source_locator())
                .expect("planned revision");
            let mut unreadable_traces = false;
            let result = (|| {
                if let Some(hit) = hits.remove(&session.id) {
                    if revision(snapshot, session)? != stamp {
                        return Err(StatisticsError::Changed);
                    }
                    return Ok(Arc::new(hit));
                }
                let prompt_identity = self
                    .cache
                    .as_ref()
                    .filter(|c| c.indexes_prompts())
                    .and_then(|_| key.prompt_identity())
                    .filter(|id| self.indexed_files.get(&session.id) != Some(id));
                let mut read =
                    session_statistics(snapshot, scanner, session, prompt_identity.is_some())?;
                if revision(snapshot, session)? != stamp {
                    return Err(StatisticsError::Changed);
                }
                unreadable_traces = read.unreadable_traces;
                let daily = Arc::new(read.daily.take().expect("statistics read"));
                if let Revision::File(identity) = stamp {
                    if !unreadable_traces
                        && daily.calls.is_some()
                        && daily.prompts.is_some()
                        && cache.is_some_and(Cache::is_writer)
                    {
                        writes.push((session.id.as_str(), identity, Arc::clone(&daily)));
                    }
                }
                // Trace writes can change the cost without changing the session file key.
                // Keep the previous figures if the session or its traces could not be read.
                let exact = snapshot.exact_figures(key).filter(|figures| {
                    session.harness != Harness::VsCodeCopilot
                        || unreadable_traces
                        || daily.calls.is_none()
                        || **figures == read.figures
                });
                if exact.is_none() || prompt_identity.is_some() {
                    // This load may only be filling a missing prompt entry. Match
                    // the ordinary worker even when the source read failed.
                    if let Some(figures) = exact {
                        read.figures = figures.clone();
                    }
                    let job = Job {
                        reference: session.id.clone(),
                        key: key.clone(),
                        identity: self.identities.get(key).copied().flatten(),
                        prompt_identity,
                        cached: None,
                    };
                    jobs.push(job);
                    reads.push(ReadResult::Current(read));
                }
                Ok(daily)
            })();
            state.record_read(session, row, stamp, result, unreadable_traces, now);
        }
        // A later read can observe a commit that supersedes earlier rows,
        // including those published in a previous batch of this scan.
        if scanner.is_some() {
            state.invalidate_databases(snapshot, scanner, now, &mut kept);
        }
        if *stop.borrow() {
            return None;
        }
        if local().as_ref() != Some(&calendar) {
            // This batch may have used different rules during the read.
            state.calendar = None;
            state.suspend(scan);
            return None;
        }
        if let Some(cache) = cache.filter(|_| !writes.is_empty()) {
            let entries: Vec<_> = writes
                .iter()
                .map(|(reference, id, value)| (*reference, *id, value.as_ref()))
                .collect();
            // Failure of this disposable table must not disable figures or search.
            let _ = cache.store_daily(&entries, &calendar.metadata);
        }
        state.revision += 1;
        state.publication = Some((
            scan,
            Some(Arc::new(Snapshot {
                calendar,
                revision: state.revision,
                unreadable_traces: state
                    .rows
                    .iter()
                    .filter_map(|(index, result)| {
                        (matches!(result, Some(Ok(_)))
                            && state
                                .failures
                                .get(&snapshot.sessions[*index].id)
                                .is_some_and(|f| f.unreadable_traces))
                        .then_some(*index)
                    })
                    .collect(),
                rows: state.rows.clone(),
                earlier: kept.into_iter().collect(),
            })),
        ));
        Some(self.finish_batch(jobs.iter().zip(reads)).0)
    }
}
