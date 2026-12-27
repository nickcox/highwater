use super::*;
use crate::domain::SourceError;
use std::time::Duration;
use std::{
    io::Write,
    sync::{
        atomic::{AtomicUsize, Ordering},
        Condvar,
    },
};

fn config() -> AnalysisConfig {
    AnalysisConfig {
        tokenization: TokenizationPolicy::Heuristic,
        perf_diagnostics: false,
    }
}
fn path() -> PathBuf {
    fs::canonicalize("fixtures/pi/simple.jsonl").expect("fixture")
}
#[test]
fn executor_loads_the_locator_reader_not_the_key_reader() {
    let locator = FileLocator {
        path: path(),
        reader: FileReader::Pi,
    };
    let mut key = pi_analysis_cache_key(&locator.path, config()).expect("key");
    let expected = execute_analysis(locator.clone(), config(), key.clone()).expect("Pi analysis");
    key.identity.reader = FileReader::ClaudeCode(FileKind::Main);
    let result = execute_analysis(locator, config(), key).expect("Pi locator loads Pi fixture");
    assert_eq!(result.body, expected.body);
}

#[tokio::test]
async fn injected_executor_receives_the_original_file_locator() {
    let locator = FileLocator {
        path: PathBuf::from("fixtures/claude-code/projects/-synthetic-project/api-error.jsonl"),
        reader: FileReader::ClaudeCode(FileKind::Main),
    };
    let expected = locator.clone();
    let service = Arc::new(AnalysisService::new(Arc::new(move |file, _, key| {
        assert_eq!(file, expected);
        assert_eq!(
            key.identity.path,
            fs::canonicalize(&file.path).expect("canonical path")
        );
        assert_eq!(key.identity.reader, file.reader);
        Ok(response(1))
    })));
    service
        .response_source(SessionLocator::File(locator), config(), false)
        .await
        .expect("injected execution");
}

fn response(size: usize) -> Arc<CachedResponse> {
    Arc::new(CachedResponse {
        body: bytes::Bytes::from(vec![b'x'; size]),
        etag: "\"test\"".into(),
        cacheable: true,
    })
}
#[derive(Default)]
struct Gate {
    released: Mutex<bool>,
    changed: Condvar,
}
impl Gate {
    fn wait(&self) {
        let mut released = self.released.lock().expect("gate");
        while !*released {
            released = self.changed.wait(released).expect("gate");
        }
    }
    fn release(&self) {
        *self.released.lock().expect("gate") = true;
        self.changed.notify_all();
    }
}
struct Release(Arc<Gate>);
impl Drop for Release {
    fn drop(&mut self) {
        self.0.release();
    }
}
fn gate() -> (Arc<Gate>, Release) {
    let gate = Arc::new(Gate::default());
    (Arc::clone(&gate), Release(gate))
}

async fn subscribers(service: &AnalysisService, expected: usize) {
    tokio::time::timeout(Duration::from_secs(5), async {
        loop {
            let count = service
                .state
                .lock()
                .expect("state")
                .flights
                .values()
                .next()
                .map(|flight| flight.result.receiver_count())
                .unwrap_or(0);
            if count >= expected {
                break;
            }
            tokio::task::yield_now().await;
        }
    })
    .await
    .expect("flight subscribers");
}
fn request(service: &Arc<AnalysisService>) -> tokio::task::JoinHandle<SharedResult> {
    let service = Arc::clone(service);
    tokio::spawn(async move { service.response_pi(path(), config()).await })
}

#[tokio::test]
async fn warm_cache_succeeds_with_all_execution_permits_occupied() {
    let calls = Arc::new(AtomicUsize::new(0));
    let count = Arc::clone(&calls);
    let service = Arc::new(AnalysisService::new(Arc::new(move |_, _, _| {
        count.fetch_add(1, Ordering::SeqCst);
        Ok(response(4))
    })));
    let first = service
        .response_pi(path(), config())
        .await
        .expect("cold response");
    let _held = Arc::clone(&service.permits)
        .acquire_many_owned(2)
        .await
        .expect("all permits");
    let warm = tokio::time::timeout(
        Duration::from_secs(1),
        service.response_pi(path(), config()),
    )
    .await
    .expect("warm cache does not wait for permit")
    .expect("warm response");
    assert!(Arc::ptr_eq(&first, &warm));
    assert_eq!(calls.load(Ordering::SeqCst), 1);
}

#[tokio::test]
async fn queued_same_key_requests_coalesce_and_initiator_cancellation_is_independent() {
    let calls = Arc::new(AtomicUsize::new(0));
    let count = Arc::clone(&calls);
    let service = Arc::new(AnalysisService::new(Arc::new(move |_, _, _| {
        count.fetch_add(1, Ordering::SeqCst);
        Ok(response(4))
    })));
    let held = Arc::clone(&service.permits)
        .acquire_many_owned(2)
        .await
        .expect("all permits");
    let first = request(&service);
    subscribers(&service, 1).await;
    let second = request(&service);
    subscribers(&service, 2).await;
    assert_eq!(calls.load(Ordering::SeqCst), 0);
    assert_eq!(service.state.lock().expect("state").flights.len(), 1);
    first.abort();
    first.await.expect_err("cancel initiator");
    drop(held);
    second.await.expect("waiter task").expect("waiter response");
    assert_eq!(calls.load(Ordering::SeqCst), 1);
    assert!(service.state.lock().expect("state").flights.is_empty());
    assert_eq!(service.state.lock().expect("state").entries.len(), 1);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn typed_errors_and_panics_fan_out_once_and_allow_stable_retry() {
    for panic in [false, true] {
        let calls = Arc::new(AtomicUsize::new(0));
        let (gate, _release) = gate();
        let count = Arc::clone(&calls);
        let operation_gate = Arc::clone(&gate);
        let diagnostics = Arc::new(Mutex::new(Vec::new()));
        let recorded = Arc::clone(&diagnostics);
        let reported = Arc::new(tokio::sync::Notify::new());
        let report_signal = Arc::clone(&reported);
        let service = Arc::new(
            AnalysisService::new(Arc::new(move |_, _, _| {
                if count.fetch_add(1, Ordering::SeqCst) == 0 {
                    operation_gate.wait();
                    if panic {
                        panic!("controlled executor panic");
                    }
                    return Err(FlightError::Source(SourceError::InvalidStructure(
                        "private /tmp/transcript contents".into(),
                    )));
                }
                Ok(response(4))
            }))
            .with_reporter(Arc::new(move |error| {
                recorded
                    .lock()
                    .expect("diagnostics")
                    .push(error.safe_diagnostic());
                report_signal.notify_one();
            })),
        );
        let mut requests = Vec::new();
        for expected in 1..=8 {
            requests.push(request(&service));
            subscribers(&service, expected).await;
        }
        gate.release();
        let mut errors = Vec::new();
        for request in requests {
            errors.push(
                request
                    .await
                    .expect("waiter task")
                    .expect_err("shared failure"),
            );
        }
        let first = &errors[0];
        assert!(errors.iter().all(|error| Arc::ptr_eq(first, error)));
        if panic {
            assert!(matches!(first.as_ref(), FlightError::Task(error) if error.is_panic()));
        } else {
            assert!(
                matches!(first.as_ref(), FlightError::Source(SourceError::InvalidStructure(message)) if message.contains("private /tmp"))
            );
        }
        tokio::time::timeout(Duration::from_secs(5), reported.notified())
            .await
            .expect("failure diagnostic");
        let expected = if panic {
            "analysis_failure category=task"
        } else {
            "analysis_failure category=source"
        };
        assert_eq!(*diagnostics.lock().expect("diagnostics"), vec![expected]);
        assert_eq!(service.permits.available_permits(), 2);
        assert!(service.state.lock().expect("state").flights.is_empty());
        assert!(service.state.lock().expect("state").entries.is_empty());
        service
            .response_pi(path(), config())
            .await
            .expect("stable retry");
        assert_eq!(calls.load(Ordering::SeqCst), 2);
        assert_eq!(diagnostics.lock().expect("diagnostics").len(), 1);
    }
}

struct BrokenWriter;
impl std::io::Write for BrokenWriter {
    fn write(&mut self, _: &[u8]) -> std::io::Result<usize> {
        Err(std::io::Error::new(
            std::io::ErrorKind::BrokenPipe,
            "closed diagnostic sink",
        ))
    }
    fn flush(&mut self) -> std::io::Result<()> {
        Ok(())
    }
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn failed_writes_and_panicking_reporters_cannot_strand_flights_or_prevent_retry() {
    use axum::{http::StatusCode, response::IntoResponse};
    for panic in [false, true] {
        let calls = Arc::new(AtomicUsize::new(0));
        let count = Arc::clone(&calls);
        let reports = Arc::new(AtomicUsize::new(0));
        let report_count = Arc::clone(&reports);
        let reported = Arc::new(tokio::sync::Notify::new());
        let report_signal = Arc::clone(&reported);
        let (gate, _release) = gate();
        let operation_gate = Arc::clone(&gate);
        let state = Arc::new(Mutex::new(AnalysisState::default()));
        let report_state = Arc::clone(&state);
        let service = Arc::new(
            AnalysisService::with_state(
                state,
                Arc::new(move |_, _, _| {
                    let attempt = count.fetch_add(1, Ordering::SeqCst);
                    if attempt == 0 {
                        operation_gate.wait();
                    }
                    if attempt < 2 {
                        Err(FlightError::Source(SourceError::InvalidStructure(
                            "controlled source failure".into(),
                        )))
                    } else {
                        Ok(response(4))
                    }
                }),
            )
            .with_reporter(Arc::new(move |error| {
                // Reporting must run after publication/removal, without the state lock.
                let state = report_state
                    .try_lock()
                    .expect("reporting outside state lock");
                let cleaned_up = state.flights.is_empty() && state.entries.is_empty();
                drop(state);
                assert!(cleaned_up, "flight lifecycle completed before reporting");
                report_count.fetch_add(1, Ordering::SeqCst);
                report_signal.notify_one();
                if panic {
                    panic!("controlled reporter panic");
                }
                write_failure_diagnostic(&mut BrokenWriter, error);
            })),
        );
        let mut requests = Vec::new();
        for expected in 1..=8 {
            requests.push(request(&service));
            subscribers(&service, expected).await;
        }
        gate.release();
        let mut failures = Vec::new();
        for request in requests {
            failures.push(
                tokio::time::timeout(Duration::from_secs(5), request)
                    .await
                    .expect("waiter completion despite failing reporter")
                    .expect("waiter task")
                    .expect_err("source failure"),
            );
        }
        assert!(failures
            .iter()
            .all(|error| Arc::ptr_eq(&failures[0], error)));
        for error in failures {
            assert_eq!(
                super::super::error::AppError::Shared(error)
                    .into_response()
                    .status(),
                StatusCode::UNPROCESSABLE_ENTITY
            );
        }
        tokio::time::timeout(Duration::from_secs(5), reported.notified())
            .await
            .expect("first report attempted");
        assert_eq!(reports.load(Ordering::SeqCst), 1);
        assert_eq!(service.permits.available_permits(), 2);
        assert!(service.state.lock().expect("state").flights.is_empty());
        let retry = tokio::time::timeout(
            Duration::from_secs(5),
            service.response_pi(path(), config()),
        )
        .await
        .expect("failed request can retry")
        .expect_err("second source failure");
        assert!(matches!(&*retry, FlightError::Source(_)));
        tokio::time::timeout(Duration::from_secs(5), reported.notified())
            .await
            .expect("second report attempted");
        let stable = tokio::time::timeout(
            Duration::from_secs(5),
            service.response_pi(path(), config()),
        )
        .await
        .expect("stable retry completes")
        .expect("stable response");
        let warm = service
            .response_pi(path(), config())
            .await
            .expect("cached stable response");
        assert!(Arc::ptr_eq(&stable, &warm));
        assert_eq!(calls.load(Ordering::SeqCst), 3);
        assert_eq!(reports.load(Ordering::SeqCst), 2);
        assert_eq!(service.permits.available_permits(), 2);
        assert!(service.state.lock().expect("state").flights.is_empty());
    }
}

#[tokio::test]
async fn panicking_preflight_reporter_preserves_the_fingerprint_error() {
    let temp = TempSession::new();
    fs::remove_file(&temp.0).expect("remove source before fingerprint");
    let service = Arc::new(
        AnalysisService::new(Arc::new(|_, _, _| panic!("executor must not run")))
            .with_reporter(Arc::new(|_| panic!("controlled preflight reporter panic"))),
    );
    let error = tokio::time::timeout(
        Duration::from_secs(5),
        service.response_pi(temp.0.clone(), config()),
    )
    .await
    .expect("preflight completes")
    .expect_err("missing source");
    assert!(
        matches!(&*error, FlightError::Io(error) if error.kind() == std::io::ErrorKind::NotFound)
    );
    assert!(service.state.lock().expect("state").flights.is_empty());
    assert_eq!(service.permits.available_permits(), 2);
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn oversized_uncached_success_fans_out_then_next_request_starts_a_new_flight() {
    let calls = Arc::new(AtomicUsize::new(0));
    let (gate, _release) = gate();
    let operation_gate = Arc::clone(&gate);
    let count = Arc::clone(&calls);
    let state = Arc::new(Mutex::new(AnalysisState::with_limits(4, 1)));
    let service = Arc::new(AnalysisService::with_state(
        state,
        Arc::new(move |_, _, _| {
            count.fetch_add(1, Ordering::SeqCst);
            operation_gate.wait();
            Ok(response(4))
        }),
    ));
    let first = request(&service);
    subscribers(&service, 1).await;
    let second = request(&service);
    subscribers(&service, 2).await;
    let registered = service
        .state
        .lock()
        .expect("state")
        .flights
        .values()
        .next()
        .expect("registered flight")
        .clone();
    gate.release();
    let first = first.await.expect("first task").expect("first success");
    let second = second.await.expect("second task").expect("second success");
    assert!(Arc::ptr_eq(&first, &second));
    let late = registered.result.subscribe();
    let late_result = late
        .borrow()
        .clone()
        .expect("retained result")
        .expect("late success");
    assert!(Arc::ptr_eq(&first, &late_result));
    assert_eq!(calls.load(Ordering::SeqCst), 1);
    assert!(service.state.lock().expect("state").flights.is_empty());
    assert!(service.state.lock().expect("state").entries.is_empty());
    let later = service
        .response_pi(path(), config())
        .await
        .expect("later uncached success");
    assert_eq!(calls.load(Ordering::SeqCst), 2);
    assert!(!Arc::ptr_eq(&first, &later));
}

struct TempSession(
    PathBuf,
    // Never read: dropping it removes the folder.
    #[allow(dead_code)] tempfile::TempDir,
);
impl TempSession {
    fn new() -> Self {
        let directory = tempfile::Builder::new()
            .prefix("highwater-flight-")
            .tempdir()
            .expect("temporary folder");
        let destination = directory.path().join("session.jsonl");
        fs::copy(path(), &destination).expect("temporary fixture");
        Self(destination, directory)
    }
}

const PI_LOG: &str = include_str!("../../../fixtures/pi/copilot-economics.jsonl");

/// A further call on the branch that `PI_LOG` ends with.
fn appended_call() -> String {
    let mut record: serde_json::Value =
        serde_json::from_str(PI_LOG.lines().last().expect("a record")).expect("JSON");
    record["parentId"] = record["id"].clone();
    record["id"] = "appended-call".into();
    format!("{record}\n")
}

fn append(path: &Path, bytes: &[u8]) {
    fs::OpenOptions::new()
        .append(true)
        .open(path)
        .expect("open for appending")
        .write_all(bytes)
        .expect("append");
}

fn pi_session(contents: &str) -> (tempfile::TempDir, FileLocator) {
    let directory = tempfile::tempdir().expect("temporary folder");
    let path = directory.path().join("session.jsonl");
    fs::write(&path, contents).expect("session");
    (
        directory,
        FileLocator {
            path,
            reader: FileReader::Pi,
        },
    )
}

fn analyse(locator: &FileLocator) -> Arc<CachedResponse> {
    let key = file_cache_key(&locator.path, locator.reader, config()).expect("key");
    execute_analysis(locator.clone(), config(), key).expect("analysis")
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn appends_during_a_read_return_the_session_as_it_was_and_are_seen_next_time() {
    let (_directory, locator) = pi_session(PI_LOG);
    let before = analyse(&locator);
    let appended = locator.path.clone();
    let reads = Arc::new(AtomicUsize::new(0));
    let count = Arc::clone(&reads);
    let service = Arc::new(AnalysisService::new(Arc::new(move |file, config, key| {
        let first = count.fetch_add(1, Ordering::SeqCst) == 0;
        execute_analysis_observed(file, config, key, || {
            if first {
                append(&appended, appended_call().as_bytes());
                append(&appended, b"{\"unfinished");
            }
        })
    })));
    let request = |path: PathBuf| service.response_pi(path, config());

    let during = request(locator.path.clone()).await.expect("appended file");
    assert_eq!(during.body, before.body);
    // The file changed during the read, so this ETag is used once.
    assert_ne!(during.etag, before.etag);
    assert!(service.state.lock().expect("state").entries.is_empty());

    let after = request(locator.path.clone()).await.expect("later request");
    assert_ne!(after.etag, during.etag);
    assert!(String::from_utf8_lossy(&after.body).contains("appended-call"));
    let cached = request(locator.path.clone()).await.expect("unchanged file");
    assert!(Arc::ptr_eq(&after, &cached));
    assert_eq!(reads.load(Ordering::SeqCst), 2);
}

#[test]
fn a_file_appended_to_before_it_is_opened_is_not_cached_under_the_earlier_key() {
    let (_directory, locator) = pi_session(PI_LOG);
    let key = file_cache_key(&locator.path, locator.reader, config()).expect("key");
    append(&locator.path, appended_call().as_bytes());
    let response = execute_analysis(locator.clone(), config(), key.clone()).expect("analysis");
    assert!(!response.cacheable);
    assert_ne!(
        response.etag,
        etag_for_key(&AnalysisCacheKey::File(key.clone()))
    );
    assert_eq!(response.etag, analyse(&locator).etag);
}

fn replace(path: &Path, contents: &str) {
    let replacement = path.with_extension("replacement");
    fs::write(&replacement, contents).expect("replacement");
    fs::rename(replacement, path).expect("replace");
}

#[test]
fn a_file_truncated_or_replaced_during_a_read_is_read_again() {
    let lines: Vec<&str> = PI_LOG.split_inclusive('\n').collect();
    let shorter = lines[..lines.len() - 2].concat();
    let longer = PI_LOG.replace("copilot-economics", "another-session") + &appended_call();
    for (contents, truncate) in [(shorter, true), (longer, false)] {
        let (_directory, locator) = pi_session(PI_LOG);
        let (_other, expected) = pi_session(&contents);
        let key = file_cache_key(&locator.path, locator.reader, config()).expect("key");
        let mut opens = 0;
        let response = execute_analysis_observed(locator.clone(), config(), key, || {
            opens += 1;
            if opens > 1 {
            } else if truncate {
                fs::write(&locator.path, &contents).expect("truncate");
            } else {
                replace(&locator.path, &contents);
            }
        })
        .expect("second read");
        assert_eq!(opens, 2);
        assert_eq!(response.body, analyse(&expected).body);
        assert!(!response.cacheable);
    }
}

#[test]
fn a_file_rewritten_while_partly_read_never_yields_a_mixture() {
    check_rewrite(300_000);
    check_rewrite(200_000);
}

#[test]
fn a_reader_that_stops_early_succeeds_when_the_file_is_unchanged() {
    let (_directory, locator) = pi_session(PI_LOG);
    let mut attempts = 0;
    let (byte, _) = snapshot::read(&locator.path, |input, _| {
        attempts += 1;
        let mut byte = [0];
        input.read_exact(&mut byte).map_err(FlightError::Io)?;
        Ok(byte[0])
    })
    .expect("unchanged file");
    assert_eq!((byte, attempts), (PI_LOG.as_bytes()[0], 1));
}

fn check_rewrite(new_size: usize) {
    let directory = tempfile::tempdir().expect("temporary folder");
    let path = directory.path().join("session.jsonl");
    let old = "a".repeat(200_000);
    let new = "b".repeat(new_size);
    fs::write(&path, &old).expect("session");
    let modified = fs::metadata(&path).unwrap().modified().unwrap();
    let mut attempts = 0;
    let (text, stamp) = snapshot::read(&path, |input, _| {
        attempts += 1;
        let mut text = vec![0; 100_000];
        input.read_exact(&mut text).expect("first half");
        if attempts == 1 {
            fs::write(&path, &new).expect("rewrite");
            fs::File::options()
                .write(true)
                .open(&path)
                .unwrap()
                .set_modified(modified)
                .unwrap();
        }
        input.read_to_end(&mut text).expect("rest");
        Ok(text)
    })
    .expect("second read");
    assert_eq!(attempts, 2);
    assert_eq!(text, new.as_bytes());
    assert_eq!(stamp.byte_size, new.len() as u64);
}

#[test]
fn a_file_replaced_during_every_read_reports_that_it_changed() {
    let (_directory, locator) = pi_session(PI_LOG);
    let key = file_cache_key(&locator.path, locator.reader, config()).expect("key");
    let modified = fs::metadata(&locator.path).unwrap().modified().unwrap();
    let mut opens = 0;
    let result = execute_analysis_observed(locator.clone(), config(), key, || {
        opens += 1;
        let id = format!("copilot-economic{opens}");
        replace(&locator.path, &PI_LOG.replace("copilot-economics", &id));
        fs::File::options()
            .write(true)
            .open(&locator.path)
            .unwrap()
            .set_modified(modified)
            .unwrap();
    });
    assert!(matches!(result, Err(FlightError::SourceChanged)));
    assert_eq!(opens, 3);
}

#[test]
fn a_partly_written_last_line_changes_no_reader_s_figures() {
    for (fixture, relative, reader) in [
        (
            "fixtures/pi/simple.jsonl",
            "session.jsonl",
            FileReader::Pi,
        ),
        (
            "fixtures/claude-code/projects/-synthetic-project/api-error.jsonl",
            "session.jsonl",
            FileReader::ClaudeCode(FileKind::Main),
        ),
        (
            "fixtures/codex/home/sessions/2026/10/01/rollout-2026-10-01T10-00-00-01a10000-0000-7000-8000-000000000001.jsonl",
            "rollout.jsonl",
            FileReader::Codex,
        ),
        (
            "fixtures/copilot/home/session-state/1c000000-0000-4000-8000-000000000001/events.jsonl",
            "events.jsonl",
            FileReader::Copilot,
        ),
        (
            "fixtures/vscode-copilot/User/workspaceStorage/0a1b2c3d/chatSessions/11111111-agent.jsonl",
            "chatSessions/session.jsonl",
            FileReader::VsCodeCopilot,
        ),
    ] {
        let directory = tempfile::tempdir().expect("temporary folder");
        let path = directory.path().join(relative);
        fs::create_dir_all(path.parent().expect("folder")).expect("folders");
        fs::copy(fixture, &path).expect("fixture");
        let locator = FileLocator { path, reader };
        let complete = analyse(&locator);
        // The line stops partway through the two bytes of "é".
        append(&locator.path, b"{\"type\":\"message\",\"text\":\"caf\xc3");
        assert_eq!(analyse(&locator).body, complete.body, "{reader:?}");
    }
}

#[test]
fn typed_key_equality_and_encoding_cover_every_input() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("session.jsonl");
    std::fs::write(&path, b"test").unwrap();
    let file = pi_analysis_cache_key(&path, config()).unwrap();
    let base = AnalysisCacheKey::File(file.clone());
    let mut keys = vec![base.clone()];
    let with_identity = |identity| FileAnalysisKey {
        identity,
        ..file.clone()
    };
    for reader in [
        FileReader::ClaudeCode(FileKind::Main),
        FileReader::ClaudeCode(FileKind::Subagent),
        FileReader::VsCodeCopilot,
        FileReader::Codex,
        FileReader::Copilot,
    ] {
        keys.push(AnalysisCacheKey::File(with_identity(FileIdentity {
            reader,
            ..file.identity.clone()
        })));
    }
    keys.extend(
        [
            with_identity(FileIdentity {
                path: path.with_extension("other"),
                ..file.identity.clone()
            }),
            with_identity(FileIdentity {
                byte_size: file.identity.byte_size + 1,
                ..file.identity.clone()
            }),
            with_identity(FileIdentity {
                modified_nanos: file.identity.modified_nanos + 1,
                ..file.identity.clone()
            }),
            FileAnalysisKey {
                compact_previews: true,
                ..file.clone()
            },
            FileAnalysisKey {
                tokenization: TokenizationPolicy::Strict,
                ..file.clone()
            },
            FileAnalysisKey {
                schema_version: file.schema_version + 1,
                ..file.clone()
            },
            FileAnalysisKey {
                output_version: file.output_version + 1,
                ..file.clone()
            },
            with_identity(FileIdentity {
                auxiliary: Some(AuxiliaryFingerprint::VsCodeTraces([1; 32])),
                ..file.identity.clone()
            }),
            with_identity(FileIdentity {
                auxiliary: Some(AuxiliaryFingerprint::VsCodeTraces([2; 32])),
                ..file.identity.clone()
            }),
            with_identity(FileIdentity {
                auxiliary: Some(AuxiliaryFingerprint::CopilotWorkspace([1; 32])),
                ..file.identity.clone()
            }),
        ]
        .into_iter()
        .map(AnalysisCacheKey::File),
    );
    let database = DatabaseAnalysisKey {
        database: path,
        native_id: "session".into(),
        revision: [1; 32],
        tokenization: file.tokenization,
        schema_version: file.schema_version,
        output_version: file.output_version,
        compact_previews: false,
    };
    keys.extend(
        [
            database.clone(),
            DatabaseAnalysisKey {
                database: database.database.with_extension("db"),
                ..database.clone()
            },
            DatabaseAnalysisKey {
                native_id: "other".into(),
                ..database.clone()
            },
            DatabaseAnalysisKey {
                revision: [2; 32],
                ..database.clone()
            },
            DatabaseAnalysisKey {
                compact_previews: true,
                ..database.clone()
            },
            DatabaseAnalysisKey {
                tokenization: TokenizationPolicy::Strict,
                ..database.clone()
            },
            DatabaseAnalysisKey {
                schema_version: database.schema_version + 1,
                ..database.clone()
            },
            DatabaseAnalysisKey {
                output_version: database.output_version + 1,
                ..database
            },
        ]
        .into_iter()
        .map(AnalysisCacheKey::Database),
    );
    for (index, key) in keys.iter().enumerate() {
        assert_eq!(key, &key.clone());
        assert_eq!(etag_for_key(key), etag_for_key(&key.clone()));
        assert_ne!(
            etag_for_key(key),
            super::etag_with_prices(key, blake3::hash(b"old prices"))
        );
        for other in &keys[index + 1..] {
            assert_ne!(key, other);
            assert_ne!(etag_for_key(key), etag_for_key(other));
        }
    }
}

#[cfg(unix)]
#[test]
fn etags_preserve_native_path_bytes_and_field_boundaries() {
    use std::os::unix::ffi::OsStringExt;
    let key = |path: Vec<u8>, id: &str| {
        AnalysisCacheKey::Database(DatabaseAnalysisKey {
            database: std::ffi::OsString::from_vec(path).into(),
            native_id: id.into(),
            revision: [0; 32],
            tokenization: TokenizationPolicy::Heuristic,
            schema_version: 1,
            output_version: 1,
            compact_previews: false,
        })
    };
    let pairs = [
        (key(vec![0xff], "id"), key(vec![0xfe], "id")),
        (key(b"ab".to_vec(), "c"), key(b"a".to_vec(), "bc")),
    ];
    for (left, right) in pairs {
        assert_ne!(left, right);
        assert_ne!(etag_for_key(&left), etag_for_key(&right));
    }
}

#[test]
fn a_read_during_which_a_file_changed_has_an_etag_no_later_request_matches() {
    let directory = tempfile::tempdir().expect("temporary folder");
    let path = directory.path().join("events.jsonl");
    let workspace = directory.path().join("workspace.yaml");
    fs::copy(
        "fixtures/copilot/home/session-state/1c000000-0000-4000-8000-000000000001/events.jsonl",
        &path,
    )
    .expect("fixture");
    fs::write(&workspace, "name: before\n").expect("workspace");
    let locator = FileLocator {
        path,
        reader: FileReader::Copilot,
    };
    let key = file_cache_key(&locator.path, locator.reader, config()).expect("key");
    let response = execute_analysis_observed(locator.clone(), config(), key.clone(), || {
        fs::write(&workspace, "name: renamed during the read\n").expect("rename");
    })
    .expect("analysis");
    assert!(String::from_utf8_lossy(&response.body).contains("renamed during the read"));
    assert!(!response.cacheable);
    assert_ne!(
        response.etag,
        etag_for_key(&AnalysisCacheKey::File(key.clone()))
    );
    assert_ne!(response.etag, analyse(&locator).etag);

    // A rewrite before the first byte is read cannot be told apart from an append.
    let (_directory, locator) = pi_session(PI_LOG);
    let key = file_cache_key(&locator.path, locator.reader, config()).expect("key");
    let rewritten = PI_LOG.replace("copilot-economics", "another-session") + &appended_call();
    let response = execute_analysis_observed(locator.clone(), config(), key.clone(), || {
        fs::write(&locator.path, &rewritten).expect("rewrite");
    })
    .expect("analysis");
    assert!(String::from_utf8_lossy(&response.body).contains("another-session"));
    assert!(!response.cacheable);
    assert_ne!(response.etag, etag_for_key(&AnalysisCacheKey::File(key)));
}

#[test]
fn a_file_that_is_briefly_short_is_read_again() {
    let directory = tempfile::tempdir().expect("temporary folder");
    let path = directory.path().join("session.jsonl");
    fs::write(&path, "a".repeat(200_000)).expect("session");
    let mut attempts = 0;
    let (length, stamp) = snapshot::read(&path, |input, _| {
        attempts += 1;
        if attempts == 1 {
            fs::write(&path, "b".repeat(100_000)).expect("shorten");
        }
        let mut text = Vec::new();
        input.read_to_end(&mut text).expect("read");
        if attempts == 1 {
            append(&path, "b".repeat(200_000).as_bytes());
        }
        Ok(text.len())
    })
    .expect("second read");
    assert_eq!(attempts, 2);
    assert_eq!(length as u64, stamp.byte_size);
}
