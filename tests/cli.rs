mod common;

use std::{
    net::TcpListener,
    path::Path,
    process::{Command, Stdio},
};

fn cli(home: &Path) -> Command {
    let mut command = Command::new(env!("CARGO_BIN_EXE_highwater"));
    command.envs([
        ("HOME", home),
        ("USERPROFILE", home),
        ("APPDATA", home),
        ("XDG_CONFIG_HOME", home),
        ("XDG_DATA_HOME", home),
        ("PI_CODING_AGENT_DIR", home),
        ("PI_CODING_AGENT_SESSION_DIR", home),
        ("BB_PI_BRIDGE_SESSION_DIR", home),
        ("CLAUDE_CONFIG_DIR", home),
        ("CODEX_HOME", home),
        ("COPILOT_HOME", home),
    ]);
    command.env_remove("HIGHWATER_PROJECTS_FILE");
    command.env_remove("HIGHWATER_SESSION_CACHE");
    command
}

#[test]
fn session_turns_labels_bb_system_in_text_only() {
    let home = tempfile::tempdir().unwrap();
    std::fs::write(
        home.path().join("bb-only.jsonl"),
        include_bytes!("../fixtures/typed-prompts/pi/bb-only.jsonl"),
    )
    .unwrap();
    let run = |args: &[&str]| {
        let output = cli(home.path())
            .args(args)
            .arg("--no-default-sources")
            .arg("--pi-root")
            .arg(home.path())
            .output()
            .unwrap();
        assert!(
            output.status.success(),
            "{}",
            String::from_utf8_lossy(&output.stderr)
        );
        String::from_utf8(output.stdout).unwrap()
    };
    let list: serde_json::Value =
        serde_json::from_str(&run(&["session", "list", "--all", "--json"])).unwrap();
    let reference = list["sessions"][0]["reference"].as_str().unwrap();
    let text = run(&["session", "turns", reference]);
    assert!(text.contains("[bb system message]"));
    assert!(!text.contains("[bbSystem]"));
    let json: serde_json::Value =
        serde_json::from_str(&run(&["session", "turns", reference, "--json"])).unwrap();
    assert_eq!(json["turns"][0]["starter"], "bbSystem");
}

#[test]
fn report_includes_the_line_and_cause_of_invalid_json() {
    let home = tempfile::tempdir().unwrap();
    std::fs::write(
        home.path().join("damaged.jsonl"),
        concat!(include_str!("../fixtures/pi/simple.jsonl"), "!\n"),
    )
    .unwrap();
    let output = cli(home.path())
        .args(["report", "--all", "--no-default-sources", "--pi-root"])
        .arg(home.path())
        .output()
        .unwrap();
    let report = String::from_utf8(output.stdout).unwrap();
    assert!(
        report.contains("invalid JSON on line 6: expected value"),
        "{report}"
    );
}

#[test]
fn report_show_commands_work_with_custom_and_default_sources() {
    let home = tempfile::tempdir().unwrap();
    let root = home.path().join("Pi's sessions");
    let unrelated = home.path().join("unrelated");
    std::fs::create_dir(&unrelated).unwrap();
    std::fs::create_dir(&root).unwrap();
    for file in std::fs::read_dir("fixtures/pi").unwrap() {
        let file = file.unwrap();
        std::fs::copy(file.path(), root.join(file.file_name())).unwrap();
    }
    for custom in [true, false] {
        let command = || {
            let mut cmd = cli(home.path());
            if !custom {
                cmd.env("PI_CODING_AGENT_SESSION_DIR", &root);
            }
            cmd
        };
        let mut report = command();
        report.args(["report", "--all", "--last", "40", "--harness", "pi"]);
        if custom {
            report
                .args(["--no-default-sources", "--pi-root"])
                .arg(&unrelated)
                .arg("--pi-root")
                .arg(&root);
        }
        let output = report.output().unwrap();
        assert!(output.status.success(), "{output:?}");
        let text = String::from_utf8(output.stdout).unwrap();
        let suggestion = text
            .lines()
            .find_map(|line| line.trim().strip_prefix("highwater session show "))
            .unwrap();
        let (reference, rest) = suggestion.split_once(" '").unwrap();
        let (item, options) = rest.split_once('\'').unwrap();
        let mut show = command();
        show.args(["session", "show", reference, item]);
        if custom {
            let path = options
                .strip_prefix(" --no-default-sources --pi-root '")
                .unwrap()
                .strip_suffix('\'')
                .unwrap();
            let apostrophe = if cfg!(windows) { "''" } else { "'\\''" };
            assert!(path.contains(&format!("Pi{apostrophe}s sessions")));
            let path = path.replace(apostrophe, "'");
            assert_eq!(Path::new(&path), root);
            show.args(["--no-default-sources", "--pi-root", &path]);
        } else {
            assert_eq!(options, "");
        }
        let shown = show.args(["--max-tokens", "1"]).output().unwrap();
        assert!(shown.status.success(), "{shown:?}");
        assert!(String::from_utf8_lossy(&shown.stdout).contains("continue with --offset 4"));
    }
}

#[test]
fn report_does_not_suggest_showing_unrecorded_context() {
    let home = tempfile::tempdir().unwrap();
    let root = "fixtures/claude-code/projects";
    let mut report = cli(home.path());
    report.args([
        "report",
        "--all",
        "--last",
        "40",
        "--no-default-sources",
        "--claude-root",
        root,
    ]);
    let output = report.output().unwrap();
    assert!(output.status.success());
    let text = String::from_utf8(output.stdout).unwrap();
    assert!(text.contains("Unrecorded request context"));
    assert!(!text
        .lines()
        .any(|line| line.contains("session show") && line.contains("unrecorded-context:")));
    let json = report.arg("--json").output().unwrap();
    assert!(json.status.success());
    let report: serde_json::Value = serde_json::from_slice(&json.stdout).unwrap();
    let fixed = &report["acrossSessions"][0];
    assert_eq!(fixed["pattern"], "fixedOverhead");
    assert_eq!(
        fixed["items"],
        serde_json::json!([
            {"ref": "claude-code-03c42de475cc", "itemId": "unrecorded-context:4"},
            {"ref": "claude-code-c5bfcd4f56fa", "itemId": "claude-code:attachment:s8-e1"},
            {"ref": "claude-code-c5bfcd4f56fa", "itemId": "claude-code:meta:s8-m1"}
        ])
    );
    let reference = fixed["items"][1]["ref"].as_str().unwrap();
    let item = fixed["items"][1]["itemId"].as_str().unwrap();
    let suggestion = format!(
        "highwater session show {reference} '{item}' --no-default-sources --claude-root '{root}'"
    );
    assert!(text.lines().any(|line| line.trim() == suggestion));
    let shown = cli(home.path())
        .args([
            "session",
            "show",
            reference,
            item,
            "--no-default-sources",
            "--claude-root",
            root,
        ])
        .output()
        .unwrap();
    assert!(shown.status.success(), "{shown:?}");
    assert!(String::from_utf8_lossy(&shown.stdout).contains("Primary working directory"));
}

#[test]
fn session_pages_require_positive_sizes() {
    let home = tempfile::tempdir().unwrap();
    std::fs::copy("fixtures/pi/simple.jsonl", home.path().join("simple.jsonl")).unwrap();
    let run = |args: &[&str]| {
        cli(home.path())
            .args(args)
            .args(["--no-default-sources", "--pi-root"])
            .arg(home.path())
            .output()
            .unwrap()
    };
    let list: serde_json::Value =
        serde_json::from_slice(&run(&["session", "list", "--all", "--json"]).stdout).unwrap();
    let reference = list["sessions"][0]["reference"].as_str().unwrap();
    for args in [
        vec!["session", "turns", reference, "--limit", "0"],
        vec!["session", "show", reference, "item", "--max-tokens", "0"],
    ] {
        let output = run(&args);
        assert!(!output.status.success());
        let error = String::from_utf8_lossy(&output.stderr);
        assert!(error.contains(args[args.len() - 2]));
        assert!(error.contains("must be at least 1"), "{error}");
    }
    let page = run(&["session", "turns", reference, "--limit", "1"]);
    assert!(page.status.success());
    assert!(String::from_utf8_lossy(&page.stdout).contains("--offset 1"));
}

#[test]
fn missing_source_names_the_option_and_path() {
    let home = tempfile::tempdir().unwrap();
    let missing = home.path().join("missing-projects");
    let output = cli(home.path())
        .args([
            "serve",
            "--port",
            "0",
            "--no-session-cache",
            "--claude-root",
        ])
        .arg(&missing)
        .output()
        .unwrap();
    assert!(!output.status.success());
    assert_eq!(
        String::from_utf8_lossy(&output.stderr).trim_end(),
        format!(
            "--claude-root {}: folder does not exist. Check the path and try again.",
            missing.display()
        )
    );
    assert!(output.stdout.is_empty());
}

#[test]
fn occupied_port_is_reported_before_discovery() {
    let home = tempfile::tempdir().unwrap();
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let port = listener.local_addr().unwrap().port();
    let output = cli(home.path())
        .args([
            "serve",
            "--port",
            &port.to_string(),
            "--no-session-cache",
            "--claude-root",
        ])
        .arg(home.path().join("missing-projects"))
        .output()
        .unwrap();
    assert!(!output.status.success());
    assert_eq!(
        String::from_utf8_lossy(&output.stderr).trim_end(),
        format!("Port {port} is already in use. Is Highwater already running? Use --port to choose another.")
    );
    assert!(output.stdout.is_empty());
}

#[test]
fn lazy_opencode_accepts_an_explicit_database_alone_but_does_not_create_one() {
    let home = tempfile::tempdir().unwrap();
    let database = home.path().join("example.db");
    let serve = || {
        let mut command = cli(home.path());
        command
            .args([
                "serve",
                "--port",
                "0",
                "--lazy-discovery",
                "--no-default-sources",
                "--no-session-figures",
                "--opencode-db",
            ])
            .arg(&database);
        command
    };
    let missing = serve().output().unwrap();
    assert!(!missing.status.success());
    assert!(!database.exists());
    common::seed_legacy_opencode(&rusqlite::Connection::open(&database).unwrap());
    let mut child = serve().stdout(Stdio::piped()).spawn().unwrap();
    let lines = common::startup_lines(child.stdout.take().unwrap());
    let _ = child.kill();
    let _ = child.wait();
    let lines = lines.unwrap();
    assert!(lines
        .iter()
        .any(|line| line == "Highwater capability: lazy-opencode-v1"));
    assert!(lines.last().unwrap().starts_with(common::LISTENING_PREFIX));
}

#[test]
fn empty_discovery_explains_the_locations_in_serve_report_and_list() {
    let home = tempfile::tempdir().unwrap();
    let mut child = cli(home.path())
        .args(["serve", "--port", "0", "--no-session-cache"])
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let lines = common::startup_lines(child.stdout.take().unwrap());
    let _ = child.kill();
    let _ = child.wait();
    let lines = lines.expect("server startup output");
    assert_eq!(lines.first().unwrap(), "Discovered 0 sessions");
    assert!(lines
        .last()
        .unwrap()
        .starts_with("Listening on http://127.0.0.1:"));
    let block = lines[1..lines.len() - 1].join("\n");
    for expected in [
        "No local sessions found. Locations checked:",
        "--pi-root",
        "--opencode-db",
        "--claude-root",
        "--vscode-user-dir",
        "--codex-home",
        "--copilot-home",
        "/#run",
    ] {
        assert!(block.contains(expected), "missing {expected} in {block}");
    }
    assert!(block.contains(&home.path().display().to_string()));
    for args in [
        &["report", "--all", "--json"][..],
        &["session", "list", "--all", "--json"],
    ] {
        let output = cli(home.path()).args(args).output().unwrap();
        assert!(output.status.success());
        assert_eq!(String::from_utf8_lossy(&output.stderr).trim_end(), block);
        let json: serde_json::Value = serde_json::from_slice(&output.stdout).unwrap();
        assert_eq!(json["sessions"], serde_json::json!([]));
    }
}

#[test]
fn report_accepts_each_session_once_in_argument_order() {
    let home = tempfile::tempdir().unwrap();
    let run = |args: &[&str]| {
        cli(home.path())
            .args(args)
            .args([
                "--no-default-sources",
                "--claude-root",
                "fixtures/claude-code/projects",
            ])
            .output()
            .unwrap()
    };
    let json = |args: &[&str]| {
        let output = run(args);
        assert!(output.status.success(), "{output:?}");
        serde_json::from_slice::<serde_json::Value>(&output.stdout).unwrap()
    };
    let list = json(&["session", "list", "--all", "--json"]);
    let first = list["sessions"][1]["reference"].as_str().unwrap();
    let second = list["sessions"][0]["reference"].as_str().unwrap();
    let single = json(&["report", "--json", first]);
    assert_eq!(single["sessions"].as_array().unwrap().len(), 1);
    assert_eq!(single["sessions"][0]["ref"], first);
    let distinct = json(&["report", "--json", first, second]);
    assert_eq!(distinct["sessions"].as_array().unwrap().len(), 2);
    assert_eq!(distinct["sessions"][0]["ref"], first);
    assert_eq!(distinct["sessions"][1]["ref"], second);
    for args in [
        vec!["report", first, second, first],
        vec!["report", "--json", first, first, first],
    ] {
        let output = run(&args);
        assert!(!output.status.success(), "accepted {args:?}");
        assert!(output.stdout.is_empty());
        assert!(String::from_utf8_lossy(&output.stderr)
            .contains(&format!("duplicate session reference: {first}")));
    }
}

#[test]
fn commands_reject_ambiguous_session_references_and_explain_how_to_choose() {
    let home = tempfile::tempdir().unwrap();
    let root = home.path().canonicalize().unwrap();
    for (option, locations, paths, kind) in [
        {
            let locations = [root.join("first"), root.join("second")];
            let paths = locations.each_ref().map(|dir| {
                std::fs::create_dir(dir).unwrap();
                let path = dir.join("tools.jsonl");
                std::fs::write(&path, include_str!("../fixtures/pi/tools.jsonl")).unwrap();
                path
            });
            ("--pi-root", locations, paths, "source folder")
        },
        {
            let paths = [root.join("first.db"), root.join("second.db")];
            for path in &paths {
                let db = rusqlite::Connection::open(path).unwrap();
                common::seed_legacy_opencode(&db);
            }
            ("--opencode-db", paths.clone(), paths, "database")
        },
    ] {
        let single = cli(&root)
            .args([
                "session",
                "list",
                "--all",
                "--json",
                "--no-default-sources",
                option,
            ])
            .arg(&locations[0])
            .output()
            .unwrap();
        assert!(
            single.status.success(),
            "{}",
            String::from_utf8_lossy(&single.stderr)
        );
        let list: serde_json::Value = serde_json::from_slice(&single.stdout).unwrap();
        let reference = list["sessions"][0]["reference"].as_str().unwrap();
        for args in [
            vec!["report", reference, "--json"],
            vec!["session", "show", reference, "item"],
            vec!["session", "turns", reference],
        ] {
            let output = cli(&root)
                .args(args)
                .args(["--no-default-sources", option])
                .arg(&locations[0])
                .arg(option)
                .arg(&locations[1])
                .output()
                .unwrap();
            assert!(!output.status.success());
            assert!(output.stdout.is_empty());
            assert_eq!(String::from_utf8_lossy(&output.stderr).trim_end(), format!(
                "More than one session has the reference {reference}:\n  {}\n  {}\nTo choose one, use {option} with only its {kind} and add --no-default-sources.",
                paths[0].display(), paths[1].display(),
            ));
        }
        let chosen = cli(&root)
            .args([
                "report",
                reference,
                "--json",
                "--no-default-sources",
                option,
            ])
            .arg(&locations[1])
            .output()
            .unwrap();
        assert!(
            chosen.status.success(),
            "{}",
            String::from_utf8_lossy(&chosen.stderr)
        );
        let report: serde_json::Value = serde_json::from_slice(&chosen.stdout).unwrap();
        assert_eq!(report["sessions"][0]["ref"], reference);
    }
}

#[test]
fn ambiguous_references_in_one_source_folder_explain_what_can_be_done() {
    let home = tempfile::tempdir().unwrap();
    let root = home.path().canonicalize().unwrap();
    for (option, fixture, can_narrow) in [
        (
            "--pi-root",
            include_str!("../fixtures/pi/tools.jsonl"),
            true,
        ),
        (
            "--claude-root",
            include_str!("../fixtures/claude-code/projects/-synthetic-project/simple.jsonl"),
            false,
        ),
    ] {
        let source = root.join(&option[2..]);
        let folders = [source.join("-first"), source.join("-second")];
        std::fs::create_dir_all(&folders[0]).unwrap();
        let first = folders[0].join("copy.jsonl");
        std::fs::write(&first, fixture).unwrap();
        let list = cli(&root)
            .args([
                "session",
                "list",
                "--all",
                "--json",
                "--no-default-sources",
                option,
            ])
            .arg(&source)
            .output()
            .unwrap();
        assert!(
            list.status.success(),
            "{}",
            String::from_utf8_lossy(&list.stderr)
        );
        let list: serde_json::Value = serde_json::from_slice(&list.stdout).unwrap();
        let reference = list["sessions"][0]["reference"].as_str().unwrap();
        std::fs::create_dir_all(&folders[1]).unwrap();
        let second = folders[1].join("copy.jsonl");
        std::fs::write(&second, fixture).unwrap();
        let run = |folder: &Path| {
            cli(&root)
                .args(["report", reference, "--no-default-sources", option])
                .arg(folder)
                .output()
                .unwrap()
        };
        let output = run(&source);
        assert!(!output.status.success());
        let error = String::from_utf8_lossy(&output.stderr);
        for expected in [
            format!("same configured folder: {}", source.display()),
            first.display().to_string(),
            second.display().to_string(),
            "Move or remove".into(),
        ] {
            assert!(error.contains(&expected), "{error}");
        }
        assert_eq!(error.contains(option), can_narrow, "{error}");
        if can_narrow {
            assert!(run(&folders[0]).status.success());
        } else {
            std::fs::rename(&second, root.join("backup.jsonl")).unwrap();
            assert!(run(&source).status.success());
        }
    }
}

#[test]
fn invalid_report_harness_and_date_explain_valid_inputs() {
    let home = tempfile::tempdir().unwrap();
    let harness = cli(home.path())
        .args(["report", "--harness", "claude"])
        .output()
        .unwrap();
    assert!(!harness.status.success());
    assert_eq!(
        String::from_utf8_lossy(&harness.stderr).trim_end(),
        "--harness claude: unknown agent. Choose from pi, opencode, claude-code, codex, copilot, vscode-copilot."
    );
    let since = cli(home.path())
        .args(["report", "--since", "2026/01/01"])
        .output()
        .unwrap();
    assert!(!since.status.success());
    let stderr = String::from_utf8_lossy(&since.stderr);
    assert!(stderr.contains("2026/01/01"));
    assert!(stderr.contains("--since"));
    assert!(stderr.contains("expected YYYY-MM-DD"));
}

#[test]
fn command_help_names_the_viewer_options_and_uses_session_show() {
    let home = tempfile::tempdir().unwrap();
    let help = |args: &[&str]| {
        let output = cli(home.path()).args(args).arg("--help").output().unwrap();
        assert!(output.status.success());
        String::from_utf8(output.stdout).unwrap()
    };
    assert!(help(&[]).contains("highwater serve --help"));
    let serve = help(&["serve"]);
    for text in [
        "--latest",
        "HIGHWATER_LATEST",
        "--port",
        "[possible values: auto, strict, heuristic, off]",
        "typed prompts for search",
        "turn off prompt search",
        "--pi-root",
    ] {
        assert!(serve.contains(text), "Missing {text}");
    }
    assert!(!serve.contains("--perf-diagnostics"));
    assert!(!serve.contains("--session-root"));
    assert!(help(&["session", "list"]).contains("first prompt"));
    assert!(help(&["session", "turns"]).contains("most model calls"));
    assert!(!cli(home.path())
        .args(["show", "--help"])
        .output()
        .unwrap()
        .status
        .success());
    assert!(help(&["session", "show"]).contains("context item's text"));
}

fn listed_harnesses(home: &Path, args: &[&str]) -> Vec<String> {
    let output = cli(home)
        .env(
            "CLAUDE_CONFIG_DIR",
            Path::new("fixtures/claude-code").canonicalize().unwrap(),
        )
        .args(["session", "list", "--all", "--json"])
        .args(args)
        .output()
        .unwrap();
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    let listing: serde_json::Value = serde_json::from_slice(&output.stdout).unwrap();
    let mut names: Vec<_> = listing["sessions"]
        .as_array()
        .unwrap()
        .iter()
        .map(|row| row["harness"].as_str().unwrap().to_owned())
        .collect();
    names.sort();
    names.dedup();
    names
}

#[test]
fn pi_root_keeps_other_defaults_unless_disabled() {
    let home = tempfile::tempdir().unwrap();
    assert_eq!(listed_harnesses(home.path(), &[]), ["claude-code"]);
    assert_eq!(
        listed_harnesses(home.path(), &["--pi-root", "fixtures/pi"]),
        ["claude-code", "pi"]
    );
    assert_eq!(
        listed_harnesses(
            home.path(),
            &["--pi-root", "fixtures/pi", "--no-default-sources"]
        ),
        ["pi"]
    );
}

#[test]
fn session_root_is_an_unknown_option() {
    let home = tempfile::tempdir().unwrap();
    for command in [
        &["--session-root", "A"][..],
        &["serve", "--session-root=A"],
        &["report", "--session-root", "A"],
        &["session", "list", "--session-root=A"],
        &["session", "turns", "--session-root", "A"],
        &["session", "show", "--session-root=A"],
    ] {
        let output = cli(home.path())
            .args(command)
            .arg("--help")
            .output()
            .unwrap();
        assert_eq!(output.status.code(), Some(2), "{command:?}");
        let error = String::from_utf8_lossy(&output.stderr);
        assert!(output.stdout.is_empty());
        for expected in [
            "unexpected argument '--session-root'",
            "--pi-root A --no-default-sources",
            "single non-Pi",
            "non-Pi --harness",
            "README",
        ] {
            assert!(error.contains(expected), "{command:?}: {error}");
        }
        assert!(!error.contains("--session-cache"), "{error}");
    }
}

#[test]
fn unrelated_unknown_options_keep_clap_diagnostics() {
    let home = tempfile::tempdir().unwrap();
    let output = cli(home.path())
        .args(["serve", "--session-cach", "--help"])
        .output()
        .unwrap();
    assert_eq!(output.status.code(), Some(2));
    assert!(output.stdout.is_empty());
    let error = String::from_utf8_lossy(&output.stderr);
    assert!(error.contains("unexpected argument '--session-cach'"));
    assert!(error.contains("'--session-cache'"));
    assert!(!error.contains("--session-root"));
}

#[test]
fn scoped_listing_uses_explicit_pi_roots_or_the_selected_agents_defaults() {
    let home = tempfile::tempdir().unwrap();
    assert_eq!(
        listed_harnesses(
            home.path(),
            &[
                "--harness",
                "pi",
                "--pi-root",
                "fixtures/pi",
                "--no-default-sources"
            ]
        ),
        ["pi"]
    );
    assert_eq!(
        listed_harnesses(home.path(), &["--harness", "claude-code"]),
        ["claude-code"]
    );
}

#[test]
fn vscode_accepts_the_user_folder_or_its_parent() {
    let home = tempfile::tempdir().unwrap();
    for root in ["fixtures/vscode-copilot", "fixtures/vscode-copilot/User"] {
        assert_eq!(
            listed_harnesses(
                home.path(),
                &["--no-default-sources", "--vscode-user-dir", root]
            ),
            ["vscode-copilot"]
        );
    }
}
