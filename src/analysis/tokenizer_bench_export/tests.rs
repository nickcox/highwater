use super::*;
use rusqlite::Connection;
use std::os::unix::fs::PermissionsExt;

fn scratch() -> tempfile::TempDir {
    let parent = Path::new(env!("CARGO_MANIFEST_DIR")).join("target");
    fs::create_dir_all(&parent).unwrap();
    tempfile::Builder::new()
        .permissions(fs::Permissions::from_mode(0o700))
        .tempdir_in(parent)
        .unwrap()
}

fn output(work: &Path, name: &str) -> PathBuf {
    let path = work.join(name);
    fs::create_dir(&path).unwrap();
    fs::set_permissions(&path, fs::Permissions::from_mode(0o700)).unwrap();
    path
}

fn config(output_dir: PathBuf, roots: &[(&str, Vec<PathBuf>)]) -> Config {
    Config {
        schema_version: SCHEMA,
        evidence_policy: EVIDENCE_POLICY.into(),
        output_dir,
        seed: 42,
        source_roots: Some(
            roots
                .iter()
                .map(|(name, paths)| (name.to_string(), paths.clone()))
                .collect(),
        ),
        max_sessions: None,
        identity_key_file: None,
    }
}

fn results(dir: &Path) -> (Vec<Value>, Value) {
    let manifest = fs::read(dir.join(MANIFEST)).unwrap();
    let corpus = fs::read(dir.join(CORPUS)).unwrap();
    let manifest: Value = serde_json::from_slice(&manifest).unwrap();
    let rows = corpus
        .split(|&byte| byte == b'\n')
        .filter(|line| !line.is_empty())
        .map(|line| serde_json::from_slice(line).unwrap())
        .collect::<Vec<_>>();
    assert_eq!(rows.len(), manifest["caseCount"].as_u64().unwrap() as usize);
    assert_eq!(
        manifest["corpusBlake3"],
        blake3::hash(&corpus).to_hex().as_str()
    );
    (rows, manifest)
}

fn has(row: &Value, reason: &str) -> bool {
    row["exclusions"]
        .as_array()
        .unwrap()
        .iter()
        .any(|code| code == reason)
}

fn pi_header(id: &str) -> Value {
    json!({"type":"session", "version":3, "id":id, "cwd":"/not-for-export/private-workspace"})
}

fn user(id: &str, parent: Option<&str>, text: &str) -> Value {
    json!({"type":"message", "id":id, "parentId":parent, "message":{"role":"user", "content":[{"type":"text", "text":text}]}})
}

fn assistant(
    id: &str,
    parent: &str,
    text: &str,
    input: u64,
    cache_read: u64,
    cache_write: u64,
) -> Value {
    json!({"type":"message", "id":id, "parentId":parent, "timestamp":"2026-01-01T00:00:00Z",
        "message": {"role":"assistant", "content":[{"type":"text", "text":text}],
        "provider":"openai", "model":"gpt-4o", "api":"openai-completions", "stopReason":"stop",
        "usage":{"input":input, "output":3, "cacheRead":cache_read, "cacheWrite":cache_write,
        "cacheWrite1h":cache_write, "totalTokens":9999, "reasoning":0}}})
}

fn write_jsonl(path: &Path, records: &[Value]) {
    let mut output = File::create(path).unwrap();
    for record in records {
        serde_json::to_writer(&mut output, record).unwrap();
        output.write_all(b"\n").unwrap();
    }
}

#[test]
fn prompt_growth_uses_total_with_cache_included_once_and_keeps_zero_and_negative() {
    let work = scratch();
    let path = work.path().join("test.jsonl");
    write_jsonl(
        &path,
        &[
            pi_header("test-session"),
            user("u1", None, " \r\n🪐ø\0 "),
            assistant("a1", "u1", "first response", 100, 10, 20),
            user("u2", Some("a1"), "additional prompt"),
            assistant("a2", "u2", "second response", 40, 70, 20),
            user("u3", Some("a2"), "another prompt"),
            assistant("a3", "u3", "third response", 40, 20, 10),
            user("u4", Some("a3"), "final prompt"),
            assistant("a4", "u4", "final answer", 10, 90, 10),
        ],
    );
    let run = output(work.path(), "run");
    export(&config(run.clone(), &[("pi", vec![path])])).unwrap();
    let (rows, _) = results(&run);
    let growth: Vec<_> = rows
        .iter()
        .filter(|r| r["trial"] == "inputGrowth")
        .collect();
    assert_eq!(
        growth
            .iter()
            .map(|r| r["referenceTokens"].as_i64())
            .collect::<Vec<_>>(),
        [None, Some(0), Some(-60), Some(40)]
    );
    assert!(growth[1..3]
        .iter()
        .all(|r| r["evidence"] == "diagnostic" && has(r, "nonPositiveGrowth")));
    assert!(growth[3]["evidence"] == "diagnostic" && has(growth[3], "requestSettingsUnverified"));
    assert_eq!(growth[1]["parts"].as_array().unwrap().len(), 2);
    assert!(rows
        .iter()
        .any(|r| r["trial"] == "output" && r["evidence"] == "strict"));
    assert!(rows.iter().any(|r| r["trial"] == "textParity"
        && r["evidence"] == "parity"
        && r["parts"][0]["text"] == " \r\n🪐ø\0 "));
}

#[test]
fn invalid_target_label_is_redacted_from_corpus_and_manifest() {
    let work = scratch();
    let path = work.path().join("test.jsonl");
    let mut reply = assistant("a1", "u1", "plain reply", 100, 0, 0);
    let invalid = "C:/tokenizer-fixture-private-path/model";
    reply["message"]["model"] = json!(invalid);
    reply["message"]["usage"]["reasoning"] = json!(1);
    write_jsonl(
        &path,
        &[
            pi_header("test-session"),
            user("u1", None, "plain prompt"),
            reply,
        ],
    );
    let run = output(work.path(), "run");
    export(&config(run.clone(), &[("pi", vec![path])])).unwrap();
    let (rows, _) = results(&run);
    assert!(!rows.is_empty());
    assert!(rows.iter().all(|row| row["target"]["model"].is_null()
        && row["evidence"] == "unverified"
        && has(row, "invalidTargetLabel")));
    for (trial, reference) in [("wholeContext", 100), ("output", 3)] {
        let row = rows.iter().find(|row| row["trial"] == trial).unwrap();
        assert_eq!(row["referenceTokens"], reference);
        assert_eq!(row["usageEvidence"]["current"], "recorded");
    }
    assert!(rows
        .iter()
        .any(|row| row["trial"] == "output" && row["referenceKind"] == "reportedOutput"));
    let parity: Vec<_> = rows
        .iter()
        .filter(|row| row["trial"] == "textParity")
        .collect();
    assert!(
        !parity.is_empty()
            && parity.iter().all(|row| row["referenceTokens"].is_null()
                && row["parts"].as_array().unwrap().is_empty())
    );
    for name in [CORPUS, MANIFEST] {
        assert!(!fs::read_to_string(run.join(name))
            .unwrap()
            .contains(invalid));
    }
}

#[test]
fn unrendered_claude_attachment_between_calls_blocks_only_growth_composition() {
    let work = scratch();
    let mut fixture = include_str!(
        "../../../fixtures/claude-code/projects/-synthetic-project/attachments-unrendered.jsonl"
    )
    .lines()
    .map(|line| serde_json::from_str::<Value>(line).unwrap());
    let mut attachment = fixture.next().unwrap();
    let mut first_user = fixture.next().unwrap();
    let first_reply = fixture.next().unwrap();
    first_user["parentUuid"] = Value::Null;
    attachment["parentUuid"] = first_reply["uuid"].clone();
    attachment["timestamp"] = json!("2026-10-01T00:00:04.000Z");
    let mut next_user = first_user.clone();
    next_user["uuid"] = json!("s9-u2");
    next_user["timestamp"] = json!("2026-10-01T00:00:05.000Z");
    next_user["message"]["content"] = json!("Next question.");
    let mut next_reply = first_reply.clone();
    next_reply["uuid"] = json!("s9-a2");
    next_reply["parentUuid"] = next_user["uuid"].clone();
    next_reply["timestamp"] = json!("2026-10-01T00:00:06.000Z");
    next_reply["message"]["id"] = json!("msg_s9_2");
    next_reply["requestId"] = json!("req_msg_s9_2");
    next_reply["message"]["usage"]["input_tokens"] = json!(43);
    let path = work.path().join("test.jsonl");
    let mut control_parts = Vec::new();
    for (name, with_attachment) in [("control", false), ("attachment", true)] {
        let run = output(work.path(), name);
        let mut records = vec![first_user.clone(), first_reply.clone()];
        next_user["parentUuid"] = if with_attachment {
            attachment["uuid"].clone()
        } else {
            first_reply["uuid"].clone()
        };
        if with_attachment {
            records.push(attachment.clone());
        }
        records.extend([next_user.clone(), next_reply.clone()]);
        write_jsonl(&path, &records);
        export(&config(run.clone(), &[("claude-code", vec![path.clone()])])).unwrap();
        let (rows, _) = results(&run);
        let growth = rows
            .iter()
            .find(|row| row["trial"] == "inputGrowth" && row["referenceTokens"] == 40)
            .unwrap();
        let parts: Vec<_> = growth["parts"]
            .as_array()
            .unwrap()
            .iter()
            .map(|part| part["text"].clone())
            .collect();
        assert!(!parts.is_empty());
        assert_eq!(growth["usageEvidence"]["current"], "recorded");
        assert_eq!(growth["usageEvidence"]["preceding"], "recorded");
        assert_eq!(
            has(growth, "unrenderedAttachmentBoundaryUnverified"),
            with_attachment
        );
        assert_eq!(
            growth["evidence"],
            if with_attachment {
                "unverified"
            } else {
                "diagnostic"
            }
        );
        assert!(rows
            .iter()
            .filter(|r| r["trial"] != "inputGrowth")
            .all(|r| !has(r, "unrenderedAttachmentBoundaryUnverified")));
        if with_attachment {
            assert_eq!(parts, control_parts);
        } else {
            control_parts = parts;
        }
    }
}

#[test]
fn retained_growth_reports_reasoning_and_nontext_omissions_independently() {
    let work = scratch();
    let path = work.path().join("test.jsonl");
    for (name, thinking, image) in [
        ("reasoning", true, false),
        ("image", false, true),
        ("mixed", true, true),
    ] {
        let run = output(work.path(), name);
        let mut first = assistant("a1", "u1", "first reply", 100, 0, 0);
        let content = first["message"]["content"].as_array_mut().unwrap();
        if thinking {
            content.push(json!({"type":"thinking", "thinking":"omitted reasoning"}));
        }
        if image {
            content.push(json!({"type":"image", "data":"AA==", "mimeType":"image/png"}));
        }
        write_jsonl(
            &path,
            &[
                pi_header("session"),
                user("u1", None, "first prompt"),
                first,
                user("u2", Some("a1"), "second prompt"),
                assistant("a2", "u2", "second reply", 120, 0, 0),
                user("u3", Some("a2"), "third prompt"),
                assistant("a3", "u3", "third reply", 160, 0, 0),
            ],
        );
        export(&config(run.clone(), &[("pi", vec![path.clone()])])).unwrap();
        let (rows, _) = results(&run);
        let growth = |n| {
            rows.iter()
                .find(|row| row["trial"] == "inputGrowth" && row["referenceTokens"] == n)
                .unwrap()
        };
        let added = growth(20);
        assert_eq!(added["evidence"], "unverified");
        assert_eq!(has(added, "addedReasoningUnmeasured"), thinking);
        assert_eq!(has(added, "unmeasuredPayload"), image);
        assert!(!has(added, "retainedReasoningCancellationUnverified"));
        assert!(!has(added, "retainedPayloadCancellationUnverified"));
        let retained = growth(40);
        assert_eq!(retained["evidence"], "diagnostic");
        assert_eq!(
            has(retained, "retainedReasoningCancellationUnverified"),
            thinking
        );
        assert_eq!(
            has(retained, "retainedPayloadCancellationUnverified"),
            image
        );
        assert!(!has(retained, "addedReasoningUnmeasured"));
        assert!(!has(retained, "unmeasuredPayload"));
    }
}

#[test]
fn estimates_do_not_reuse_prompt_output_or_reasoning_counts() {
    let work = scratch();
    let path = work.path().join("test.jsonl");
    let mut records = vec![
        pi_header("test-session"),
        user("u1", None, "independent text"),
        assistant("a1", "u1", "independent answer", 100, 0, 0),
        user("u2", Some("a1"), "other independent text"),
        assistant("a2", "u2", "done", 120, 0, 0),
        user("u3", Some("a2"), "third request"),
        assistant("a3", "u3", "third answer", 140, 0, 0),
    ];
    for &index in &[2, 4, 6] {
        records[index]["message"]["model"] = json!("claude-opus-4-7");
        records[index]["message"]["provider"] = json!("anthropic");
        records[index]["message"]["api"] = json!("anthropic-messages");
    }
    records[2]["message"]["content"]
        .as_array_mut()
        .unwrap()
        .insert(
            0,
            json!({"type":"thinking", "thinking":"not actual retained reasoning"}),
        );
    records[2]["message"]["usage"]["reasoning"] = json!(10);
    records[2]["message"]["usage"]["output"] = json!(14);
    let run1 = output(work.path(), "first");
    write_jsonl(&path, &records);
    export(&config(run1.clone(), &[("pi", vec![path.clone()])])).unwrap();
    let run2 = output(work.path(), "second");
    let mut config = config(run2.clone(), &[("pi", vec![path.clone()])]);
    config.identity_key_file = Some(run1.join(KEY_NAME));
    records[2]["message"]["usage"]["input"] = json!(10000);
    records[2]["message"]["usage"]["reasoning"] = json!(10000);
    records[2]["message"]["usage"]["output"] = json!(10001);
    write_jsonl(&path, &records);
    export(&config).unwrap();
    let (rows1, _) = results(&run1);
    let (rows2, _) = results(&run2);
    assert_eq!(rows1.len(), rows2.len());
    for (first, second) in rows1.iter().zip(&rows2) {
        assert_eq!(first["caseId"], second["caseId"]);
        assert_eq!(first["parts"], second["parts"]);
        assert!(first["parts"].as_array().unwrap().iter().all(|part| ![
            "thinking",
            "unrecordedContext"
        ]
        .iter()
        .any(|kind| part["kind"] == *kind)));
    }
    for (rows, adjusted_output) in [(&rows1, 4), (&rows2, 1)] {
        assert!(rows.iter().any(|row| has(row, "addedReasoningUnmeasured")
            && row["evidence"] == "unverified"
            && row["referenceTokens"].is_number()));
        assert!(rows
            .iter()
            .any(|row| has(row, "retainedReasoningCancellationUnverified")
                && row["evidence"] == "diagnostic"
                && row["referenceTokens"] == 20));
        assert!(rows.iter().any(|row| has(row, "wholeReasoningOmitted")
            && row["evidence"] == "diagnostic"
            && row["referenceTokens"] == 140));
        assert!(rows.iter().any(|row| row["referenceKind"]
            == "reportedOutputMinusRecordedReasoning"
            && row["evidence"] == "diagnostic"
            && row["referenceTokens"] == adjusted_output));
    }
    let whole = |r: &Value| r["trial"] == "wholeContext" && r["referenceTokens"].is_number();
    assert_eq!(
        rows1.iter().find(|r| whole(r)).unwrap()["referenceTokens"],
        100
    );
    assert_eq!(
        rows2.iter().find(|r| whole(r)).unwrap()["referenceTokens"],
        10000
    );
}

#[test]
fn output_keeps_usage_separate_from_nonplain_or_unverified_composition() {
    let work = scratch();
    let path = work.path().join("test.jsonl");
    let mut mixed = assistant("a1", "u1", "visible reply", 100, 0, 0);
    mixed["message"]["content"]
        .as_array_mut()
        .unwrap()
        .push(json!({
            "type":"toolCall", "id":"tool-1", "name":"read", "arguments":{"path":"example"}
        }));
    mixed["message"]["usage"]["output"] = json!(90);
    mixed["message"]["usage"]["reasoning"] = json!(20);
    let mut missing_reasoning = assistant("a2", "u2", "visible text", 110, 0, 0);
    missing_reasoning["message"]["usage"]
        .as_object_mut()
        .unwrap()
        .remove("reasoning");
    let mut stopped_early = assistant("a3", "u3", "truncated text", 120, 0, 0);
    stopped_early["message"]["stopReason"] = json!("length");
    stopped_early["message"]["usage"]["output"] = json!(15);
    stopped_early["message"]["usage"]["reasoning"] = json!(7);
    write_jsonl(
        &path,
        &[
            pi_header("session"),
            user("u1", None, "hello"),
            mixed,
            user("u2", Some("a1"), "second request"),
            missing_reasoning,
            user("u3", Some("a2"), "third request"),
            stopped_early,
            user("u4", Some("a3"), "next"),
            assistant("a4", "u4", "final", 130, 0, 0),
        ],
    );
    let run = output(work.path(), "run");
    export(&config(run.clone(), &[("pi", vec![path])])).unwrap();
    let (rows, manifest) = results(&run);
    assert_eq!(manifest["evidencePolicy"], EVIDENCE_POLICY);
    let output: Vec<_> = rows.iter().filter(|row| row["trial"] == "output").collect();
    for (index, (reference, reason)) in [
        (90, "notPlainTextOutput"),
        (3, "outputReasoningUnmeasured"),
        (15, "outputStopUnverified"),
    ]
    .into_iter()
    .enumerate()
    {
        let row = output[index];
        assert_eq!(row["referenceTokens"], reference);
        assert_eq!(row["referenceKind"], "reportedOutput");
        assert_eq!(row["usageEvidence"]["current"], "recorded");
        assert_eq!(row["evidence"], "unverified");
        assert!(has(row, reason));
    }
    assert!(output[0]["parts"].as_array().unwrap().is_empty());
}

#[test]
fn missing_and_failed_calls_are_not_zero_or_bridged() {
    let work = scratch();
    let path = work.path().join("test.jsonl");
    let mut failed = assistant("a2", "u2", "failed stream", 0, 0, 0);
    failed["message"]["stopReason"] = json!("error");
    failed["message"]["usage"] =
        json!({"input":0, "output":0, "cacheRead":0, "cacheWrite":0, "totalTokens":0});
    let mut missing = assistant("a3", "u3", "missing cache write", 90, 90, 0);
    missing["message"]["usage"]
        .as_object_mut()
        .unwrap()
        .remove("cacheWrite");
    write_jsonl(
        &path,
        &[
            pi_header("session"),
            user("u1", None, "hello"),
            assistant("a1", "u1", "one", 100, 0, 0),
            user("u2", Some("a1"), "second request"),
            failed,
            user("u3", Some("a2"), "third request"),
            missing,
        ],
    );
    let run = output(work.path(), "run");
    export(&config(run.clone(), &[("pi", vec![path])])).unwrap();
    let (rows, _) = results(&run);
    assert!(rows
        .iter()
        .filter(|r| r["trial"] == "inputGrowth")
        .all(|r| r["referenceTokens"].is_null()));
    assert!(rows
        .iter()
        .any(|r| has(r, "usagePlaceholder") && r["referenceTokens"].is_null()));
    assert!(rows
        .iter()
        .any(|r| has(r, "missingOrInvalidPromptTotal") && r["referenceTokens"].is_null()));
}

#[test]
fn stable_private_snapshot_uses_only_active_branch_and_reports_failures() {
    let work = scratch();
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("fixtures/pi/branch.jsonl");
    let dir = output(work.path(), "sources");
    let path = dir.join("fixture-copy.jsonl");
    fs::copy(fixture, &path).unwrap();
    let mut tail = fs::OpenOptions::new().append(true).open(&path).unwrap();
    tail.write_all(b"{\"private-unfinished-record").unwrap();
    let malformed = dir.join("malformed.jsonl");
    fs::write(&malformed, b"{not-a-valid-private-record}\n").unwrap();
    write_jsonl(
        &dir.join("future.jsonl"),
        &[json!({"type":"session", "version":99, "id":"future"})],
    );
    let roots = [("pi", vec![dir, work.path().join("absent")])];
    let run1 = output(work.path(), "first");
    let first = config(run1.clone(), &roots);
    export(&first).unwrap();
    assert_eq!(export(&first), Err("outputAlreadyExists"));
    let run2 = output(work.path(), "second");
    let mut second = config(run2.clone(), &roots);
    second.identity_key_file = Some(run1.join(KEY_NAME));
    export(&second).unwrap();
    let (rows, manifest) = results(&run1);
    assert_eq!(
        fs::read(run1.join(CORPUS)).unwrap(),
        fs::read(run2.join(CORPUS)).unwrap()
    );
    assert_eq!(manifest, results(&run2).1);
    let reasons = &manifest["countsByExclusion"];
    for code in [
        "unfinishedTailExcluded",
        "sourceRootUnavailable",
        "malformedSourceRecord",
        "unsupportedPiSchemaVersion",
    ] {
        assert_eq!(reasons[code], 1);
    }
    let corpus = fs::read_to_string(run1.join(CORPUS)).unwrap();
    let manifest = manifest.to_string();
    assert!(corpus.contains("branch B") && !corpus.contains("branch A"));
    assert!(!corpus.contains("private-unfinished-record") && !corpus.contains("fixture-branch"));
    for hidden in [
        "branch B",
        "fixture-branch",
        "fixture-copy.jsonl",
        "not-a-valid-private-record",
        "/tmp/project",
    ] {
        assert!(!manifest.contains(hidden));
    }
    for row in rows {
        for field in ["caseId", "sessionId", "groupId"] {
            assert!(Id::from_hex(row[field].as_str().unwrap()).is_ok());
        }
    }
    for path in [run1.join(CORPUS), run1.join(MANIFEST), run1.join(KEY_NAME)] {
        assert_eq!(fs::metadata(path).unwrap().permissions().mode() & 0o077, 0);
    }
    assert_eq!(fs::read_dir(run1).unwrap().count(), 3);
    let open = output(work.path(), "insecure");
    fs::set_permissions(&open, fs::Permissions::from_mode(0o755)).unwrap();
    assert_eq!(export(&config(open, &roots)), Err("insecurePermissions"));
}

#[test]
fn copied_calls_and_related_sessions_are_grouped_without_merging_independent_repeats() {
    let work = scratch();
    let root = output(work.path(), "sources");
    let append = |name: &str, last: &str, reply: &str| {
        write_jsonl(
            &root.join(format!("{name}.jsonl")),
            &[
                pi_header(name),
                user("u1", None, "identical history"),
                assistant("a1", "u1", "copied reply", 100, 0, 0),
                user(&format!("u-{last}"), Some("a1"), "independent repeat"),
                assistant(last, &format!("u-{last}"), reply, 200, 0, 0),
            ],
        );
    };
    append("one", "a2", "same new response");
    append("two", "a3", "same new response");
    let run = output(work.path(), "run");
    export(&config(run.clone(), &[("pi", vec![root.clone()])])).unwrap();
    let (rows, manifest) = results(&run);
    assert_eq!(manifest["countsBySourceExclusion"]["duplicateCall"], 1);
    let output: Vec<_> = rows.iter().filter(|r| r["trial"] == "output").collect();
    assert_eq!(output.len(), 3);
    assert_eq!(
        output
            .iter()
            .filter(|r| r["parts"][0]["text"] == "same new response")
            .count(),
        2
    );
    assert!(output.iter().all(|r| r["groupId"] == output[0]["groupId"]));
    assert!(output
        .iter()
        .any(|r| r["sessionId"] != output[0]["sessionId"]));
    let bounded = self::output(work.path(), "bounded");
    let mut selected = config(bounded.clone(), &[("pi", vec![root])]);
    selected.max_sessions = Some(1);
    export(&selected).unwrap();
    assert_eq!(
        results(&bounded).1["countsByExclusion"]["outsideSessionLimit"],
        1
    );
}

fn directory_bytes(path: &Path) -> BTreeMap<PathBuf, Vec<u8>> {
    fs::read_dir(path)
        .unwrap()
        .map(|entry| {
            let entry = entry.unwrap();
            (
                PathBuf::from(entry.file_name()),
                fs::read(entry.path()).unwrap(),
            )
        })
        .collect()
}

fn sandbox_available(work: &Path) -> bool {
    // On macOS we require the fixture to exercise real read-only WAL backup. Other CI
    // runners may not install bubblewrap or allow user namespaces; exercise fail-closed there.
    if cfg!(target_os = "macos") {
        return true;
    }
    let work = work.canonicalize().unwrap();
    snapshots::sandbox_command(&work).is_ok_and(|mut command| {
        command
            .arg("/bin/sh")
            .args(["-c", "exit 0"])
            .stdin(std::process::Stdio::null())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .status()
            .is_ok_and(|status| status.success())
    })
}

#[test]
fn database_backup_sees_committed_wal_but_not_uncommitted_state() {
    let work = scratch();
    let originals = output(work.path(), "originals");
    let db = originals.join("open.db");
    let writer = Connection::open(&db).unwrap();
    writer
        .execute_batch("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0;")
        .unwrap();
    writer
        .execute_batch(include_str!("../../../fixtures/opencode/legacy-schema.sql"))
        .unwrap();
    writer
        .execute_batch(include_str!("../../../fixtures/opencode/simple.sql"))
        .unwrap();
    writer.execute_batch("BEGIN; INSERT INTO session (id, directory, title, version, time_created, time_updated) VALUES ('never_committed','/synthetic','ignored','1.4.0', 20, 200);").unwrap();
    assert!(fs::metadata(originals.join("open.db-wal")).unwrap().len() > 32);
    let before = directory_bytes(&originals);
    let copy_path = work.path().join("backup.db");
    let result = snapshots::backup_database(&db, &copy_path);
    assert_eq!(directory_bytes(&originals), before);
    let run = output(work.path(), "run");
    export(&config(run.clone(), &[("opencode", vec![db])])).unwrap();
    assert_eq!(directory_bytes(&originals), before);
    let (rows, manifest) = results(&run);
    if !sandbox_available(work.path()) {
        assert!(matches!(
            result,
            Err("databaseSandboxUnavailable" | "databaseReadOnlySnapshotUnavailable")
        ));
        assert!(rows.is_empty());
        assert!(!copy_path.exists());
        return;
    }
    result.unwrap();
    let backup = Connection::open(copy_path).unwrap();
    let count: u32 = backup
        .query_row("SELECT count(*) FROM session", [], |r| r.get(0))
        .unwrap();
    assert_eq!(count, 1);
    assert_eq!(manifest["countsBySource"]["opencode"]["loaded"], 1);
    assert!(manifest["snapshots"]
        .as_array()
        .unwrap()
        .iter()
        .any(|source| source["kind"] == "sqliteBackup"));
    assert!(rows
        .iter()
        .any(|r| r["trial"] == "wholeContext" && r["referenceTokens"] == 90));
    assert!(rows
        .iter()
        .filter(|r| r["trial"] == "output")
        .all(|r| r["evidence"] != "strict"));
    writer.execute_batch("ROLLBACK").unwrap();
}

#[test]
fn closed_wal_and_failed_database_opens_never_modify_source_directory() {
    let work = scratch();
    let originals = output(work.path(), "originals");
    let closed = originals.join("closed.db");
    let writer = Connection::open(&closed).unwrap();
    writer
        .execute_batch(
            "PRAGMA journal_mode=WAL; CREATE TABLE value(n); INSERT INTO value VALUES(17);",
        )
        .unwrap();
    drop(writer);
    let malformed = originals.join("malformed.db");
    fs::write(&malformed, b"not a database").unwrap();
    let before = directory_bytes(&originals);
    assert_eq!(before.len(), 2);
    let snapshot = work.path().join("closed-copy.db");
    match snapshots::backup_database(&closed, &snapshot) {
        Ok(()) => {
            let reader = Connection::open(&snapshot).unwrap();
            assert_eq!(
                reader
                    .query_row("SELECT n FROM value", [], |r| r.get::<_, i64>(0))
                    .unwrap(),
                17
            );
        }
        Err(code) => {
            assert!(matches!(
                code,
                "databaseSandboxUnavailable" | "databaseReadOnlySnapshotUnavailable"
            ));
            assert!(!snapshot.exists());
        }
    }
    assert_eq!(directory_bytes(&originals), before);
    let failed = work.path().join("malformed-copy.db");
    assert!(matches!(
        snapshots::backup_database(&malformed, &failed),
        Err("databaseSandboxUnavailable" | "databaseReadOnlySnapshotUnavailable")
    ));
    assert!(!failed.exists());
    assert_eq!(directory_bytes(&originals), before);
    let run = output(work.path(), "unsafe-databases");
    export(&config(
        run.clone(),
        &[("opencode", vec![closed, malformed])],
    ))
    .unwrap();
    assert!(results(&run).0.is_empty());
    assert_eq!(directory_bytes(&originals), before);
}

#[test]
fn sqlite_helper_invoked_without_sandbox_fails_before_opening_source() {
    use std::process::{Command, Stdio};
    let work = scratch();
    let originals = output(work.path(), "originals");
    let source = originals.join("source.db");
    Connection::open(&source)
        .unwrap()
        .execute_batch("PRAGMA journal_mode=WAL; CREATE TABLE example (n);")
        .unwrap();
    let before = directory_bytes(&originals);
    assert_eq!(before.len(), 1);
    let target = work.path().join("should-not-exist.db");
    let guard = tempfile::NamedTempFile::new_in(work.path()).unwrap();
    let status = Command::new(std::env::current_exe().unwrap())
        .args([
            "analysis::tokenizer_bench_export::snapshots::sqlite_backup_helper",
            "--ignored",
            "--exact",
        ])
        .env_clear()
        .env("HIGHWATER_BENCH_SQLITE_SOURCE", &source)
        .env("HIGHWATER_BENCH_SQLITE_TARGET", &target)
        .env("HIGHWATER_BENCH_SQLITE_GUARD", guard.path())
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status()
        .unwrap();
    assert!(!status.success());
    assert!(!target.exists());
    assert_eq!(directory_bytes(&originals), before);
}

#[test]
fn discovers_compressed_codex_archives_with_production_reader() {
    let work = scratch();
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("fixtures/codex/home");
    let run = output(work.path(), "run");
    export(&config(run.clone(), &[("codex", vec![root])])).unwrap();
    let (rows, manifest) = results(&run);
    assert!(rows.iter().any(|r| r["harness"] == "codex"));
    assert!(
        manifest["snapshots"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|source| source["kind"] == "compressedFile"
                && source["selectedRecords"].is_number())
            .count()
            >= 2
    );
}

fn assert_vscode_trace_backup(manifest: &Value, used: bool) {
    let snapshots = manifest["snapshots"].as_array().unwrap();
    let transcript = snapshots
        .iter()
        .find(|source| source["harness"] == "vscode-copilot" && source["kind"] == "filePrefix")
        .expect("VS Code transcript snapshot");
    let backup = snapshots
        .iter()
        .find(|source| source["harness"] == "vscode-copilot" && source["kind"] == "sqliteBackup");
    if used {
        let backup = backup.expect("VS Code trace database backup");
        assert!(backup["snapshotId"].is_string());
        assert_eq!(transcript["traceSnapshotId"], backup["snapshotId"]);
    } else {
        assert!(backup.is_none());
        assert_eq!(transcript.get("traceSnapshotId"), Some(&Value::Null));
    }
}

#[test]
fn vscode_session_uses_frozen_traces_without_double_counting_cache() {
    let work = scratch();
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("fixtures/vscode-copilot/User");
    let relative = "workspaceStorage/4e5f6a7b/chatSessions/22222222-remote.jsonl";
    let user = work.path().join("User");
    let session = user.join(relative);
    fs::create_dir_all(session.parent().unwrap()).unwrap();
    fs::copy(fixture.join(relative), &session).unwrap();
    let database = user.join("globalStorage/github.copilot-chat/agent-traces.db");
    fs::create_dir_all(database.parent().unwrap()).unwrap();
    let writer = Connection::open(database).unwrap();
    writer
        .execute_batch("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0;")
        .unwrap();
    writer
        .execute_batch(include_str!("../../../fixtures/vscode-copilot/traces.sql"))
        .unwrap();
    let run = output(work.path(), "run");
    export(&config(run.clone(), &[("vscode-copilot", vec![user])])).unwrap();
    let (rows, manifest) = results(&run);
    let sandbox = sandbox_available(work.path());
    assert_vscode_trace_backup(&manifest, sandbox);
    if !sandbox {
        assert_eq!(
            manifest["countsBySource"]["vscode-copilot"]["tracesNotUsed"],
            1
        );
        assert_eq!(manifest["countsBySource"]["vscode-copilot"]["loaded"], 1);
        return;
    }
    assert!(rows.iter().any(|r| r["trial"] == "wholeContext"
        && r["referenceTokens"] == 900
        && r["evidence"] == "diagnostic"));
}

#[test]
fn parity_separates_raw_tool_arguments_from_rendered_tool_calls() {
    let work = scratch();
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("fixtures/pi/tools.jsonl");
    let run = output(work.path(), "run");
    export(&config(run.clone(), &[("pi", vec![fixture])])).unwrap();
    let (rows, _) = results(&run);
    let text = |kind| {
        rows.iter()
            .find(|r| r["trial"] == "textParity" && r["parts"][0]["kind"] == kind)
            .unwrap()
    };
    assert_eq!(
        text("toolArguments")["parts"][0]["text"],
        "{\"command\":\"npm test\"}"
    );
    assert_eq!(
        text("renderedToolCall")["parts"][0]["text"],
        "bash\n{\"command\":\"npm test\"}"
    );
    assert!(text("renderedToolCall")["referenceTokens"].is_null());
    assert_eq!(
        text("renderedToolCall")["metadata"]["baselineFamily"],
        "unicode-scalar-div-4"
    );
    assert_eq!(
        text("renderedToolCall")["metadata"]["baselineFallback"],
        true
    );
}

#[test]
fn vscode_trace_backup_requires_selected_companion_and_cannot_follow_escaping_links() {
    use std::os::unix::fs::symlink;
    let work = scratch();
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("fixtures/vscode-copilot/User");
    let relative = "workspaceStorage/4e5f6a7b/chatSessions/22222222-remote.jsonl";
    let user = work.path().join("User");
    let transcript = user.join(relative);
    fs::create_dir_all(transcript.parent().unwrap()).unwrap();
    fs::copy(fixture.join(relative), &transcript).unwrap();
    let trace = user.join("globalStorage/github.copilot-chat/agent-traces.db");
    fs::create_dir_all(trace.parent().unwrap()).unwrap();
    {
        let writer = Connection::open(&trace).unwrap();
        writer
            .execute_batch(include_str!("../../../fixtures/vscode-copilot/traces.sql"))
            .unwrap();
    }
    let before = directory_bytes(trace.parent().unwrap());
    let single = output(work.path(), "single");
    export(&config(
        single.clone(),
        &[("vscode-copilot", vec![transcript.clone()])],
    ))
    .unwrap();
    let (without_trace, manifest) = results(&single);
    assert_eq!(
        manifest["countsBySourceExclusion"]["traceDatabaseNotAuthorised"],
        1
    );
    assert_eq!(manifest["countsBySource"]["vscode-copilot"]["loaded"], 1);
    assert_vscode_trace_backup(&manifest, false);
    assert_eq!(directory_bytes(trace.parent().unwrap()), before);

    let explicit = output(work.path(), "explicit-companion");
    export(&config(
        explicit.clone(),
        &[("vscode-copilot", vec![transcript.clone(), trace.clone()])],
    ))
    .unwrap();
    let (_, manifest) = results(&explicit);
    assert_eq!(
        manifest["countsBySource"]["vscode-copilot"]["traceDatabaseSelected"],
        1
    );
    assert_vscode_trace_backup(&manifest, sandbox_available(work.path()));
    assert_eq!(directory_bytes(trace.parent().unwrap()), before);

    let outside_dir = output(work.path(), "outside");
    let outside = outside_dir.join("agent-traces.db");
    fs::rename(&trace, &outside).unwrap();
    symlink(&outside, &trace).unwrap();
    let before = directory_bytes(&outside_dir);
    let escaped = output(work.path(), "escaped");
    export(&config(
        escaped.clone(),
        &[("vscode-copilot", vec![user.clone()])],
    ))
    .unwrap();
    let (rows, manifest) = results(&escaped);
    assert_eq!(
        manifest["countsBySourceExclusion"]["traceDatabaseNotAuthorised"],
        1
    );
    assert_vscode_trace_backup(&manifest, false);
    let references = |rows: &[Value]| {
        let mut values: Vec<_> = rows
            .iter()
            .map(|row| {
                (
                    row["trial"].to_string(),
                    row["referenceTokens"].as_i64(),
                    row["evidence"].to_string(),
                )
            })
            .collect();
        values.sort();
        values
    };
    assert_eq!(references(&rows), references(&without_trace));
    assert_eq!(directory_bytes(&outside_dir), before);

    fs::remove_file(&trace).unwrap();
    fs::copy(&outside, &trace).unwrap();
    symlink(&outside, trace.with_file_name("agent-traces.db-wal")).unwrap();
    let sidecar = output(work.path(), "sidecar");
    export(&config(sidecar.clone(), &[("vscode-copilot", vec![user])])).unwrap();
    assert_eq!(
        results(&sidecar).1["countsBySourceExclusion"]["traceDatabaseUnsafeSidecar"],
        1
    );
    assert_eq!(directory_bytes(&outside_dir), before);
}

#[test]
fn duplicate_failed_copy_cannot_suppress_complete_output_in_either_order() {
    let work = scratch();
    let failed_path = work.path().join("failed.jsonl");
    let complete_path = work.path().join("complete.jsonl");
    let mut failed = assistant("a-shared", "uf", "incomplete transport fragment", 100, 0, 0);
    failed["message"]["stopReason"] = json!("aborted");
    write_jsonl(
        &failed_path,
        &[
            pi_header("failed-copy"),
            user("uf", None, "failed independent opener"),
            failed,
            user("ul", Some("a-shared"), "follow-up prompt"),
            assistant("a-later", "ul", "later independent response", 250, 0, 0),
        ],
    );
    write_jsonl(
        &complete_path,
        &[
            pi_header("complete-copy"),
            user("uc", None, "complete independent opener"),
            assistant(
                "a-shared",
                "uc",
                "complete response from provider",
                120,
                0,
                0,
            ),
        ],
    );
    let failed_path = failed_path.canonicalize().unwrap();
    let complete_path = complete_path.canonicalize().unwrap();
    let failed_first = |seed| {
        snapshots::sample_rank(seed, Harness::Pi, &failed_path, "")
            < snapshots::sample_rank(seed, Harness::Pi, &complete_path, "")
    };
    let first = failed_first(0);
    let second = (1..4096).find(|&seed| failed_first(seed) != first).unwrap();
    for seed in [0, second] {
        let run = output(work.path(), &format!("run-{seed}"));
        let mut config = config(
            run.clone(),
            &[("pi", vec![failed_path.clone(), complete_path.clone()])],
        );
        config.seed = seed;
        export(&config).unwrap();
        let (rows, manifest) = results(&run);
        assert_eq!(manifest["countsBySourceExclusion"]["duplicateCall"], 1);
        let output_rows: Vec<_> = rows.iter().filter(|row| row["trial"] == "output").collect();
        assert_eq!(output_rows.len(), 2);
        assert!(output_rows.iter().any(|row| row["evidence"] == "strict"
            && row["parts"][0]["text"] == "complete response from provider"));
        assert_eq!(output_rows[0]["groupId"], output_rows[1]["groupId"]);
        assert!(rows.iter().any(|row| row["trial"] == "inputGrowth"
            && has(row, "duplicateCall")
            && row["referenceTokens"].is_null()));
        assert!(!rows
            .iter()
            .any(|row| row["trial"] == "inputGrowth" && row["referenceTokens"].is_number()));
    }
}

#[test]
fn conflicting_complete_duplicates_are_excluded_and_growth_does_not_bridge_them() {
    let work = scratch();
    for i in 1..=2 {
        let id = format!("copy-{i}");
        write_jsonl(
            &work.path().join(format!("{id}.jsonl")),
            &[
                pi_header(&id),
                user("u1", None, &format!("opener {i}")),
                assistant("a-shared", "u1", "the same response text", i * 100, 0, 0),
                user("u2", Some("a-shared"), &format!("next prompt {i}")),
                assistant(
                    &format!("next-{i}"),
                    "u2",
                    &format!("next response {i}"),
                    i * 120,
                    0,
                    0,
                ),
            ],
        );
    }
    let run = output(work.path(), "conflict");
    export(&config(
        run.clone(),
        &[("pi", vec![work.path().to_owned()])],
    ))
    .unwrap();
    let (rows, manifest) = results(&run);
    assert_eq!(
        manifest["countsBySourceExclusion"]["conflictingDuplicateCall"],
        2
    );
    assert!(rows.iter().any(|row| row["trial"] == "output"
        && has(row, "conflictingDuplicateCall")
        && row["referenceTokens"].is_null()));
    assert!(rows
        .iter()
        .filter(|row| row["trial"] == "inputGrowth")
        .all(|row| has(row, "conflictingDuplicateCall") && row["referenceTokens"].is_null()));
    assert!(rows.iter().all(|row| row["groupId"] == rows[0]["groupId"]));
}

#[test]
fn pi_fork_lineage_joins_distinct_histories_without_opening_absent_parent() {
    let work = scratch();
    let parent = work.path().join("parent.jsonl");
    write_jsonl(
        &parent,
        &[
            pi_header("parent-private-id"),
            user("up", None, "unique parent text"),
            assistant("ap", "up", "unique parent reply", 100, 0, 0),
        ],
    );
    let mut forks = Vec::new();
    for (i, relation) in [
        (1, parent.clone()),
        (2, PathBuf::from("unused/../parent.jsonl")),
    ] {
        let mut header = pi_header(&format!("fork-{i}"));
        header["parentSession"] = json!(relation);
        let fork = work.path().join(format!("fork-{i}.jsonl"));
        write_jsonl(
            &fork,
            &[
                header,
                user(&format!("u{i}"), None, &format!("unique fork prompt {i}")),
                assistant(
                    &format!("a{i}"),
                    &format!("u{i}"),
                    &format!("unique fork response {i}"),
                    120,
                    0,
                    0,
                ),
            ],
        );
        forks.push(fork);
    }
    for include_parent in [false, true] {
        let mut files = forks.clone();
        if include_parent {
            files.push(parent.clone());
        }
        let run = output(
            work.path(),
            if include_parent {
                "with-parent"
            } else {
                "without-parent"
            },
        );
        export(&config(run.clone(), &[("pi", files)])).unwrap();
        let (rows, manifest) = results(&run);
        assert_eq!(manifest["groupingPolicy"], "session-fork-copied-history-v3");
        assert_eq!(
            manifest["countsBySource"]["pi"]["loaded"],
            if include_parent { 3 } else { 2 }
        );
        let output: Vec<_> = rows.iter().filter(|row| row["trial"] == "output").collect();
        assert_eq!(output.len(), if include_parent { 3 } else { 2 });
        assert!(output
            .iter()
            .all(|row| row["groupId"] == output[0]["groupId"]));
        assert_eq!(
            fs::read_to_string(run.join(CORPUS))
                .unwrap()
                .contains("unique parent reply"),
            include_parent
        );
        assert!(!manifest.to_string().contains("parent.jsonl"));
    }
}

#[test]
fn selected_pi_file_and_directory_aliases_link_only_admitted_parent_paths() {
    use std::os::unix::fs::symlink;
    let work = scratch();
    let parent_dir = output(work.path(), "real-parents");
    let parent = parent_dir.join("parent.jsonl");
    write_jsonl(
        &parent,
        &[
            pi_header("parent-id"),
            user("up", None, "parent opener"),
            assistant("ap", "up", "parent reply", 100, 0, 0),
        ],
    );
    let file_alias = work.path().join("parent-file.jsonl");
    let directory_alias = work.path().join("parents");
    symlink(&parent, &file_alias).unwrap();
    symlink(&parent_dir, &directory_alias).unwrap();
    let hidden = work.path().join("unselected.jsonl");
    symlink(&parent, &hidden).unwrap();
    let child = work.path().join("child.jsonl");
    for (name, selection, reference, same_group) in [
        ("file", file_alias.clone(), file_alias, true),
        (
            "directory",
            directory_alias.clone(),
            directory_alias.join("parent.jsonl"),
            true,
        ),
        ("unselected", parent, hidden, false),
    ] {
        let mut header = pi_header("child-id");
        header["parentSession"] = json!(reference);
        write_jsonl(
            &child,
            &[
                header,
                user("uc", None, "distinct child opener"),
                assistant("ac", "uc", "distinct child reply", 100, 0, 0),
            ],
        );
        let run = output(work.path(), name);
        export(&config(
            run.clone(),
            &[("pi", vec![selection, child.clone()])],
        ))
        .unwrap();
        let (rows, manifest) = results(&run);
        assert_eq!(manifest["countsBySource"]["pi"]["loaded"], 2);
        let outputs: Vec<_> = rows.iter().filter(|row| row["trial"] == "output").collect();
        assert_eq!(outputs.len(), 2);
        assert_ne!(outputs[0]["sessionId"], outputs[1]["sessionId"]);
        assert_eq!(outputs[0]["groupId"] == outputs[1]["groupId"], same_group);
    }
}

#[test]
fn distinct_invalid_targets_keep_coverage_without_duplicate_parity_parts() {
    let work = scratch();
    let files = ["/secret/invalid-model-one", "/secret/invalid-model-two"]
        .into_iter()
        .enumerate()
        .map(|(i, label)| {
            let path = work.path().join(format!("source-{i}.jsonl"));
            let mut response = assistant(
                &format!("response-{i}"),
                "user",
                "identical assistant reply",
                100,
                0,
                0,
            );
            response["message"]["model"] = json!(label);
            write_jsonl(
                &path,
                &[
                    pi_header(&format!("session-{i}")),
                    user("user", None, "identical shared opener"),
                    response,
                ],
            );
            path
        })
        .collect();
    let run = output(work.path(), "run");
    export(&config(run.clone(), &[("pi", files)])).unwrap();
    let (rows, manifest) = results(&run);
    let parity: Vec<_> = rows
        .iter()
        .filter(|row| row["trial"] == "textParity")
        .collect();
    assert_eq!(parity.len(), 4);
    assert!(rows.iter().all(|row| row["target"]["model"].is_null()
        && row["evidence"] == "unverified"
        && has(row, "invalidTargetLabel")));
    assert!(
        parity
            .iter()
            .all(|row| row["referenceTokens"].is_null()
                && row["parts"].as_array().unwrap().is_empty())
    );
    assert_eq!(
        manifest["countsByCaseExclusion"]["invalidTargetLabel"],
        rows.len()
    );
    assert!(!manifest.to_string().contains("/secret/"));
    assert!(!fs::read_to_string(run.join(CORPUS))
        .unwrap()
        .contains("/secret/"));
}

#[test]
fn verifies_exact_corpus_bytes_and_rejects_missing_or_changed_hash() {
    let work = scratch();
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR")).join("fixtures/pi/branch.jsonl");
    let run = output(work.path(), "verify");
    let mut config = config(run.clone(), &[("pi", vec![fixture])]);
    config.evidence_policy = PREVIOUS_EVIDENCE_POLICY.into();
    assert_eq!(export(&config), Err("invalidConfig"));
    config.evidence_policy = EVIDENCE_POLICY.into();
    export(&config).unwrap();
    let before = directory_bytes(&run);
    assert_eq!(verify_corpus(&run), Ok(()));
    assert_eq!(directory_bytes(&run), before);
    let path = run.join(MANIFEST);
    let mut manifest = results(&run).1;
    manifest["evidencePolicy"] = json!("unsupported-evidence-policy");
    fs::write(&path, serde_json::to_vec(&manifest).unwrap()).unwrap();
    assert_eq!(verify_corpus(&run), Err("invalidManifest"));
    manifest["evidencePolicy"] = json!(PREVIOUS_EVIDENCE_POLICY);
    fs::write(&path, serde_json::to_vec(&manifest).unwrap()).unwrap();
    assert_eq!(verify_corpus(&run), Ok(()));
    fs::write(&path, &before[Path::new(MANIFEST)]).unwrap();
    fs::OpenOptions::new()
        .append(true)
        .open(run.join(CORPUS))
        .unwrap()
        .write_all(b"\n")
        .unwrap();
    assert_eq!(verify_corpus(&run), Err("corpusDigestMismatch"));
    fs::write(&path, br#"{"schemaVersion":1}"#).unwrap();
    assert_eq!(verify_corpus(&run), Err("invalidCorpusDigest"));
    fs::write(
        &path,
        br#"{"schemaVersion":1,"corpusBlake3":"not-a-digest"}"#,
    )
    .unwrap();
    assert_eq!(verify_corpus(&run), Err("invalidCorpusDigest"));
}
