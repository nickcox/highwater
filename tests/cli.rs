use std::{net::TcpListener, path::Path, process::Command};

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
    command.env_remove("HIGHWATER_SESSION_CACHE");
    command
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
fn invalid_report_harness_and_date_explain_valid_inputs() {
    let home = tempfile::tempdir().unwrap();
    let harness = cli(home.path())
        .args(["report", "--harness", "claude"])
        .output()
        .unwrap();
    assert!(!harness.status.success());
    assert_eq!(
        String::from_utf8_lossy(&harness.stderr).trim_end(),
        "--harness claude: unknown harness. Choose from pi, opencode, claude-code, codex, copilot, vscode-copilot."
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
        "--port",
        "auto, strict, heuristic or off",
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

fn listed_harnesses(home: &Path, args: &[&str], root: &Path) -> Vec<String> {
    let output = cli(home)
        .env(
            "CLAUDE_CONFIG_DIR",
            Path::new("fixtures/claude-code").canonicalize().unwrap(),
        )
        .args(["session", "list", "--all", "--json"])
        .args(args)
        .arg(root)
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
fn pi_root_overrides_pi_only_but_legacy_alias_suppresses_other_defaults() {
    let home = tempfile::tempdir().unwrap();
    let root = Path::new("fixtures/pi");
    assert_eq!(
        listed_harnesses(home.path(), &["--pi-root"], root),
        ["claude-code", "pi"]
    );
    assert_eq!(
        listed_harnesses(home.path(), &["--session-root"], root),
        ["pi"]
    );
    assert_eq!(
        listed_harnesses(home.path(), &["--no-default-sources", "--pi-root"], root),
        ["pi"]
    );
}

#[test]
fn vscode_accepts_the_user_folder_or_its_parent() {
    let home = tempfile::tempdir().unwrap();
    for root in ["fixtures/vscode-copilot", "fixtures/vscode-copilot/User"] {
        assert_eq!(
            listed_harnesses(
                home.path(),
                &["--no-default-sources", "--vscode-user-dir"],
                Path::new(root)
            ),
            ["vscode-copilot"]
        );
    }
}
