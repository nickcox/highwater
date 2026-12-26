use super::{
    analyse, analyse_groups,
    build::{fixed_overhead, session_report},
    findings::keep_top,
    repository::repository_of,
    select,
    shared::{
        call_prices, command_family, command_key, has_output_limit, inherited, item_costs,
        report_turns, turn_summaries, ItemCost, Paths,
    },
    skill::install,
    types::{Finding, FindingCost, FixedOverhead, FixedPart, Thresholds, ToolRun},
    ReportArgs,
};
use crate::{
    analysis::{AnalysisConfig, TokenizationPolicy},
    api::Analysis,
    domain::ToolAction,
    pricing::{self, CallToPrice},
    server::{discover_sessions, SessionFile, SourceArgs, TokenizationArg},
};
use serde_json::json;
use std::{collections::BTreeMap, fs, path::PathBuf};

fn user_turns(analysis: &Analysis) -> Vec<usize> {
    super::shared::user_turns(&report_turns(analysis), analysis.model_calls.len())
}

const CONFIG: AnalysisConfig = AnalysisConfig {
    tokenization: TokenizationPolicy::Heuristic,
    perf_diagnostics: false,
};

/// An explicit, empty Pi root turns off discovery in the default Pi folders.
pub(super) fn fixture_sessions() -> Vec<SessionFile> {
    let empty = tempfile::tempdir().expect("temporary folder");
    discover_sessions(SourceArgs {
        pi_root: vec![empty.path().to_path_buf()],
        no_default_sources: true,
        opencode_db: Vec::new(),
        claude_root: vec![PathBuf::from("fixtures/claude-code/projects")],
        vscode_user_dir: Vec::new(),
        codex_home: vec![PathBuf::from("fixtures/codex/home")],
        copilot_home: Vec::new(),
    })
    .expect("fixture discovery")
}

fn args(dir: Option<&str>) -> ReportArgs {
    ReportArgs {
        sessions: Vec::new(),
        scope: super::ScopeArgs {
            all: dir.is_none(),
            dir: dir.map(PathBuf::from),
            since: None,
            harness: None,
        },
        last: 100,
        json: true,
        tokenization: TokenizationArg::Heuristic,
        limit: 10,
        sources: SourceArgs {
            pi_root: Vec::new(),
            no_default_sources: false,
            opencode_db: Vec::new(),
            claude_root: Vec::new(),
            vscode_user_dir: Vec::new(),
            codex_home: Vec::new(),
            copilot_home: Vec::new(),
        },
    }
}

#[test]
fn shell_commands_are_compared_without_a_leading_change_of_directory() {
    let cases = [
        (" cargo test\n", "cargo test"),
        ("cd /a/b && cargo test", "cargo test"),
        ("cd /a/b; git status", "git status"),
        ("ls -la", "ls -la"),
        ("bash -lc ls", "bash -lc ls"),
        ("cd /only/a/directory", "cd /only/a/directory"),
    ];
    for (command, expected) in cases {
        let action = ToolAction::Shell {
            command: command.into(),
        };
        assert_eq!(
            command_key(Some(&action), "{}", &Paths::none()),
            expected,
            "{command}"
        );
    }
}

#[test]
fn reads_are_compared_by_path_and_other_tools_by_their_arguments() {
    let cases = [
        (
            Some(ToolAction::ReadFile {
                path: "/a.rs".into(),
            }),
            r#"{"file_path":"/a.rs","offset":10,"limit":20}"#,
            "/a.rs",
        ),
        (
            Some(ToolAction::ReadFile {
                path: "a.rs".into(),
            }),
            r#"{"path":"a.rs","limit":null}"#,
            "a.rs",
        ),
        (
            None,
            r#"{"limit":null,"path":"a.rs"}"#,
            r#"{"path":"a.rs"}"#,
        ),
        (
            None,
            r#"{"command":"ls","cmd":null}"#,
            r#"{"command":"ls"}"#,
        ),
        (
            None,
            r#"{"pattern":"x","path":null,"glob":"*.rs"}"#,
            r#"{"glob":"*.rs","pattern":"x"}"#,
        ),
        (
            Some(ToolAction::EditFile {
                path: "a.rs".into(),
            }),
            " *** Begin Patch\n",
            "*** Begin Patch",
        ),
    ];
    for (action, arguments, expected) in cases {
        assert_eq!(
            command_key(action.as_ref(), arguments, &Paths::none()),
            expected,
            "{arguments}"
        );
    }
}

#[test]
fn report_uses_the_readers_tool_actions() {
    let empty = tempfile::tempdir().expect("temporary folder");
    let sessions = discover_sessions(SourceArgs {
        pi_root: vec![empty.path().to_path_buf()],
        no_default_sources: true,
        opencode_db: Vec::new(),
        claude_root: Vec::new(),
        vscode_user_dir: Vec::new(),
        codex_home: Vec::new(),
        copilot_home: vec![PathBuf::from("fixtures/copilot/home")],
    })
    .expect("Copilot fixture discovery");
    let reports: Vec<_> = sessions
        .iter()
        .map(|session| {
            let (normalized, analysis) = analyse(session.source_locator(), CONFIG).unwrap();
            session_report(session, &normalized, &analysis, &Thresholds::default(), 10)
        })
        .collect();
    let run = |name| {
        reports
            .iter()
            .flat_map(|report| &report.runs)
            .find(|run| run.tool == name)
            .unwrap()
    };
    assert_eq!(run("bash").family.as_deref(), Some("ls"));
    assert_eq!(run("view").command, "missing.rs");
    assert_eq!(run("view").family, None);
}

#[test]
fn paths_in_a_sessions_working_tree_are_written_relative_to_its_top_folder() {
    let root = tempfile::tempdir().expect("temporary folder");
    let worktree = root.path().join("worktree");
    fs::create_dir_all(worktree.join("web")).expect("worktree");
    fs::write(worktree.join(".git"), "gitdir: elsewhere\n").expect(".git file");
    let top = worktree.display().to_string();
    let in_web = Paths::for_directory(Some(&format!("{top}/web")));
    let cases = [
        (
            ToolAction::ReadFile {
                path: format!("{top}/src/a.rs"),
            },
            "src/a.rs",
        ),
        (
            ToolAction::ReadFile {
                path: "src/App.svelte".into(),
            },
            "web/src/App.svelte",
        ),
        (
            ToolAction::ReadFile {
                path: "/etc/hosts".into(),
            },
            "/etc/hosts",
        ),
        (
            ToolAction::Shell {
                command: format!("cd {top} && sed -n 1,5p {top}/src/a.rs"),
            },
            "sed -n 1,5p src/a.rs",
        ),
        (
            ToolAction::Shell {
                command: format!("git -C {top} status; ls {top}-old"),
            },
            "git -C . status; ls TOP-old",
        ),
    ];
    for (action, expected) in cases {
        assert_eq!(
            command_key(Some(&action), "{}", &in_web),
            expected.replace("TOP", &top),
            "{action:?}"
        );
    }
    let gone = Paths::for_directory(Some("/no/such/checkout"));
    let action = ToolAction::ReadFile {
        path: "/no/such/checkout/a.rs".into(),
    };
    assert_eq!(
        command_key(Some(&action), "{}", &gone),
        "a.rs",
        "a folder that no longer exists is its own top folder"
    );
}

#[test]
fn worktrees_of_a_repository_share_its_git_folder() {
    let root = tempfile::tempdir().expect("temporary folder");
    let main = root.path().join("main");
    let git = main.join(".git");
    let worktree_git = git.join("worktrees/feature");
    fs::create_dir_all(&worktree_git).expect("git folders");
    fs::write(worktree_git.join("commondir"), "../..\n").expect("commondir");
    let worktree = root.path().join("feature");
    fs::create_dir_all(worktree.join("src")).expect("worktree");
    fs::write(
        worktree.join(".git"),
        format!("gitdir: {}\n", worktree_git.display()),
    )
    .expect(".git file");
    let elsewhere = root.path().join("elsewhere");
    fs::create_dir_all(&elsewhere).expect("other folder");

    let expected = fs::canonicalize(&git).ok();
    assert!(expected.is_some());
    assert_eq!(
        repository_of(&main.join("nested/folder")),
        expected,
        "a missing folder's ancestors are used"
    );
    assert_eq!(repository_of(&worktree.join("src")), expected);
    // The temporary directory may itself be inside a checkout.
    let enclosing_repository = root.path().parent().and_then(repository_of);
    assert_ne!(enclosing_repository, expected);
    assert_eq!(repository_of(&elsewhere), enclosing_repository);
}

#[test]
fn a_directory_scope_keeps_its_sessions_and_their_children() {
    let sessions = fixture_sessions();
    let (_, all) = select(&sessions, &args(None).scope, 100).expect("all sessions");
    assert_eq!(
        all.concat().len(),
        sessions.len(),
        "every session, each child once"
    );
    let (scope, groups) =
        select(&sessions, &args(Some("/synthetic/project")).scope, 100).expect("one directory");
    let selected = groups.concat();
    assert_eq!(scope.kind, "directory");
    assert!(!selected.is_empty());
    for (position, session) in selected.iter().enumerate() {
        match &session.parent_reference {
            Some(parent) => assert!(
                selected[..position]
                    .iter()
                    .any(|earlier| &earlier.id == parent),
                "a child session follows its parent"
            ),
            None => assert!(session
                .working_directory
                .as_deref()
                .is_some_and(|dir| dir.starts_with("/synthetic/project"))),
        }
    }
    let (_, none) =
        select(&sessions, &args(Some("/no/such/project")).scope, 100).expect("no sessions");
    assert!(none.is_empty());
}

#[test]
fn item_costs_add_up_to_each_sessions_reported_input_cost() {
    let table = pricing::embedded();
    let mut priced = 0;
    for session in fixture_sessions() {
        let (normalized, analysis) =
            analyse(session.source_locator(), CONFIG).expect("fixture analysis");
        let report = session_report(&session, &normalized, &analysis, &Thresholds::default(), 10);
        let items: f64 = report
            .context_by_kind
            .iter()
            .filter_map(|kind| kind.estimated_cost)
            .sum();
        let input: f64 = analysis
            .model_calls
            .iter()
            .zip(&normalized.model_calls)
            .filter_map(|(call, source)| {
                pricing::input_price(
                    table,
                    CallToPrice {
                        harness: analysis.session.source,
                        provider: call.provider.as_deref(),
                        model: call.model.as_deref(),
                        at_ms: call.timing.recorded_at_ms.or(call.timing.started_at_ms),
                        usage: &source.reported_usage,
                    },
                )?
                .prompt_cost
            })
            .sum();
        // Kinds under 1% of the tokens are left out of the list, so the totals can
        // differ by a little.
        if input > 0.0 && items > 0.0 {
            priced += 1;
            assert!(
                (items - input).abs() <= input * 0.05,
                "{}: items {items} against input {input}",
                session.id
            );
        }
        let shares: f64 = report.context_by_kind.iter().map(|kind| kind.share).sum();
        assert!(shares <= 1.0 + 1e-9);
    }
    assert!(priced > 0, "some fixtures are priced");
}

#[test]
fn tool_results_are_joined_to_their_sessions_items() {
    let mut runs = 0;
    for session in &fixture_sessions() {
        let (normalized, analysis) =
            analyse(session.source_locator(), CONFIG).expect("fixture analysis");
        let report = session_report(session, &normalized, &analysis, &Thresholds::default(), 10);
        runs += report.runs.len();
        for run in &report.runs {
            assert_eq!(run.reference, session.id);
            assert!(analysis
                .context_items
                .iter()
                .any(|item| item.id == run.item_id));
        }
    }
    assert!(runs > 0);
}

fn finding(usd: f64) -> Finding {
    Finding {
        pattern: "largeLongLivedResult",
        basis: "estimated",
        estimated_cost: FindingCost {
            usd: Some(usd),
            token_turns: 0,
        },
        summary: String::new(),
        items: Vec::new(),
        facts: BTreeMap::new(),
    }
}

#[test]
fn the_most_expensive_findings_are_kept_over_all_sessions() {
    let sessions = fixture_sessions();
    let mut reports: Vec<_> = sessions
        .iter()
        .take(2)
        .map(|session| {
            let (normalized, analysis) =
                analyse(session.source_locator(), CONFIG).expect("fixture analysis");
            session_report(session, &normalized, &analysis, &Thresholds::default(), 10)
        })
        .collect();
    reports[0].findings = vec![finding(1.0), finding(5.0)];
    reports[1].findings = vec![finding(3.0), finding(0.5)];
    keep_top(&mut reports, 2);
    let kept: Vec<Vec<f64>> = reports
        .iter()
        .map(|report| {
            report
                .findings
                .iter()
                .filter_map(|finding| finding.estimated_cost.usd)
                .collect()
        })
        .collect();
    assert_eq!(kept, vec![vec![5.0], vec![3.0]]);
}

#[test]
fn installing_the_skill_keeps_a_copy_that_was_changed() {
    let folder = tempfile::tempdir().expect("temporary folder");
    let path = install(folder.path(), false).expect("first install");
    assert_eq!(path, folder.path().join("token-efficiency/SKILL.md"));
    install(folder.path(), false).expect("the same version installs again");
    fs::write(&path, "edited").expect("edit");
    assert!(install(folder.path(), false).is_err());
    install(folder.path(), true).expect("forced install");
    assert_ne!(fs::read_to_string(&path).expect("skill"), "edited");
}

#[test]
fn shell_commands_are_grouped_by_program_and_subcommand() {
    let cases = [
        ("rg -n pattern src", "rg"),
        ("git -C /a/b status --short", "git status"),
        ("npm --prefix web run test -- --run", "npm run test"),
        ("cargo test --all-targets", "cargo test"),
        ("RUST_LOG=debug cargo run --release", "cargo run"),
        ("sudo /usr/bin/time ls -la", "time"),
        ("/usr/local/bin/rg -l x | head", "rg"),
        ("python3 - <<'EOF'", "python3"),
        ("(cd web && npm test)", "cd"),
        ("gh run view 123 --log-failed", "gh run view"),
        ("", ""),
    ];
    for (command, expected) in cases {
        assert_eq!(command_family(command), expected, "{command}");
    }
}

#[test]
fn shell_commands_that_limit_their_output_are_recognised() {
    let cases = [
        ("cat src/main.rs", false),
        ("cat src/main.rs | head -50", true),
        ("cat a || tail b", false),
        ("git diff", false),
        ("git diff --stat", true),
        ("git diff --stat=200", true),
        ("git show HEAD --name-only", true),
        ("git log", false),
        ("git log --oneline", false),
        ("git log -n 5", true),
        ("git log -20 --oneline", true),
        ("git log --max-count=3", true),
        ("rg pattern src", false),
        ("rg -l pattern", true),
        ("rg -nl pattern", true),
        ("rg -tmd pattern", false),
        ("rg --count pattern", true),
        ("grep -rn pattern . | wc -l", true),
        ("find . -name '*.rs'", false),
        ("find . -name '*.rs' | /usr/bin/head", true),
    ];
    for (command, limited) in cases {
        let family = command_family(command);
        assert_eq!(has_output_limit(&family, command), limited, "{command}");
    }
}

#[test]
fn large_results_are_reported_when_the_command_or_search_did_not_limit_them() {
    let shell = |command: &str, tokens: u64| ToolRun {
        tool: "bash".into(),
        family: Some(command_family(command)),
        tokens: Some(tokens),
        ..run("s", command, command, 1)
    };
    let search = |tool: &str, arguments: &str| ToolRun {
        tool: tool.into(),
        tokens: Some(8_000),
        ..run("s", arguments, arguments, 1)
    };
    let runs = vec![
        shell("git diff", 6_000),
        shell("git diff src", 7_000),
        shell("git diff | head -100", 6_000),
        shell("git diff HEAD~1", 4_999),
        shell("cargo test", 9_000),
        shell("ls src; cat src/main.rs", 9_000),
        search("Grep", r#"{"pattern":"x","output_mode":"content"}"#),
        search("Grep", r#"{"pattern":"y"}"#),
        search(
            "Grep",
            r#"{"pattern":"z","output_mode":"content","head_limit":50}"#,
        ),
        search("glob", r#"{"pattern":"**/*"}"#),
        search("Read", r#"{"file_path":"big.rs"}"#),
    ];
    let findings = super::findings::unlimited_outputs_for_test(&runs, &Thresholds::default());
    let mut found: Vec<(String, u64)> = findings
        .iter()
        .map(|finding| {
            (
                finding.facts["family"]
                    .as_str()
                    .unwrap_or_default()
                    .to_owned(),
                finding.facts["runs"].as_u64().unwrap_or_default(),
            )
        })
        .collect();
    found.sort();
    assert_eq!(
        found,
        [
            ("Grep".to_owned(), 1),
            ("git diff".to_owned(), 2),
            ("glob".to_owned(), 1)
        ]
    );
    let diff = findings
        .iter()
        .find(|finding| finding.facts["family"] == "git diff")
        .expect("the git diff finding");
    assert_eq!(diff.facts["resultTokens"], 13_000);
    assert_eq!(diff.facts["largestResultTokens"], 7_000);
    assert_eq!(diff.facts["commands"], json!(["git diff src", "git diff"]));
}

#[test]
fn messages_inside_a_recorded_turn_do_not_split_it() {
    let session = fixture_sessions()
        .into_iter()
        .find(|session| {
            analyse(session.source_locator(), CONFIG).is_ok_and(|(_, a)| a.model_calls.len() >= 3)
        })
        .unwrap();
    let (_, mut analysis) = analyse(session.source_locator(), CONFIG).unwrap();
    analysis.turns = vec![crate::domain::RecordedTurn {
        prompt_is_typed: false,
        prompt_item_id: None,
        starter: None,
        first_call: 1,
        last_call: analysis.model_calls.len(),
        prompt: Some("request".into()),
        duration_ms: Some(123),
        duration_estimated: false,
        status: None,
        combined_calls: false,
    }
    .into()];
    let turns = report_turns(&analysis);
    assert_eq!(turns.len(), 1);
    assert_eq!(turns[0].recorded.unwrap().duration_ms, Some(123));
    assert_eq!(turns[0].prompt, Some("request"));
}

#[test]
fn legacy_opencode_report_keeps_automatic_compaction_with_its_request() {
    let directory = tempfile::tempdir().expect("fixture directory");
    let database = directory.path().join("opencode.db");
    let writer = rusqlite::Connection::open(&database).expect("fixture database");
    for sql in [
        include_str!("../../fixtures/opencode/legacy-schema.sql"),
        include_str!("../../fixtures/opencode/simple.sql"),
        include_str!("../../fixtures/opencode/compaction.sql"),
        include_str!("../../fixtures/opencode/automatic-compaction.sql"),
    ] {
        writer.execute_batch(sql).expect("legacy fixture");
    }
    let locator = crate::source::SessionLocator::OpenCode {
        database,
        native_id: "ses_synthetic".into(),
    };
    let (_, mut analysis) = analyse(&locator, CONFIG).expect("legacy analysis");
    let turns = report_turns(&analysis);
    assert_eq!(turns.len(), 1);
    assert_eq!((turns[0].first_call, turns[0].last_call), (1, 4));
    assert_eq!(turns[0].starter, "user");
    assert_eq!(user_turns(&analysis), [1, 1, 1, 1]);
    analysis.turns.clear();
    assert!(report_turns(&analysis).len() > 1);

    writer.execute_batch(r#"
        INSERT INTO message VALUES ('msg_new', 'ses_synthetic', 37, 37, '{"role":"user","time":{"created":37}}');
        INSERT INTO part VALUES ('prt_new', 'msg_new', 'ses_synthetic', 37, 37, '{"type":"text","text":"Next request"}');
    "#).expect("insert a prompt before compaction");
    let (_, analysis) = analyse(&locator, CONFIG).expect("legacy analysis");
    let turns = report_turns(&analysis);
    assert_eq!(turns.len(), 2);
    assert_eq!((turns[1].first_call, turns[1].last_call), (3, 4));
    assert_eq!(turns[1].starter, "user");
    assert_eq!(turns[1].prompt, Some("Next request"));
    let prompt_id = analysis.turns[1].prompt_item_id.as_deref().unwrap();
    let prompt_item = analysis
        .context_items
        .iter()
        .find(|item| item.id == prompt_id)
        .unwrap();
    assert_eq!(prompt_item.presence[0].start_call, turns[1].first_call);
    assert_eq!(user_turns(&analysis), [1, 1, 2, 2]);
}

fn assert_opencode_bb_turn(analysis: &Analysis, user_calls: usize, elapsed_ms: f64) {
    let turns = report_turns(analysis);
    let stats = serde_json::to_value(&analysis.user_turn_stats).unwrap();
    assert_eq!(stats["calls"]["average"], user_calls as f64, "{stats}");
    assert_eq!(stats["calls"]["count"], 1);
    let cost: f64 = analysis.model_calls[..user_calls]
        .iter()
        .map(|call| call.cost_assessment.amount.unwrap())
        .sum();
    assert_eq!(stats["costUsd"]["average"], cost, "{stats}");
    assert_eq!(stats["elapsedMs"]["average"], elapsed_ms, "{stats}");
    assert_eq!(turns.len(), 2);
    assert_eq!(
        (turns[0].first_call, turns[0].last_call, turns[0].starter),
        (1, user_calls, "user")
    );
    assert_eq!(
        (turns[1].first_call, turns[1].last_call, turns[1].starter),
        (user_calls + 1, 4, "bbSystem")
    );
    assert_eq!(analysis.turns[1].starter.as_deref(), Some("bbSystem"));
    assert_eq!(user_turns(analysis), [1, 1, 1, 1]);
}

#[test]
fn modern_opencode_bb_prompt_compacted_before_the_reply() {
    let directory = tempfile::tempdir().unwrap();
    let database = directory.path().join("opencode.db");
    let writer = rusqlite::Connection::open(&database).unwrap();
    for sql in [
        include_str!("../../fixtures/opencode/modern-schema.sql"),
        include_str!("../../fixtures/opencode/modern.sql"),
        r#"INSERT INTO session_message VALUES
        ('bb','ses_modern','user',8,100,100,'{"text":"[bb system]","time":{"created":100}}'),
        ('compact','ses_modern','compaction',9,101,102,'{"status":"completed","reason":"auto","summary":"Summary","recent":"Notice","time":{"created":101}}'),
        ('reply','ses_modern','assistant',10,103,105,'{"model":{"providerID":"openai","id":"gpt-4.1"},"finish":"stop","time":{"created":103,"completed":105},"content":[]}');"#,
    ] {
        writer.execute_batch(sql).unwrap();
    }
    let locator = crate::source::SessionLocator::OpenCode {
        database,
        native_id: "ses_modern".into(),
    };
    let (_, analysis) = analyse(&locator, CONFIG).unwrap();
    assert_opencode_bb_turn(&analysis, 3, 5.0);
    assert!(analysis.turns[1].prompt_item_id.is_none());
}

#[test]
fn modern_opencode_report_counts_prompt_compacted_before_the_first_reply() {
    let directory = tempfile::tempdir().unwrap();
    let database = directory.path().join("opencode.db");
    let writer = rusqlite::Connection::open(&database).unwrap();
    for sql in [
        include_str!("../../fixtures/opencode/modern-schema.sql"),
        include_str!("../../fixtures/opencode/modern.sql"),
        include_str!("../../fixtures/opencode/modern-pre-compaction.sql"),
    ] {
        writer.execute_batch(sql).unwrap();
    }
    let locator = crate::source::SessionLocator::OpenCode {
        database,
        native_id: "ses_modern".into(),
    };
    let (_, mut analysis) = analyse(&locator, CONFIG).unwrap();
    let recorded = &analysis.turns[1];
    assert_eq!((recorded.first_call, recorded.last_call), (3, 4));
    assert!(recorded.combined_calls);
    assert!(recorded.prompt_item_id.is_none());
    assert_eq!(recorded.prompt.as_deref(), Some("Next request"));
    assert!(analysis.context_items.iter().all(|item| {
        item.metadata.get("sourceMessageId").map(String::as_str) != Some("msg_new")
    }));

    let turns = report_turns(&analysis);
    assert_eq!(turns.len(), 2);
    assert_eq!((turns[1].first_call, turns[1].last_call), (3, 4));
    assert_eq!(turns[1].starter, "user");
    assert_eq!(turns[1].prompt, Some("Next request"));
    assert_eq!(user_turns(&analysis), [1, 1, 2, 2]);

    analysis.turns[1].turn.prompt = None;
    let turns = report_turns(&analysis);
    assert_eq!(turns[1].starter, "user");
    assert_eq!(turns[1].prompt, None);
}

#[test]
fn legacy_opencode_report_counts_linked_queued_prompt_at_its_own_turn() {
    let directory = tempfile::tempdir().unwrap();
    let database = directory.path().join("opencode.db");
    let writer = rusqlite::Connection::open(&database).unwrap();
    for sql in [
        include_str!("../../fixtures/opencode/legacy-schema.sql"),
        include_str!("../../fixtures/opencode/simple.sql"),
        include_str!("../../fixtures/opencode/turns.sql"),
    ] {
        writer.execute_batch(sql).unwrap();
    }
    let locator = crate::source::SessionLocator::OpenCode {
        database,
        native_id: "ses_synthetic".into(),
    };
    let (_, mut analysis) = analyse(&locator, CONFIG).unwrap();
    let turns = report_turns(&analysis);
    assert_eq!(turns.len(), 2);
    assert_eq!((turns[1].first_call, turns[1].last_call), (3, 4));
    assert_eq!(turns[1].starter, "user");
    assert_eq!(turns[1].prompt, Some("Synthetic follow-up"));
    assert_eq!(user_turns(&analysis), [1, 1, 2, 2]);

    let prompt_id = analysis.turns[1].prompt_item_id.as_deref().unwrap();
    let prompt_item = analysis
        .context_items
        .iter_mut()
        .find(|item| item.id == prompt_id)
        .unwrap();
    assert_eq!(prompt_item.presence[0].start_call, 2);
    prompt_item
        .metadata
        .insert("sentBy".into(), "harness".into());
    assert_eq!(user_turns(&analysis), [1, 1, 1, 1]);

    writer
        .execute(
            "UPDATE part SET data=json_set(data,'$.text','[bb system]') WHERE id='prt_queued'",
            [],
        )
        .unwrap();
    let (_, analysis) = analyse(&locator, CONFIG).unwrap();
    assert_opencode_bb_turn(&analysis, 2, 25.0);
}

#[test]
fn modern_opencode_report_keeps_injected_context_in_the_request() {
    let directory = tempfile::tempdir().unwrap();
    let database = directory.path().join("opencode.db");
    let writer = rusqlite::Connection::open(&database).unwrap();
    writer
        .execute_batch(include_str!("../../fixtures/opencode/modern-schema.sql"))
        .unwrap();
    writer
        .execute_batch(include_str!("../../fixtures/opencode/modern.sql"))
        .unwrap();
    writer.execute_batch(r#"
        UPDATE session_message SET seq=seq+10 WHERE seq>=3;
        INSERT INTO session_message VALUES
            ('msg_shell', 'ses_modern', 'shell', 3, 25, 25, '{"command":"pwd"}'),
            ('msg_new', 'ses_modern', 'user', 18, 100, 100, '{"text":"Next request","time":{"created":100}}'),
            ('msg_reply', 'ses_modern', 'assistant', 19, 103, 105, '{"model":{"providerID":"openai","id":"gpt-4.1"},"finish":"stop","time":{"created":103,"completed":105},"content":[]}');
    "#).unwrap();
    let locator = crate::source::SessionLocator::OpenCode {
        database,
        native_id: "ses_modern".into(),
    };
    let (_, mut analysis) = analyse(&locator, CONFIG).unwrap();
    let turns = report_turns(&analysis);
    assert_eq!(
        turns
            .iter()
            .map(|turn| (turn.first_call, turn.last_call))
            .collect::<Vec<_>>(),
        [(1, 3), (4, 4)]
    );
    assert!(turns
        .iter()
        .all(|turn| turn.starter == "user" && turn.recorded.is_some()));
    assert_eq!(user_turns(&analysis), [1, 1, 1, 2]);
    analysis.turns.clear();
    assert_eq!(user_turns(&analysis), [1, 2, 2, 3]);
}

#[test]
fn copilot_counts_linked_queued_prompts_at_their_own_turn() {
    let empty = tempfile::tempdir().unwrap();
    let session = discover_sessions(SourceArgs {
        pi_root: vec![empty.path().to_path_buf()],
        no_default_sources: true,
        copilot_home: vec![PathBuf::from("fixtures/copilot/home")],
        ..args(None).sources
    })
    .unwrap()
    .into_iter()
    .find(|session| {
        analyse(session.source_locator(), CONFIG).is_ok_and(|(_, a)| a.turns.len() == 2)
    })
    .unwrap();
    let (_, mut analysis) = analyse(session.source_locator(), CONFIG).unwrap();
    let queued_id = analysis.turns[1].prompt_item_id.as_ref().unwrap();
    let queued = analysis
        .context_items
        .iter_mut()
        .find(|item| &item.id == queued_id)
        .unwrap();
    queued.presence[0].start_call = 2;
    let mut steering = queued.clone();
    steering.id = "steering".into();
    steering.presence[0].start_call = 4;
    steering
        .metadata
        .insert("delivery".into(), "steering".into());
    analysis.context_items.push(steering);
    let turns = report_turns(&analysis);
    assert_eq!(turns.len(), 2);
    assert_eq!(turns[1].first_call, 5);
    assert_eq!(turns[1].starter, "user");
    assert_eq!(turns[1].prompt, analysis.turns[1].prompt.as_deref());
    assert_eq!(user_turns(&analysis), [1, 1, 1, 1, 2]);
}

#[test]
fn turns_cover_every_call_and_harness_messages_do_not_count_as_user_turns() {
    for session in fixture_sessions() {
        let (_, mut analysis) = analyse(session.source_locator(), CONFIG).unwrap();
        let turns = report_turns(&analysis);
        let calls: Vec<_> = turns
            .iter()
            .flat_map(|turn| turn.first_call..=turn.last_call)
            .collect();
        assert_eq!(calls, (1..=analysis.model_calls.len()).collect::<Vec<_>>());
        for item in &mut analysis.context_items {
            if item.kind == "userMessage" {
                item.metadata.insert("sentBy".into(), "harness".into());
                item.metadata
                    .insert("turnStarter".into(), "taskNotification".into());
            }
        }
        assert!(user_turns(&analysis).iter().all(|count| *count == 0));
        analysis.turns.clear();
        for item in &mut analysis.context_items {
            if item.kind == "userMessage" && !inherited(item) {
                if let Some(range) = item.presence.first_mut() {
                    range.start_call = 1;
                }
            }
        }
        // Calls from unfinished requests must be covered even without a recorded turn.
        let turns = report_turns(&analysis);
        assert_eq!(turns.len(), usize::from(!analysis.model_calls.is_empty()));
    }
}

#[test]
fn carried_context_is_conversation_from_three_or_more_user_turns_earlier() {
    for session in fixture_sessions() {
        let (normalized, analysis) =
            analyse(session.source_locator(), CONFIG).expect("fixture analysis");
        let turns = user_turns(&analysis);
        assert_eq!(turns.len(), analysis.model_calls.len());
        assert!(turns.windows(2).all(|pair| pair[0] <= pair[1]));
        let costs = item_costs(&analysis, &call_prices(&analysis, &normalized), &turns);
        for (item, cost) in analysis.context_items.iter().zip(&costs) {
            assert!(cost.carried.token_turns <= cost.cost.token_turns);
            if cost.carried.token_turns > 0 {
                assert!(
                    ["userMessage", "assistantMessage", "toolResult", "thinking"]
                        .contains(&item.kind.as_str()),
                    "{} is not part of the conversation",
                    item.kind
                );
            }
        }
        if turns.last().copied().unwrap_or(0) < 4 {
            assert!(costs.iter().all(|cost| cost.carried.token_turns == 0));
        }
    }
}

fn run(session: &str, item: &str, command: &str, first_call: usize) -> ToolRun {
    ToolRun {
        tool: "Read".into(),
        family: None,
        first_call,
        command: command.into(),
        failed: false,
        result_hash: None,
        cost: FindingCost {
            usd: Some(0.1),
            token_turns: 100,
        },
        reference: session.into(),
        item_id: item.into(),
        tokens: Some(50),
    }
}

#[test]
fn a_read_whose_result_a_compaction_removed_is_counted_when_it_runs_again() {
    let session = fixture_sessions()
        .into_iter()
        .find(|session| {
            analyse(session.source_locator(), CONFIG)
                .is_ok_and(|(_, analysis)| !analysis.compactions.is_empty())
        })
        .expect("a fixture with a compaction");
    let (normalized, analysis) =
        analyse(session.source_locator(), CONFIG).expect("fixture analysis");
    let compaction = &analysis.compactions[0];
    let removed = compaction
        .source_item_ids
        .iter()
        .find(|id| !compaction.retained_item_ids.contains(id))
        .expect("an item the compaction removed");
    let after = compaction.before_model_call;
    let mut report = session_report(&session, &normalized, &analysis, &Thresholds::default(), 10);
    report.runs = vec![
        run(&session.id, removed, "a.rs", 1),
        run(&session.id, "later-1", "a.rs", after),
        run(&session.id, "later-2", "a.rs", after),
        run(&session.id, "removed-never", "b.rs", after),
    ];
    let thresholds = Thresholds {
        reruns_after_compaction: 1,
        ..Thresholds::default()
    };
    let finding = super::findings::reruns_for_test(&analysis, &report.runs, &thresholds)
        .expect("a re-run after the compaction");
    assert_eq!(
        finding.facts["reruns"], 1,
        "only the first re-run of a.rs counts"
    );
    assert_eq!(finding.items[0].item_id, "later-1");
}

#[test]
fn a_large_result_is_counted_when_an_identical_one_is_still_in_context() {
    let (session, analysis, earlier) = fixture_sessions()
        .into_iter()
        .find_map(|session| {
            let (_, analysis) = analyse(session.source_locator(), CONFIG).ok()?;
            let item = analysis
                .context_items
                .iter()
                .find(|item| {
                    item.kind == "toolResult"
                        && item.presence.len() == 1
                        && item.presence[0].end_call > item.presence[0].start_call
                })?
                .clone();
            Some((session, analysis, item))
        })
        .expect("a fixture tool result in context for several calls");
    let (start, end) = (earlier.presence[0].start_call, earlier.presence[0].end_call);
    let result = |item: &str, text: &str, call: usize, tokens: u64| ToolRun {
        result_hash: Some(blake3::hash(text.as_bytes())),
        tokens: Some(tokens),
        ..run(&session.id, item, "a.rs", call)
    };
    let runs = vec![
        result(&earlier.id, "same", start, 1_500),
        result("while-present", "same", end, 1_500),
        result("too-small", "same", end, 999),
        result("different", "other", end, 1_500),
        result("never-in-context", "gone", start, 1_500),
        result("after-it-left", "gone", end, 1_500),
    ];
    let findings =
        super::findings::repeated_results_for_test(&analysis, &runs, &Thresholds::default());
    assert_eq!(findings.len(), 1);
    let finding = &findings[0];
    assert_eq!(finding.pattern, "repeatedResultInContext");
    assert_eq!(finding.facts["repeats"], 1);
    assert_eq!(finding.facts["resultTokens"], 1_500);
    assert_eq!(finding.facts["firstCall"], start);
    assert_eq!(finding.facts["callsBetween"], end - start);
    assert_eq!(finding.items[0].item_id, "while-present");
}

#[test]
fn cache_misses_are_classed_by_the_pause_before_them() {
    let (mut analysis, first) = fixture_sessions()
        .into_iter()
        .find_map(|session| {
            let (_, analysis) = analyse(session.source_locator(), CONFIG).ok()?;
            let first = analysis.model_calls.windows(3).position(|calls| {
                super::findings::comparable_for_test(&calls[0], &calls[1])
                    && super::findings::comparable_for_test(&calls[1], &calls[2])
            })?;
            Some((analysis, first))
        })
        .expect("a fixture with three comparable calls");
    for call in &mut analysis.model_calls {
        call.usage.cache_write_1h = None;
    }
    for (offset, call) in analysis.model_calls[first..first + 3]
        .iter_mut()
        .enumerate()
    {
        call.economics.prompt_tokens = Some(100_000);
        call.usage.cache_read = Some(100_000);
        call.timing.started_at_ms = None;
        call.timing.recorded_at_ms = Some(1_000_000 * offset as i64);
    }
    let thresholds = Thresholds::default();
    let prices = vec![None; analysis.model_calls.len()];
    let misses = |analysis: &crate::api::Analysis| {
        super::findings::cache_misses_for_test(analysis, &prices, &thresholds)
            .map_or(0, |finding| finding.facts["misses"].as_u64().unwrap_or(0))
    };
    let others = misses(&analysis);

    analysis.model_calls[first + 1].usage.cache_read = Some(0);
    analysis.model_calls[first + 2].usage.cache_read = Some(60_000);
    let finding = super::findings::cache_misses_for_test(&analysis, &prices, &thresholds)
        .expect("a cache miss");
    assert_eq!(finding.pattern, "cacheMiss");
    assert_eq!(finding.facts["misses"], others + 1);
    let call = analysis.model_calls[first + 1].index;
    let listed = |finding: &Finding| {
        finding.facts["calls"]
            .as_array()
            .and_then(|calls| calls.iter().find(|listed| listed["call"] == call))
            .cloned()
            .expect("the miss is listed")
    };
    assert_eq!(listed(&finding)["cause"], "afterPause");
    assert_eq!(listed(&finding)["shortfallTokens"], 100_000);

    // Whole-call costs use the same names and four-decimal precision as cache rewrites.
    {
        let mut analysis = analysis.clone();
        analysis.model_calls.truncate(first + 3);
        analysis.model_calls[first + 1].cost_assessment.amount = Some(2.123456);
        let price = crate::pricing::InputPrice {
            input: 0.000003,
            cache_read: 0.0000003,
            cache_write: 0.00000375,
            cache_write_1h: 0.000006,
            prompt_cost: None,
            output_cost: None,
        };
        let priced = |analysis: &crate::api::Analysis, price| {
            let prices = vec![Some(price); analysis.model_calls.len()];
            super::findings::cache_misses_for_test(analysis, &prices, &thresholds).unwrap()
        };
        // Isolate this miss from other fixture calls.
        for call in &mut analysis.model_calls[..first] {
            call.retried = true;
        }
        let short = priced(&analysis, price);
        assert!((short.estimated_cost.usd.unwrap() - 0.345).abs() < 1e-9);
        assert_eq!(listed(&short)["usd"], 2.1235);
        assert_eq!(short.facts["usd"], 2.1235);
        analysis.model_calls[first + 1].usage.cache_write_1h = Some(1);
        let long = priced(&analysis, price);
        assert!((long.estimated_cost.usd.unwrap() - 0.57).abs() < 1e-9);
        // A session with one-hour writes does not change another call's write rate.
        analysis.model_calls[first + 1].usage.cache_write_1h = Some(0);
        analysis.model_calls[first].usage.cache_write_1h = Some(1);
        assert_eq!(
            priced(&analysis, price).estimated_cost.usd,
            short.estimated_cost.usd
        );
        let fallback = crate::pricing::InputPrice {
            cache_write: price.input,
            cache_write_1h: price.input,
            ..price
        };
        analysis.model_calls[first + 1].usage.cache_write_1h = Some(1);
        assert!((priced(&analysis, fallback).estimated_cost.usd.unwrap() - 0.27).abs() < 1e-9);
        analysis.model_calls[first].usage.cache_write_1h = None;
        analysis.model_calls[first + 1].usage.cache_write_1h = None;
    }

    analysis.model_calls[first + 1].timing.recorded_at_ms = Some(60_000);
    let finding = super::findings::cache_misses_for_test(&analysis, &prices, &thresholds)
        .expect("a cache miss");
    assert_eq!(listed(&finding)["cause"], "unexplained");
    assert_eq!(listed(&finding)["pauseSeconds"], 60);

    // A compaction's own call is not compared, whether its stop reason marks it or its
    // compaction names it.
    analysis.model_calls[first + 1].stop_reason = Some("compaction-call".into());
    assert_eq!(misses(&analysis), others);
    analysis.model_calls[first + 1].stop_reason = None;
    analysis.compactions.push(crate::api::Compaction {
        id: "named".into(),
        before_model_call: call + 1,
        source_item_ids: Vec::new(),
        retained_item_ids: Vec::new(),
        summary_item_id: "named-summary".into(),
        tokens_before: None,
        details: (&crate::domain::CompactionDetails {
            summary_call: Some(call),
            ..crate::domain::CompactionDetails::default()
        })
            .into(),
    });
    assert_eq!(misses(&analysis), others);
    analysis.compactions.pop();

    analysis.model_calls[first + 1].compaction_before = Some("compaction".into());
    assert_eq!(misses(&analysis), others);
}

#[test]
fn standalone_usage_input_is_not_fixed_overhead() {
    let input = br#"{"type":"usage","id":"w","kind":"cache_warm","model":"one","usage":{"input":50000}}
{"type":"usage","id":"x","parentId":"w","kind":"extension_check","model":"two","usage":{"input":50000}}"#;
    let session = crate::pi::parse(&mut &input[..]).unwrap();
    let analysis = crate::analysis::analyze(session, CONFIG).unwrap();
    assert_eq!(analysis.context_items.len(), 2);
    let costs = vec![ItemCost::default(); analysis.context_items.len()];
    assert!(fixed_overhead(&analysis, &costs, &[]).parts.is_empty());
}

#[test]
fn fixed_overhead_is_what_a_session_sends_before_any_work() {
    let (mut analysis, compaction, other) = fixture_sessions()
        .into_iter()
        .find_map(|session| {
            let (_, analysis) = analyse(session.source_locator(), CONFIG).ok()?;
            let compaction = analysis.compactions.first()?.before_model_call;
            let calls = &analysis.model_calls;
            let other = calls.windows(2).find_map(|pair| {
                let call = pair[1].index;
                (call != compaction
                    && call != calls[0].index
                    && pair[0].model == pair[1].model
                    && analysis
                        .compactions
                        .iter()
                        .all(|compaction| compaction.before_model_call != call))
                .then_some(call)
            })?;
            Some((analysis, compaction, other))
        })
        .expect("a fixture with a compaction and another later call");
    let first = analysis.model_calls[0].index;
    let base = analysis.context_items[0].clone();
    let item = |id: &str, kind: &str, label: &str, at: usize| crate::api::ContextItem {
        id: id.into(),
        kind: kind.into(),
        label: label.into(),
        first_model_call: at,
        presence: vec![crate::api::Range {
            start_call: at,
            end_call: at,
        }],
        metadata: BTreeMap::new(),
        ..base.clone()
    };
    let mut inherited = item("inherited-system", "system", "Copied", first);
    inherited.metadata.insert("inherited".into(), "true".into());
    analysis.context_items = vec![
        item("system", "system", "System prompt", first),
        item("tool", "toolDefinition", "x_tool definition", first),
        item(
            "unrecorded-first",
            "unrecordedContext",
            "Unrecorded request context · 9 tokens",
            first,
        ),
        item(
            "unrecorded-compaction",
            "unrecordedContext",
            "Unrecorded request context · 9 tokens",
            compaction,
        ),
        item(
            "unrecorded-other",
            "unrecordedContext",
            "Unrecorded request context · 9 tokens",
            other,
        ),
        item("removed", "customMessage", "Skill listing", first),
        item("sent-again", "customMessage", "Skill listing", compaction),
        item(
            "new-after-compaction",
            "customMessage",
            "File · a.rs",
            compaction,
        ),
        item("later-message", "customMessage", "Instructions", other),
        item("user", "userMessage", "Hello", first),
        inherited,
    ];
    analysis.compactions[0].source_item_ids = vec!["removed".into()];
    analysis.compactions[0].retained_item_ids = Vec::new();
    let costs = vec![ItemCost::default(); analysis.context_items.len()];
    let fixed = fixed_overhead(&analysis, &costs, &[]);
    let counted: Vec<(&str, &str)> = fixed
        .parts
        .iter()
        .map(|part| (part.item_id.as_str(), part.label.as_str()))
        .collect();
    assert_eq!(
        counted,
        [
            ("system", "System prompt"),
            ("tool", "x_tool"),
            ("unrecorded-first", "Unrecorded request context"),
            ("unrecorded-compaction", "Unrecorded request context"),
            ("removed", "Skill listing"),
            ("sent-again", "Skill listing"),
        ]
    );
    assert_eq!(
        fixed.first_call_tokens, None,
        "a session with copied items is a fork"
    );
}

#[test]
fn fixed_overhead_is_reported_for_each_harness_with_several_sessions() {
    let session = &fixture_sessions()[0];
    let (normalized, analysis) =
        analyse(session.source_locator(), CONFIG).expect("fixture analysis");
    let part = |kind: &str, label: &str, tokens: u64, usd: f64| FixedPart {
        kind: kind.into(),
        label: label.into(),
        tokens,
        cost: FindingCost {
            usd: Some(usd),
            token_turns: tokens * 10,
        },
        item_id: format!("{label}-item"),
    };
    let report = |first_call: u64, system_tokens: u64, tool_run: Option<&str>| {
        let mut report =
            session_report(session, &normalized, &analysis, &Thresholds::default(), 10);
        report.harness = "codex".into();
        report.runs = tool_run
            .map(|tool| {
                vec![ToolRun {
                    tool: tool.into(),
                    ..run(&report.reference, "run", "", 1)
                }]
            })
            .unwrap_or_default();
        report.fixed = FixedOverhead {
            first_call_tokens: Some(first_call),
            parts: vec![
                part("system", "System prompt", system_tokens, 1.0),
                part("toolDefinition", "codex_app.read_thread", 50, 0.5),
            ],
            input_usd: Some(10.0),
            output_usd: Some(5.0),
        };
        report
    };
    let mut reports = vec![
        report(1_000, 100, Some("read_thread")),
        report(2_000, 120, None),
    ];
    let thresholds = Thresholds::default();
    assert!(super::findings::fixed_overheads_for_test(&reports, &thresholds).is_empty());

    reports.push(report(3_000, 120, None));
    let findings = super::findings::fixed_overheads_for_test(&reports, &thresholds);
    assert_eq!(findings.len(), 1);
    let facts = &findings[0].facts;
    assert_eq!(findings[0].pattern, "fixedOverhead");
    assert_eq!(facts["harness"], "codex");
    assert_eq!(facts["sessions"], 3);
    assert_eq!(facts["medianFirstCallTokens"], 2_000);
    assert_eq!(facts["shareOfInput"], 0.15);
    assert_eq!(facts["shareOfCost"], 0.1);
    assert_eq!(facts["parts"][0]["label"], "System prompt");
    assert_eq!(facts["parts"][0]["medianTokens"], 120);
    assert_eq!(facts["parts"][1]["usedInSessions"], 1);
    assert!(facts["parts"][0].get("usedInSessions").is_none());
    let mut output = report_of(reports.remove(0));
    output.across_sessions = findings;
    assert!(output.across_sessions[0]
        .summary
        .starts_with("codex sessions"));
    output.across_sessions[0].summary = "JSON-only wording".into();
    let text = report_text(&output);
    assert!(text.contains("Codex sessions start with a median of 2K tokens"));
    assert!(text.contains("15.0% of input cost, 10.0% of all cost"));
    assert!(text.contains("Largest: System prompt ($3.00), codex_app.read_thread ($1.50)"));
    assert!(!text.contains("JSON-only wording"));
}

#[test]
fn a_fork_reports_only_its_own_turns_and_tool_runs() {
    let root = tempfile::tempdir().expect("temporary folder");
    let folder = root.path().join("--project--");
    fs::create_dir_all(&folder).expect("session folder");
    let at = |time: &str| format!("2026-09-15T{time}.000Z");
    let message = |id: &str, parent: Option<&str>, time: &str, message: serde_json::Value| json!({"type":"message","id":id,"parentId":parent,"timestamp":at(time),"message":message});
    let search = |id: &str| json!({"role":"assistant","content":[{"type":"toolCall","id":id,"name":"bash","arguments":{"command":"rg foo"}}]});
    let result = |id: &str| json!({"role":"toolResult","toolCallId":id,"toolName":"bash","content":[{"type":"text","text":"src/main.rs: foo"}]});
    let parent = folder.join("parent.jsonl");
    let history = [
        message(
            "u1",
            None,
            "10:00:00",
            json!({"role":"user","content":"find foo"}),
        ),
        message("a1", Some("u1"), "10:00:01", search("t1")),
        message("r1", Some("a1"), "10:00:02", result("t1")),
    ];
    let lines = |header: serde_json::Value, records: &[serde_json::Value]| {
        std::iter::once(&header)
            .chain(records)
            .map(|record| format!("{record}\n"))
            .collect::<String>()
    };
    fs::write(
        &parent,
        lines(
            json!({"type":"session","version":3,"id":"parent","timestamp":at("10:00:00"),"cwd":"/project"}),
            &history,
        ),
    )
    .expect("parent session");
    let mut fork = history.to_vec();
    fork.extend([
        message(
            "u2",
            Some("r1"),
            "12:00:01",
            json!({"role":"user","content":"again"}),
        ),
        message("a2", Some("u2"), "12:00:02", search("t2")),
        message("r2", Some("a2"), "12:00:03", result("t2")),
        message(
            "a3",
            Some("r2"),
            "12:00:04",
            json!({"role":"assistant","content":"done"}),
        ),
    ]);
    fs::write(
        folder.join("fork.jsonl"),
        lines(
            json!({"type":"session","version":3,"id":"fork","timestamp":at("12:00:00"),"cwd":"/project",
                "parentSession":parent.display().to_string()}),
            &fork,
        ),
    )
    .expect("fork session");
    let unused = folder.join("unused.jsonl");
    fs::write(
        &unused,
        lines(
            json!({"type":"session","version":3,"id":"unused","timestamp":at("13:00:00"),"cwd":"/project",
                "parentSession":parent.display().to_string()}),
            &history,
        ),
    )
    .expect("unused fork");
    for (name, seconds) in [("parent.jsonl", 1), ("fork.jsonl", 2), ("unused.jsonl", 3)] {
        fs::File::options()
            .write(true)
            .open(folder.join(name))
            .and_then(|file| {
                file.set_modified(std::time::UNIX_EPOCH + std::time::Duration::from_secs(seconds))
            })
            .expect("modification time");
    }
    let sessions = discover_sessions(SourceArgs {
        pi_root: vec![root.path().to_path_buf()],
        no_default_sources: true,
        opencode_db: Vec::new(),
        claude_root: Vec::new(),
        vscode_user_dir: Vec::new(),
        codex_home: Vec::new(),
        copilot_home: Vec::new(),
    })
    .expect("discovery");
    let session = sessions
        .iter()
        .find(|session| matches!(session.source_locator(), crate::source::SessionLocator::File(crate::source::FileLocator { path, reader: crate::source::FileReader::Pi }) if path.ends_with("fork.jsonl")))
        .unwrap_or_else(|| panic!("the fork in {sessions:?}"));
    let (normalized, analysis) = analyse(session.source_locator(), CONFIG).expect("fork analysis");
    let report = session_report(session, &normalized, &analysis, &Thresholds::default(), 10);
    assert_eq!(report.calls, 2, "the parent's call is not the fork's");
    assert_eq!(report.user_turns, 1);
    assert_eq!(report.runs.len(), 1, "the parent's run is not the fork's");
    assert!(
        report.runs[0].item_id.contains("r2"),
        "{}",
        report.runs[0].item_id
    );

    let mut scope = args(None);
    scope.last = 1;
    let (_, groups) = select(&sessions, &scope.scope, scope.last).expect("all sessions");
    let latest: Vec<&str> = analyse_groups(&groups, Some(1), CONFIG)
        .iter()
        .map(|(session, _)| session.id.as_str())
        .collect();
    assert_eq!(
        latest,
        [session.id.as_str()],
        "the unused fork is skipped, not counted"
    );
    let unused_id = &groups[0][0].id;
    let named = analyse_groups(&[vec![groups[0][0]]], None, CONFIG);
    assert_eq!(named[0].0.id, *unused_id, "a named session is kept");
}

/// Keep reconstruction unchanged while replacing the recorded counters under test.
fn report_with_usage(usages: &[crate::domain::ReportedUsage]) -> super::types::SessionReport {
    let sessions = fixture_sessions();
    let (session, mut normalized) = sessions
        .iter()
        .find_map(|session| {
            let (normalized, analysis) = analyse(session.source_locator(), CONFIG).ok()?;
            (analysis.model_calls.len() >= usages.len().max(2)).then_some((session, normalized))
        })
        .expect("fixture with enough calls");
    for (position, call) in normalized.model_calls.iter_mut().enumerate() {
        call.reported_usage = usages.get(position).cloned().unwrap_or_default();
    }
    let analysis = crate::analysis::analyze(normalized.clone(), CONFIG).expect("modified usage");
    let report = session_report(session, &normalized, &analysis, &Thresholds::default(), 10);
    let coverage = &report.tokens.coverage;
    for counts in [
        coverage.prompt,
        coverage.fresh_input,
        coverage.cache_read,
        coverage.cache_write,
        coverage.output,
        coverage.reasoning,
    ] {
        assert_eq!(
            counts.recorded_calls + counts.failed_attempt_calls + counts.missing_calls,
            report.calls
        );
    }
    report
}

#[test]
fn report_average_uses_known_prompt_totals_not_all_calls_or_only_buckets() {
    use crate::domain::ReportedUsage;
    let report = report_with_usage(&[
        ReportedUsage {
            input_total: Some(120),
            ..Default::default()
        },
        ReportedUsage {
            input: Some(30),
            cache_read: Some(40),
            cache_write: Some(10),
            ..Default::default()
        },
    ]);
    assert_eq!(report.average_context_tokens, Some(100));
    let json = serde_json::to_value(&report).expect("report JSON");
    assert_eq!(json["tokens"]["prompt"], 200);
    assert_eq!(json["tokens"]["freshInput"], 30);
    assert_eq!(json["tokens"]["coverage"]["prompt"]["recordedCalls"], 2);
    assert_eq!(json["tokens"]["coverage"]["freshInput"]["recordedCalls"], 1);
}

#[test]
fn report_preserves_measured_zero_and_missing_buckets() {
    use crate::domain::ReportedUsage;
    let report = report_with_usage(&[ReportedUsage {
        input_total: Some(0),
        ..Default::default()
    }]);
    assert_eq!(report.average_context_tokens, Some(0));
    let json = serde_json::to_value(&report).expect("report JSON");
    assert_eq!(json["tokens"]["prompt"], 0);
    assert!(json["tokens"]["freshInput"].is_null());
    assert!(json["tokens"]["output"].is_null());
    assert_eq!(json["tokens"]["coverage"]["prompt"]["recordedCalls"], 1);
    assert_eq!(
        json["tokens"]["coverage"]["output"]["missingCalls"],
        report.calls
    );
}

#[test]
fn report_keeps_failed_attempts_separate_from_missing_usage() {
    use crate::domain::{PlaceholderUsage, ReportedUsage};
    let report = report_with_usage(&[
        ReportedUsage {
            placeholder: Some(PlaceholderUsage {
                cache_write_1h: None,
                reasoning: None,
                cost: Default::default(),
            }),
            ..Default::default()
        },
        ReportedUsage {
            input_total: Some(80),
            ..Default::default()
        },
    ]);
    assert_eq!(report.average_context_tokens, Some(80));
    let json = serde_json::to_value(&report).expect("report JSON");
    assert_eq!(
        json["tokens"]["coverage"]["prompt"]["failedAttemptCalls"],
        1
    );
    assert_eq!(
        json["tokens"]["coverage"]["prompt"]["missingCalls"],
        report.calls - 2
    );
}

#[test]
fn report_does_not_invent_output_from_reasoning_or_raw_output() {
    use crate::domain::ReportedUsage;
    let report = report_with_usage(&[ReportedUsage {
        recorded_output: Some(20),
        reasoning: Some(10),
        ..Default::default()
    }]);
    let json = serde_json::to_value(&report).expect("report JSON");
    assert!(json["tokens"]["output"].is_null());
    assert_eq!(json["tokens"]["reasoning"], 10);
    assert!(report.average_context_tokens.is_none());
}

#[test]
fn report_overflow_stays_unavailable_after_later_values() {
    use crate::domain::{ReportedUsage, MAX_SAFE_JSON_INTEGER};
    let report = report_with_usage(&[
        ReportedUsage {
            input: Some(MAX_SAFE_JSON_INTEGER),
            cache_read: Some(0),
            cache_write: Some(0),
            output: Some(MAX_SAFE_JSON_INTEGER),
            recorded_output: Some(MAX_SAFE_JSON_INTEGER),
            reasoning: Some(MAX_SAFE_JSON_INTEGER),
            ..Default::default()
        },
        ReportedUsage {
            input: Some(1),
            cache_read: Some(0),
            cache_write: Some(0),
            output: Some(1),
            recorded_output: Some(1),
            reasoning: Some(1),
            ..Default::default()
        },
        ReportedUsage {
            input: Some(0),
            cache_read: Some(0),
            cache_write: Some(0),
            output: Some(0),
            recorded_output: Some(0),
            reasoning: Some(0),
            ..Default::default()
        },
    ]);
    let json = serde_json::to_value(&report).expect("report JSON");
    for field in ["prompt", "freshInput", "output", "reasoning"] {
        assert!(json["tokens"][field].is_null(), "{field}");
        assert_eq!(json["tokens"]["coverage"][field]["recordedCalls"], 3);
    }
    assert!(report.average_context_tokens.is_none());
    assert_eq!(report.tokens.cache_read, Some(0));
    assert_eq!(report.tokens.cache_write, Some(0));
    assert!(json["costByInput"]["uncached"]["tokens"].is_null());
    assert!(json["costByInput"]["output"]["tokens"].is_null());
    assert_eq!(json["costByInput"]["cacheRead"]["tokens"], 0);
    assert_eq!(json["costByInput"]["cacheWrite"]["tokens"], 0);
}

#[test]
fn report_token_totals_for_no_calls_are_unavailable_with_empty_coverage() {
    let sessions = fixture_sessions();
    let (mut normalized, _) = analyse(sessions[0].source_locator(), CONFIG).expect("fixture");
    normalized.model_calls.clear();
    let json = serde_json::to_value(super::build::token_totals(&normalized)).expect("totals");
    for field in [
        "prompt",
        "freshInput",
        "cacheRead",
        "cacheWrite",
        "output",
        "reasoning",
    ] {
        assert!(json[field].is_null(), "{field}");
        assert_eq!(
            json["coverage"][field],
            json!({"recordedCalls": 0, "failedAttemptCalls": 0, "missingCalls": 0})
        );
    }
}

#[test]
fn report_preserves_partial_buckets_without_claiming_a_complete_prompt() {
    use crate::domain::ReportedUsage;
    let report = report_with_usage(&[ReportedUsage {
        input: Some(30),
        cache_read: Some(0),
        output: Some(20),
        recorded_output: Some(20),
        reasoning: Some(10),
        ..Default::default()
    }]);
    assert!(report.tokens.prompt.is_none());
    assert!(report.average_context_tokens.is_none());
    assert_eq!(report.tokens.fresh_input, Some(30));
    assert_eq!(report.tokens.cache_read, Some(0));
    assert_eq!(report.tokens.cache_write, None);
    assert_eq!(
        report.tokens.output,
        Some(20),
        "reasoning is not added again"
    );
    assert_eq!(report.tokens.reasoning, Some(10));
}

fn report_of(session: super::types::SessionReport) -> super::types::Report {
    super::types::Report {
        cost_concentration: super::statistics::concentration(std::slice::from_ref(&session)),
        subagent_cost: super::statistics::subagent_cost(std::slice::from_ref(&session)),
        schema_version: super::REPORT_SCHEMA_VERSION,
        highwater_version: env!("CARGO_PKG_VERSION"),
        price_data_commit: None,
        scope: super::types::Scope::sessions(),
        thresholds: Thresholds::default(),
        command_families: Vec::new(),
        cost_by_context_size: Vec::new(),
        cache_rewrites: Default::default(),
        turns_by_starter: Default::default(),
        sessions: vec![session],
        across_sessions: Vec::new(),
        skipped: Vec::new(),
    }
}

fn report_text(report: &super::types::Report) -> String {
    let mut text = Vec::new();
    super::text::write(&mut text, report, &Default::default()).expect("text report");
    String::from_utf8(text).expect("UTF-8")
}

#[test]
fn report_text_explains_absent_user_turns_and_missing_prices() {
    let mut session = report_with_usage(&[]);
    session.user_turns = 0;
    let mut report = report_of(session);
    let text = report_text(&report);
    assert!(text.contains("Cost concentration: no user-started turns in top-level sessions."));
    assert!(text.contains("Child sessions: none identified. No calls were priced."));
    assert!(!text.contains("$0.00 of unknown"));

    let mut child = report_with_usage(&[]);
    report.sessions[0].user_turns = 30;
    child.user_turns = 4;
    child.parent = Some(report.sessions[0].reference.clone());
    child.cost.unknown_calls = 30;
    report.sessions.push(child);
    report.cost_concentration = super::statistics::concentration(&report.sessions);
    report.subagent_cost = super::statistics::subagent_cost(&report.sessions);
    let text = report_text(&report);
    assert!(text.contains("no fully priced turns among 30 user turns in top-level sessions."));
    assert!(text.contains("Child sessions (1): no calls were priced in any session."));
    assert!(!text.contains("unknown of unknown"));
    assert!(!text.contains("0 of 0 fully priced"));

    report.sessions[0].cost.unknown_calls = 1;
    report.sessions[0].cost.billed = Some(super::types::UsdRange { low: 2., high: 2. });
    report.subagent_cost = super::statistics::subagent_cost(&report.sessions);
    let text = report_text(&report);
    assert!(text
        .contains("Child sessions (1): no child calls were priced. All priced calls total $2.00."));
    assert!(text.contains(
        "Unpriced calls: 30 in child sessions, 31 overall. Failed attempts excluded: 0."
    ));
}

#[test]
fn report_text_distinguishes_no_children_from_zero_priced_child_calls() {
    let mut session = report_with_usage(&[]);
    session.cost.billed = Some(super::types::UsdRange {
        low: 10.,
        high: 10.,
    });
    assert!(report_text(&report_of(session))
        .contains("Child sessions: none identified. All priced calls total $10.00."));

    let mut child = report_with_usage(&[]);
    child.parent = Some(report_with_usage(&[]).reference);
    child.cost.billed = Some(super::types::UsdRange { low: 0., high: 0. });
    assert!(report_text(&report_of(child)).contains(
        "Child sessions (1): $0.00 of $0.00 across all priced calls (share unavailable)."
    ));
}

#[test]
fn report_serialises_cost_denominators_and_explains_small_samples() {
    let mut session = report_with_usage(&[]);
    session.user_turns = 3;
    session.user_turn_prices = vec![1., 2.];
    let mut report = report_of(session);
    let mut child = report_with_usage(&[]);
    child.parent = Some(report.sessions[0].reference.clone());
    child.user_turns = 1;
    child.user_turn_prices = vec![300.];
    child.cost.api_equivalent = Some(super::types::UsdRange {
        low: 300.,
        high: 400.,
    });
    child.cost.unknown_calls = 1;
    let child_only = report_of(child);
    assert!(report_text(&child_only).contains("report contains only child sessions"));
    assert_eq!(child_only.cost_concentration.user_turns, 0);
    assert_eq!(child_only.cost_concentration.fully_priced_usd, None);
    assert_eq!(child_only.sessions[0].user_turns, 1);
    report.sessions.extend(child_only.sessions);
    report.cost_concentration = super::statistics::concentration(&report.sessions);
    report.subagent_cost = super::statistics::subagent_cost(&report.sessions);
    let text = report_text(&report);
    assert!(text.contains("direct costs in top-level sessions"));
    assert!(text.contains("1 of 2 fully priced user turns (3 user turns total)"));
    assert!(text.contains("share needs at least 10 fully priced turns"));
    assert!(
        text.contains("Child sessions (1): $300.00 of $300.00 across all priced calls (100.0%)")
    );
    let json = serde_json::to_value(report).unwrap();
    assert_eq!(json["costConcentration"]["fullyPricedUsd"], 3.0);
    assert!(json["costConcentration"]["share"].is_null());
    assert_eq!(json["subagentCost"]["childUnknownCalls"], 1);
    assert_eq!(json["subagentCost"]["share"], 1.0);
    assert!(json["sessions"][0].get("userTurnPrices").is_none());
}

#[test]
fn report_text_shows_small_partial_costs_and_ranges() {
    use super::types::{SessionCost, UsdRange};
    let mut report = report_of(report_with_usage(&[Default::default()]));
    let api_cost = |low, high, unknown_calls| SessionCost {
        billed: None,
        api_equivalent: Some(UsdRange { low, high }),
        unknown_calls,
    };
    report.sessions[0].cost = api_cost(0.0009, 0.0009, 1);
    let text = report_text(&report);
    assert!(text.lines().any(|line| line == "Cost is in USD: recorded charges where the agent logs them, otherwise API prices, including for calls covered by a subscription."));
    assert!(text.contains("Cost: <$0.01 (partial); 1 call without a price"));
    report.sessions[0].cost = api_cost(1.42, 2.71, 2);
    assert!(report_text(&report).contains("$1.42–$2.71 (partial); 2 calls without a price"));
    report.sessions[0].cost = api_cost(0.0, 0.0, 0);
    assert!(report_text(&report).contains("Cost: $0.00"));
    assert!(!report_text(&report).contains("(partial)"));
    report.sessions[0].cost = SessionCost {
        billed: None,
        api_equivalent: None,
        unknown_calls: 1,
    };
    let unknown = report_text(&report);
    assert!(unknown.contains("1 call without a price"));
    assert!(!unknown.contains("Cost:"));

    report.sessions[0].cost = SessionCost {
        billed: Some(UsdRange {
            low: 1_234.56,
            high: 1_234.56,
        }),
        api_equivalent: Some(UsdRange {
            low: 1.20,
            high: 1.30,
        }),
        unknown_calls: 1,
    };
    report.sessions[0].failed_attempt_calls = 2;
    let text = report_text(&report);
    assert!(text.contains("Cost: $1,235.76–$1,235.86 (partial); 1 call without a price · $1,234.56 billed per token · $1.20–$1.30 covered by a subscription"));
    assert!(text.contains("\n  2 failed attempts not counted\n"));
    assert_eq!(text.matches("otherwise API prices").count(), 1);
    assert!(!text.contains('≈'));
    report.sessions[0].failed_attempt_calls = 1;
    assert!(report_text(&report).contains("\n  1 failed attempt not counted\n"));
    assert!(serde_json::to_value(&report).unwrap()["sessions"][0]
        .get("failedAttemptCalls")
        .is_none());
}

#[test]
fn report_text_groups_counts_and_uses_singular_turns_calls_and_kind_labels() {
    use super::types::{KindTotal, StarterTotal};
    let mut report = report_of(report_with_usage(&[Default::default()]));
    report.scope.kind = "directory";
    report.scope.directory = Some("example".into());
    let session = &mut report.sessions[0];
    session.cost_by_input = serde_json::json!({"medianUncached": 9357, "largestUncached": 20122});
    session.turns_by_starter.insert(
        "user".into(),
        StarterTotal {
            turns: 1,
            calls: 1,
            usd: None,
        },
    );
    session.context_by_kind = [
        ("toolResult", 63),
        ("customMessage", 25),
        ("unrecordedContext", 12),
    ]
    .into_iter()
    .map(|(kind, tokens)| KindTotal {
        kind: kind.into(),
        items: 1,
        token_turns: tokens,
        share: tokens as f64 / 100.0,
        estimated_cost: None,
    })
    .collect();
    let text = report_text(&report);
    assert!(text.contains("median/max uncached 9,357/20,122 tokens"));
    assert!(text.contains("Turns by starter: user: 1 turn, 1 call,"));
    assert!(text.contains("Context, by tokens sent: Tool results 63%, Agent-added context 25%, Unrecorded request context 12%"));
    assert!(!text.contains("toolResult"));
    assert!(!text.contains("customMessage"));
    assert!(!text.contains("unrecordedContext"));
    let json = serde_json::to_value(&report).unwrap();
    assert_eq!(
        json["sessions"][0]["contextByKind"][0]["kind"],
        "toolResult"
    );
    report.sessions.clear();
    assert!(report_text(&report).contains("Use --all to include sessions from every directory."));
}

#[test]
fn report_text_keeps_calculated_peak_and_uses_compact_units() {
    use crate::domain::ReportedUsage;
    let mut session = report_with_usage(&[29_000, 176_000, 903_000].map(|tokens| ReportedUsage {
        input_total: Some(tokens),
        ..Default::default()
    }));
    session.peak_context_tokens = Some(1_234_567);
    session.average_context_tokens = Some(176_000);
    let report = report_of(session);
    let text = report_text(&report);
    assert!(text.contains("peak context 1.2M"), "{text}");
    assert!(
        text.contains("average recorded input 176K tokens"),
        "{text}"
    );
    assert!(text.contains("Recorded input: <50K: 1 call"), "{text}");
    assert!(!text.contains("<50k"));
    let json = serde_json::to_value(&report).unwrap();
    let session = &json["sessions"][0];
    assert_eq!(session["peakContextTokens"], 1_234_567);
    assert!(session.get("peakRecordedInput").is_none());
    assert_eq!(session["costByContextSize"][0]["prompt"], "<50K");

    let mut unrecorded = report_with_usage(&[ReportedUsage::default()]);
    assert_eq!(unrecorded.average_context_tokens, None);
    unrecorded.peak_context_tokens = Some(8);
    let text = report_text(&report_of(unrecorded));
    assert!(text.contains("peak context 8"), "{text}");
    assert!(!text.contains("average recorded input"));
    assert!(text.contains("Recorded input: unknown · cache rewrites:"));
}

#[test]
fn report_text_distinguishes_agent_started_turns_from_bb_messages() {
    use super::types::StarterTotal;
    let mut session = report_with_usage(&[Default::default()]);
    let starters = ["harness", "agentMessage", "bbSystem", "taskNotification"];
    for starter in starters {
        session.turns_by_starter.insert(
            starter.into(),
            StarterTotal {
                turns: 1,
                calls: 1,
                usd: Some(0.04),
            },
        );
    }
    session.expensive_turns = starters
        .into_iter()
        .enumerate()
        .map(|(i, starter)| super::types::TurnSummary {
            turn: i + 1,
            first_call: i + 1,
            last_call: i + 1,
            usd: Some(0.04),
            starter: starter.into(),
            ..Default::default()
        })
        .collect();
    let report = report_of(session);
    let text = report_text(&report);
    assert!(text.contains("agent: 1 turn, 1 call, $0.04"));
    assert!(text.contains("message from another bb thread: 1 turn"));
    assert!(text.contains("t1 (call 1, $0.04, agent)"));
    assert!(text.contains("t2 (call 2, $0.04, message from another bb thread)"));
    assert!(text.contains("bb system message: 1 turn"));
    assert!(text.contains("t3 (call 3, $0.04, bb system message)"));
    assert!(text.contains("background task notification: 1 turn"));
    assert!(text.contains("t4 (call 4, $0.04, background task notification)"));
    assert!(!text.contains("harness"));
    assert!(!text.contains("bbSystem"));
    assert!(!text.contains("taskNotification"));
    let json = serde_json::to_value(&report).unwrap();
    assert_eq!(
        json["sessions"][0]["expensiveTurns"][0]["starter"],
        "harness"
    );
    assert_eq!(
        json["sessions"][0]["expensiveTurns"][1]["starter"],
        "agentMessage"
    );
    assert_eq!(
        json["sessions"][0]["expensiveTurns"][2]["starter"],
        "bbSystem"
    );
    assert_eq!(
        json["sessions"][0]["expensiveTurns"][3]["starter"],
        "taskNotification"
    );
}

#[test]
fn report_complete_usage_and_text_average_have_explicit_coverage() {
    use crate::domain::ReportedUsage;
    let report = report_with_usage(&[ReportedUsage {
        input: Some(30),
        cache_read: Some(40),
        cache_write: Some(10),
        output: Some(20),
        recorded_output: Some(20),
        reasoning: Some(10),
        ..Default::default()
    }]);
    assert_eq!(report.average_context_tokens, Some(80));
    assert_eq!(report.tokens.prompt, Some(80));
    assert_eq!(report.tokens.coverage.output.recorded_calls, 1);
    let calls = report.calls;
    let report = report_of(report);
    let json = serde_json::to_value(&report).expect("JSON");
    assert_eq!(json["schemaVersion"], 2);
    let text = report_text(&report);
    assert!(
        text.contains(&format!(
            "average recorded input 80 tokens (1 of {calls} calls recorded)"
        )),
        "{text}"
    );
}

#[test]
fn report_text_does_not_count_failed_attempts_as_unrecorded() {
    use crate::{api::RecordedCallCoverage, domain::ReportedUsage};
    let usages = [
        ReportedUsage {
            input_total: Some(80),
            ..Default::default()
        },
        ReportedUsage::default(),
        ReportedUsage::default(),
    ];
    let mut report = report_with_usage(&usages);
    let calls = report.calls;
    report.tokens.coverage.prompt = RecordedCallCoverage {
        recorded_calls: calls - 1,
        failed_attempt_calls: 1,
        missing_calls: 0,
    };
    let text = report_text(&report_of(report));
    assert!(
        text.contains("average recorded input 80 tokens ·"),
        "{text}"
    );

    let mut report = report_with_usage(&usages);
    report.tokens.coverage.prompt = RecordedCallCoverage {
        recorded_calls: 1,
        failed_attempt_calls: 1,
        missing_calls: calls - 2,
    };
    let text = report_text(&report_of(report));
    assert!(
        text.contains(&format!(
            "average recorded input 80 tokens (1 of {} calls recorded)",
            calls - 1
        )),
        "{text}"
    );
}

#[test]
fn a_session_report_counts_the_compactions_own_calls_and_their_cost() {
    let empty = tempfile::tempdir().expect("temporary folder");
    let sessions = discover_sessions(SourceArgs {
        pi_root: vec![empty.path().to_path_buf()],
        no_default_sources: true,
        opencode_db: Vec::new(),
        claude_root: Vec::new(),
        vscode_user_dir: Vec::new(),
        codex_home: Vec::new(),
        copilot_home: vec![PathBuf::from("fixtures/copilot/home")],
    })
    .expect("discovery");
    let session = sessions
        .iter()
        .find(|session| session.display_name == "Synthetic: app session")
        .expect("the Copilot app fixture");
    let (normalized, analysis) = analyse(session.source_locator(), CONFIG).expect("analysis");
    let report = session_report(session, &normalized, &analysis, &Thresholds::default(), 10);
    assert_eq!(report.compactions, 1);
    assert_eq!(report.compaction_calls.calls, 1);
    let usd = report.compaction_calls.usd.expect("a cost");
    assert!((usd - 0.3).abs() < 1e-9, "{usd}");
    let json = serde_json::to_value(&report).expect("JSON");
    assert_eq!(json["compactionCalls"]["calls"], 1);
}

#[test]
fn show_selects_lines_matches_and_character_pages() {
    use clap::Parser;
    #[derive(Parser)]
    struct Cli {
        #[command(flatten)]
        args: super::ShowArgs,
    }
    let render = |options: &[&str], text: &str| {
        let cli = Cli::try_parse_from(
            ["show", "session", "item"]
                .into_iter()
                .chain(options.iter().copied()),
        )
        .unwrap();
        let mut out = Vec::new();
        super::write_selection(&mut out, text, &cli.args).unwrap();
        String::from_utf8(out).unwrap()
    };
    assert_eq!(
        render(&["--lines", "2..3"], "one\ntwo\nthree\nfour"),
        "   2: two\n   3: three\n"
    );
    assert_eq!(
        render(
            &["--grep", "two|three", "--around", "1"],
            "one\ntwo\nthree\nfour\nfive"
        ),
        "   1  one\n   2: two\n   3: three\n   4  four\n[2 matching lines of 5]\n"
    );
    assert_eq!(
        render(&["--grep", "absent"], "one"),
        "[No matching lines out of 1]\n"
    );
    assert_eq!(
        render(&["--grep", "one|four"], "one\ntwo\nthree\nfour"),
        "   1: one\n--\n   4: four\n[2 matching lines of 4]\n"
    );
    assert_eq!(
        render(&["--grep", "x"], ""),
        "[No matching lines out of 0]\n"
    );
    let page = render(&["--grep", "two", "--max-tokens", "1"], "one\ntwo\nthree");
    assert!(page.contains("[1 matching lines of 3]"));
    assert!(page.contains("continue with --offset 4"));
    assert_eq!(
        render(&["--lines", "2..2", "--offset", "4"], "one\ntwo"),
        ": two\n"
    );
    assert_eq!(
        render(&["--offset", "2", "--max-tokens", "1"], "é猫abcd"),
        "abcd\n"
    );
    assert!(render(&["--max-tokens", "1"], "é猫abcd").contains("continue with --offset 4"));
    assert_eq!(render(&["--offset", "100"], "short"), "\n");
    for range in ["0..1", "3..2", "1", "a..b"] {
        assert!(Cli::try_parse_from(["show", "s", "i", "--lines", range]).is_err());
    }
    assert!(Cli::try_parse_from(["show", "s", "i", "--lines", "1..2", "--grep", "x"]).is_err());
    assert!(Cli::try_parse_from(["show", "s", "i", "--around", "1"]).is_err());
}

#[test]
fn show_missing_item_points_to_report_ids() {
    let session = fixture_sessions().remove(0);
    let error = super::show(super::ShowArgs {
        session: session.id,
        item: "no-such-item".into(),
        max_tokens: std::num::NonZeroUsize::new(4000).unwrap(),
        lines: None,
        grep: None,
        around: 0,
        offset: 0,
        sources: SourceArgs {
            claude_root: vec![PathBuf::from("fixtures/claude-code/projects")],
            codex_home: vec![PathBuf::from("fixtures/codex/home")],
            ..args(None).sources
        },
    })
    .unwrap_err();
    assert_eq!(
        error.to_string(),
        "the session has no item no-such-item; find item IDs in the report's findings and largestItems"
    );
}

#[test]
fn show_includes_recorded_tool_arguments() {
    let sessions = fixture_sessions();
    let mut checked = 0;
    for session in sessions {
        let loaded = crate::source::load(session.source_locator(), None).unwrap();
        for item in &loaded.normalized.context_items {
            if let Some(id) = &item.source_tool_call_id {
                if let Some(text) = super::tool_call_text(&loaded.normalized, id) {
                    assert!(!text.is_empty());
                    checked += 1;
                }
            }
        }
    }
    assert!(checked > 0);
}

#[test]
fn report_input_components_and_context_boundaries() {
    use crate::domain::{ReportedCost, ReportedUsage};
    let report = report_with_usage(&[
        ReportedUsage {
            input: Some(20_000),
            cache_read: Some(0),
            cache_write: Some(30_000),
            output: Some(100),
            cost: ReportedCost {
                input: Some(1.0),
                cache_read: Some(0.0),
                cache_write: Some(2.0),
                output: Some(0.5),
                total: Some(3.5),
            },
            ..Default::default()
        },
        ReportedUsage {
            input: Some(10_000),
            cache_read: Some(0),
            cache_write: Some(90_000),
            output: Some(0),
            ..Default::default()
        },
    ]);
    assert_eq!(report.cost_by_input["uncached"]["tokens"], 30_000);
    assert!(report.cost_by_input["uncached"]["usd"].as_f64().unwrap() >= 1.0);
    assert_eq!(report.cost_by_input["medianUncached"], 15_000);
    assert_eq!(report.cost_by_input["largestUncached"], 20_000);
    assert_eq!(report.cost_by_context_size[1].calls, 1);
    assert_eq!(report.cost_by_context_size[2].calls, 1);
    assert_eq!(report.cache_rewrites.calls, 1);
    assert_eq!(report.cache_rewrites.largest[0]["call"], 2);
    assert_eq!(report.cache_rewrites.largest[0]["tokens"], 90_000);
    assert!(report.cache_rewrites.largest[0]
        .get("breakSeconds")
        .is_some());
    assert!(report.cache_rewrites.largest[0].get("breakMs").is_none());
    let totals = super::figures::sum_bands(std::slice::from_ref(&report));
    assert_eq!(totals[2].calls, 1);
    assert_eq!(
        super::figures::sum_rewrites(std::slice::from_ref(&report)).calls,
        1
    );
    for item in &report.largest_items {
        assert!(item["label"].as_str().unwrap().chars().count() <= 80);
        assert!(item["id"].as_str().is_some_and(|id| !id.is_empty()));
    }
}

#[test]
fn cache_rewrite_expiry_and_compaction_exclusion() {
    let sessions = fixture_sessions();
    let (_, mut analysis) = sessions
        .iter()
        .find_map(|session| {
            let pair = analyse(session.source_locator(), CONFIG).ok()?;
            (pair.1.model_calls.len() >= 2).then_some(pair)
        })
        .unwrap();
    analysis.model_calls.truncate(2);
    analysis.compactions.clear();
    analysis.model_calls[0].timing.recorded_at_ms = Some(0);
    let call = &mut analysis.model_calls[1];
    call.stop_reason = None;
    call.reported_prompt_tokens = Some(20_000);
    call.usage.cache_write = Some(10_000);
    call.usage.cache_write_1h = Some(1);
    call.timing.started_at_ms = Some(3_600_000);
    use super::figures::rewrites;
    assert_eq!(rewrites(&analysis).after_expiry, 0);
    analysis.model_calls[1].timing.started_at_ms = Some(3_600_001);
    assert_eq!(rewrites(&analysis).after_expiry, 1);
    analysis.model_calls[1].stop_reason = Some("compaction-call".into());
    assert_eq!(rewrites(&analysis).calls, 0);
}

#[test]
fn turn_figures_rank_sum_and_preserve_unknowns() {
    let sessions = fixture_sessions();
    let (_, mut analysis) = sessions
        .iter()
        .find_map(|session| {
            let pair = analyse(session.source_locator(), CONFIG).ok()?;
            (pair.1.model_calls.len() >= 4).then_some(pair)
        })
        .unwrap();
    analysis.model_calls.truncate(4);
    analysis.turns.clear();
    analysis.context_items.clear();
    for (i, call) in analysis.model_calls.iter_mut().enumerate() {
        call.stop_reason = Some("compaction-call".into());
        call.cost_assessment.amount = [Some(1.123456), None, Some(3.0), Some(3.0)][i];
        call.reported_prompt_tokens = Some(100 + i as u64);
        call.timing.recorded_at_ms = Some(i as i64 * 2500);
        call.timing.started_at_ms = None;
        analysis.turns.push(
            crate::domain::RecordedTurn {
                prompt_is_typed: false,
                prompt_item_id: None,
                first_call: i + 1,
                last_call: i + 1,
                starter: None,
                prompt: None,
                duration_ms: None,
                duration_estimated: false,
                status: None,
                combined_calls: false,
            }
            .into(),
        );
    }
    let figures = |analysis: &Analysis| {
        super::figures::turns(turn_summaries(analysis, &report_turns(analysis)))
    };
    let (totals, expensive) = figures(&analysis);
    let expensive = serde_json::to_value(expensive).unwrap();
    assert_eq!(totals["compaction"].turns, 4);
    assert_eq!(totals["compaction"].calls, 4);
    assert!((totals["compaction"].usd.unwrap() - 7.123456).abs() < 1e-9);
    assert_eq!(expensive.as_array().unwrap().len(), 3);
    assert_eq!(expensive[0]["turn"], 3);
    assert_eq!(expensive[1]["turn"], 4);
    assert_eq!(expensive[0]["breakSeconds"], 2);
    assert_eq!(expensive[0]["firstPromptTokens"], 102);
    assert!(expensive[0]["prompt"].is_null());
    assert!(expensive[2]["breakSeconds"].is_null());
    assert_eq!(expensive[2]["usd"], 1.1235);
    analysis.model_calls.clear();
    assert!(figures(&analysis).0.is_empty());
}

#[test]
fn user_statistics_exclude_automated_calls_partial_costs_and_unfinished_times() {
    use crate::domain::TurnStatus;
    let mut analysis = fixture_sessions()
        .iter()
        .find_map(|s| {
            let (_, a) = analyse(s.source_locator(), CONFIG).ok()?;
            (a.model_calls.len() >= 5).then_some(a)
        })
        .unwrap();
    analysis.session.source = crate::domain::Harness::Pi;
    analysis.model_calls.truncate(5);
    analysis.context_items.clear();
    analysis.turns.clear();
    for (i, call) in analysis.model_calls.iter_mut().enumerate() {
        call.stop_reason = None;
        call.cost_assessment.classification_rule = "noPrice";
        call.cost_assessment.amount = [Some(50.), Some(1.), None, Some(2.), Some(0.)][i];
    }
    for (first, last, starter, status, ms) in [
        (1, 1, "heartbeat", TurnStatus::Completed, Some(500)),
        (2, 3, "user", TurnStatus::Completed, Some(100)),
        (4, 4, "user", TurnStatus::Unfinished, Some(200)),
        (5, 5, "user", TurnStatus::Completed, None),
    ] {
        analysis.turns.push(
            crate::domain::RecordedTurn {
                first_call: first,
                last_call: last,
                starter: Some(starter.into()),
                status: Some(status),
                duration_ms: ms,
                duration_estimated: true,
                prompt: None,
                prompt_is_typed: false,
                prompt_item_id: None,
                combined_calls: false,
            }
            .into(),
        );
    }
    let stats = serde_json::to_value(super::statistics::user_turn_stats(&analysis)).unwrap();
    assert_eq!(stats["calls"]["average"], 4.0 / 3.0);
    assert_eq!(stats["costUsd"]["count"], 2);
    assert_eq!(stats["costUsd"]["average"], 1.0);
    assert_eq!(stats["elapsedMs"]["average"], 100.0);
    assert_eq!(stats["calls"]["maxFirstCall"], 2);
    assert_eq!(stats["costUsd"]["maxFirstCall"], 4);
    assert_eq!(stats["elapsedMs"]["maxFirstCall"], 2);
    assert_eq!(stats["estimatedTimes"], 1);

    // A failed attempt followed by a priced retry, a failed-only turn and a free call.
    for index in [1, 3] {
        let cost = &mut analysis.model_calls[index].cost_assessment;
        cost.kind = "unknown";
        cost.classification_rule = "failedAttempt";
        cost.amount = None;
    }
    let retry = &mut analysis.model_calls[2].cost_assessment;
    retry.kind = "recorded";
    retry.classification_rule = "recordedCost";
    retry.amount = Some(7.);
    let retried = super::statistics::user_turn_stats(&analysis);
    assert_eq!(retried.prices, [0., 7.]);
    let stats = serde_json::to_value(retried).unwrap();
    let (totals, _) = super::figures::turns(turn_summaries(&analysis, &report_turns(&analysis)));
    assert_eq!(totals["user"].calls, 4);
    assert_eq!(stats["calls"]["average"], 4.0 / 3.0);
    assert_eq!(stats["costUsd"]["count"], 2);
    assert_eq!(stats["costUsd"]["average"], 3.5);
    assert_eq!(stats["costUsd"]["max"], 7.0);
    assert_eq!(stats["costUsd"]["maxFirstCall"], 2);
}

#[test]
fn pooled_costs_count_each_descendant_once_and_exclude_unpriced_turns() {
    use super::statistics::{concentration, subagent_cost};
    use super::types::UsdRange;
    let mut sessions = [
        report_with_usage(&[]),
        report_with_usage(&[]),
        report_with_usage(&[]),
        report_with_usage(&[]),
    ];
    for (i, s) in sessions.iter_mut().enumerate() {
        s.reference = i.to_string();
        s.cost.billed = None;
        s.cost.api_equivalent = None;
        s.cost.unknown_calls = 0;
        s.user_turn_prices.clear();
        s.user_turns = 0;
    }
    sessions[1].parent = Some("0".into());
    sessions[2].parent = Some("1".into());
    // Forks, like the fourth session, have no subagent parent reference.
    assert_eq!(subagent_cost(&sessions).child_usd, None);
    sessions[0].cost.billed = Some(UsdRange { low: 0., high: 0. });
    assert_eq!(subagent_cost(&sessions).share, None);
    sessions[1].cost.billed = Some(UsdRange { low: 2., high: 3. });
    sessions[2].cost.api_equivalent = Some(UsdRange { low: 1., high: 1. });
    sessions[2].cost.unknown_calls = 1;
    sessions[3].cost.billed = Some(UsdRange { low: 7., high: 7. });
    let s = subagent_cost(&sessions);
    assert_eq!(
        (
            s.child_sessions,
            s.child_unknown_calls,
            s.child_usd,
            s.total_usd,
            s.share
        ),
        (2, 1, Some(3.), Some(10.), Some(0.3))
    );
    sessions[0].user_turn_prices = vec![1.; 9];
    sessions[0].user_turns = 10;
    assert_eq!(concentration(&sessions).share, None);
    sessions[1].user_turn_prices = vec![600., 500.];
    sessions[1].user_turns = 2;
    sessions[2].user_turn_prices = vec![900.];
    sessions[2].user_turns = 1;
    assert_eq!(concentration(&sessions).share, None);
    sessions[3].user_turn_prices = vec![6., 5.];
    sessions[3].user_turns = 2;
    let c = concentration(&sessions);
    assert_eq!(
        (c.user_turns, c.fully_priced_turns, c.top_turns, c.share),
        (12, 11, 2, Some(0.55))
    );
    sessions[0].user_turn_prices = vec![0.; 10];
    assert_eq!(concentration(&sessions[..1]).share, None);
}

#[test]
fn starter_totals_sum_sessions_before_rounding() {
    let mut first = report_with_usage(&[]);
    let mut second = report_with_usage(&[]);
    first.turns_by_starter = std::collections::BTreeMap::from([
        (
            "user".into(),
            super::types::StarterTotal {
                turns: 2,
                calls: 3,
                usd: Some(1.00004),
            },
        ),
        (
            "heartbeat".into(),
            super::types::StarterTotal {
                turns: 1,
                calls: 1,
                usd: None,
            },
        ),
    ]);
    second.turns_by_starter = std::collections::BTreeMap::from([(
        "user".into(),
        super::types::StarterTotal {
            turns: 1,
            calls: 4,
            usd: Some(2.00004),
        },
    )]);
    let totals = super::figures::sum_turns(&[first, second]);
    let json = serde_json::to_value(totals).unwrap();
    assert_eq!(json["user"]["turns"], 3);
    assert_eq!(json["user"]["calls"], 7);
    assert_eq!(json["user"]["usd"], 3.0001);
    assert!(json["heartbeat"]["usd"].is_null());
}

#[test]
fn extension_usage_preserves_elapsed_time_and_the_break_between_turns() {
    let input = br#"{"type":"message","id":"u","timestamp":"2026-09-15T00:00:00Z","message":{"role":"user","content":"One"}}
{"type":"message","id":"a","parentId":"u","timestamp":"2026-09-15T00:00:01Z","message":{"role":"assistant","stopReason":"stop"}}
{"type":"usage","id":"x","parentId":"a","timestamp":"2026-09-15T00:00:06Z","kind":"extension_check","usage":{"input":10}}
{"type":"message","id":"v","parentId":"x","timestamp":"2026-09-15T00:09:59Z","message":{"role":"user","content":"Two"}}
{"type":"message","id":"b","parentId":"v","timestamp":"2026-09-15T00:10:00Z","message":{"role":"assistant","stopReason":"stop"}}"#;
    let session = crate::pi::parse(&mut &input[..]).unwrap();
    let analysis = crate::analysis::analyze(session, CONFIG).unwrap();
    let turns = turn_summaries(&analysis, &report_turns(&analysis));
    assert_eq!(turns[1].break_seconds, Some(599));
    let stats = serde_json::to_value(analysis.user_turn_stats).unwrap();
    assert_eq!(stats["elapsedMs"]["count"], 2);
}

#[test]
fn cache_warming_counts_towards_turn_cost_but_does_not_shorten_a_break() {
    let sessions = fixture_sessions();
    let (session, normalized, mut analysis) = sessions
        .iter()
        .find_map(|session| {
            let (normalized, analysis) = analyse(session.source_locator(), CONFIG).ok()?;
            (analysis.model_calls.len() >= 3).then_some((session, normalized, analysis))
        })
        .unwrap();
    analysis.model_calls.truncate(3);
    analysis.context_items.clear();
    analysis.compactions.clear();
    analysis.turns.clear();
    for (i, call) in analysis.model_calls.iter_mut().enumerate() {
        call.stop_reason = Some("stop".into());
        call.usage.cache_write = Some(0);
        call.usage.cache_write_1h = None;
        call.timing.recorded_at_ms = Some([0, 590_000, 600_000][i]);
        call.timing.started_at_ms = None;
        call.cost_assessment.amount = Some([1.0, 0.01, 2.0][i]);
        if i == 1 {
            call.stop_reason = Some("cache-warm".into());
            continue;
        }
        analysis.turns.push(
            crate::domain::RecordedTurn {
                first_call: i + 1,
                last_call: i + 1,
                prompt_is_typed: false,
                prompt_item_id: None,
                starter: Some("user".into()),
                prompt: None,
                duration_ms: Some(1000),
                duration_estimated: true,
                status: Some(crate::domain::TurnStatus::Completed),
                combined_calls: false,
            }
            .into(),
        );
    }
    let turns = turn_summaries(&analysis, &report_turns(&analysis));
    assert_eq!(turns.len(), 2);
    assert_eq!(turns[0].usd, Some(1.01));
    assert_eq!(turns[1].break_seconds, Some(600));
    let stats = serde_json::to_value(super::statistics::user_turn_stats(&analysis)).unwrap();
    assert_eq!(stats["elapsedMs"]["count"], 2);
    assert_eq!(stats["calls"]["average"], 1.5);
    analysis.model_calls[2].reported_prompt_tokens = Some(100_000);
    analysis.model_calls[2].usage.cache_write = Some(90_000);
    let rewrites = super::figures::rewrites(&analysis);
    assert_eq!(rewrites.calls, 1);
    assert_eq!(rewrites.after_expiry, 0);
    let report = session_report(session, &normalized, &analysis, &Thresholds::default(), 10);
    let json = serde_json::to_value(report).unwrap();
    assert_eq!(
        json["cacheWarmingCalls"],
        serde_json::json!({"calls":1,"usd":0.01})
    );
}

#[test]
fn session_turn_rows_use_report_bounds_costs_and_break_threshold() {
    let sessions = fixture_sessions();
    let (session, normalized, mut analysis) = sessions
        .iter()
        .find_map(|session| {
            let (normalized, analysis) = analyse(session.source_locator(), CONFIG).ok()?;
            (analysis.model_calls.len() >= 4).then_some((session, normalized, analysis))
        })
        .unwrap();
    analysis.model_calls.truncate(4);
    analysis.context_items.clear();
    analysis.turns.clear();
    for (i, call) in analysis.model_calls.iter_mut().enumerate() {
        call.stop_reason = Some("compaction-call".into());
        call.cost_assessment.amount = [Some(1.123456), None, Some(3.0), Some(3.0)][i];
        call.reported_prompt_tokens = Some(100 + i as u64);
        call.timing.recorded_at_ms = Some([0, 300_000, 601_000, 9_241_000][i]);
        call.timing.started_at_ms = None;
        analysis.turns.push(
            crate::domain::RecordedTurn {
                prompt_is_typed: false,
                prompt_item_id: None,
                first_call: i + 1,
                last_call: i + 1,
                starter: None,
                prompt: None,
                duration_ms: None,
                duration_estimated: false,
                status: None,
                combined_calls: false,
            }
            .into(),
        );
    }
    let rows = serde_json::to_value(super::turns::rows(session, &normalized, &analysis)).unwrap();
    assert_eq!(rows.as_array().unwrap().len(), 4);
    assert!(rows[0]["breakSeconds"].is_null());
    assert!(rows[1]["breakSeconds"].is_null());
    assert_eq!(rows[2]["breakSeconds"], 301);
    assert_eq!(rows[3]["breakSeconds"], 8640);
    assert_eq!(rows[0]["usd"], 1.1235);
    assert!(rows[1]["usd"].is_null());
    assert_eq!(rows[3]["turn"], 4);
    assert_eq!(rows[3]["firstPromptTokens"], 103);
    assert_eq!(rows[3]["starter"], "compaction");
}

#[test]
fn bb_system_turn_is_not_a_user_turn() {
    let mut checked = false;
    for session in fixture_sessions() {
        let (_, mut analysis) = analyse(session.source_locator(), CONFIG).unwrap();
        if user_turns(&analysis).iter().copied().max().unwrap_or(0) < 2 {
            continue;
        }
        let mut first = true;
        for item in &mut analysis.context_items {
            if item.kind != "userMessage" || inherited(item) {
                continue;
            }
            if first {
                first = false;
                continue;
            }
            item.metadata.insert("sentBy".into(), "harness".into());
            item.metadata
                .insert("turnStarter".into(), "bbSystem".into());
        }
        assert_eq!(user_turns(&analysis).iter().copied().max(), Some(1));
        checked = true;
        break;
    }
    assert!(checked);
}
