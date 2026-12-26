use super::*;
use clap::Parser;

#[test]
fn both_server_forms_accept_the_option() {
    for args in [vec!["highwater"], vec!["highwater", "serve"]] {
        let cli = crate::Cli::try_parse_from(args.into_iter().chain([
            "--projects-file",
            "custom.json",
            "--port",
            "0",
        ]))
        .unwrap();
        let options = match cli.command {
            None => cli.serve,
            Some(crate::Command::Serve(options)) => options,
            _ => panic!("expected server"),
        };
        assert_eq!(options.projects_file, Some("custom.json".into()));
        assert_eq!(options.port, 0);
    }
}

#[test]
fn platform_paths_and_precedence() {
    for platform in ["linux", "macos", "windows"] {
        let select = |cli, variable, xdg: Option<&str>| {
            select_file(
                cli,
                variable,
                platform,
                Some(Path::new("/home/fern")),
                xdg.map(Into::into),
                Some(r"D:\Profiles\Fern\Roaming".into()),
            )
        };
        for (cli, variable, expected) in [
            (Some("cli"), None, "cli"),
            (None, Some("env"), "env"),
            (Some("cli"), Some("env"), "cli"),
        ] {
            assert_eq!(
                select(cli.map(Into::into), variable.map(Into::into), Some("/xdg")),
                Some((expected.into(), true))
            );
        }
        for xdg in [None, Some("relative"), Some("/xdg")] {
            let base = match (platform, xdg) {
                ("windows", _) => r"D:\Profiles\Fern\Roaming",
                (_, Some("/xdg")) => "/xdg",
                _ => "/home/fern/.config",
            };
            assert_eq!(
                select(None, None, xdg),
                Some((
                    PathBuf::from(base).join("highwater").join("projects.json"),
                    false
                ))
            );
        }
    }
    assert_eq!(select_file(None, None, "windows", None, None, None), None);
}

#[cfg(unix)]
#[test]
fn non_utf8_home_preserves_config_path_without_lossy_matches() {
    use std::{ffi::OsString, os::unix::ffi::OsStringExt};
    let home = PathBuf::from(OsString::from_vec(b"/home/fern\xff".to_vec()));
    assert_eq!(
        select_file(None, None, "linux", Some(&home), None, None),
        Some((home.join(".config/highwater/projects.json"), false))
    );
    let projects = Projects::configured(None, "linux", Some(home), |_| panic!());
    assert_eq!(
        projects.resolve(
            Harness::Pi,
            Some("/home/fern\u{fffd}/Documents/Codex/date/unit")
        ),
        Some("unit")
    );
}

#[test]
fn bundled_layouts_are_anchored_and_platform_specific() {
    let platforms = [
        ("macos", "/Users/Fern", "/private/var/folders/ab/cd/T/unit"),
        ("linux", "/home/fern", "/tmp/unit"),
        (
            "windows",
            r"D:\Users\Fern",
            r"D:\Users\Fern\AppData\Local\Temp\unit",
        ),
    ];
    for (platform, home, temp) in platforms {
        let projects = Projects::configured(None, platform, Some(home.into()), |_| panic!());
        let check = |path: &str, expected| {
            let path = path.replace('~', home);
            let path = if platform == "windows" && path.starts_with('D') {
                path.replace('/', "\\")
            } else {
                path
            };
            assert_eq!(
                projects.resolve(Harness::Pi, Some(&path)),
                expected,
                "{platform}: {path}"
            );
        };
        for prefix in ["~/Documents/Codex", "~/.copilot/chats"] {
            for component in ["2026-02-14", "not-a-date"] {
                check(&format!("{prefix}/{component}/unit"), None);
                check(&format!("{prefix}/{component}/unit/deep"), None);
                check(&format!("{prefix}/{component}"), Some(component));
            }
        }
        check(
            "~/.bb/plugins/environment-personal-workspace/host-data/workspaces/unit/deep",
            None,
        );
        check(
            "~/.bb/plugins/environment-personal-workspace/host-data/workspaces",
            Some("workspaces"),
        );
        for (_, _, path) in platforms {
            check(path, (path != temp).then_some("unit"));
        }
        check(&format!("{temp}/deep"), None);
        for path in [
            "~/src/tmp/unit",
            "~/src/2026-02-14/unit",
            "~/Documents/codex/date/unit",
            "~/Documents/Codex2/date/unit",
            "~/AppData/Local/Template/unit",
            "/private/var/folders/a/b/C/unit",
            "/etc/unit",
            "/elsewhere/Documents/Codex/date/unit",
            "~/.bb/plugins/other/host-data/workspaces/unit",
        ] {
            check(path, Some("unit"));
        }
        check("~/src/9af021", Some("9af021"));
    }
}

#[test]
fn user_mappings_come_before_bundled_exclusions() {
    let dir = tempfile::tempdir().unwrap();
    let file = dir.path().join("projects.json");
    fs::write(
        &file,
        r#"{"mappings":[{"path":"~/Documents/Codex/*/atlas","project":"Atlas"}]}"#,
    )
    .unwrap();
    let projects = Projects::configured(
        Some((file, true)),
        "linux",
        Some("/home/fern".into()),
        |_| panic!(),
    );
    let resolve = |path| projects.resolve(Harness::Pi, Some(path));
    assert_eq!(
        resolve("/home/fern/Documents/Codex/day/atlas"),
        Some("Atlas")
    );
    assert_eq!(resolve("/home/fern/Documents/Codex/day/other"), None);
    assert_eq!(resolve("/tmp/unit"), None);
}

#[test]
fn picker_names_and_session_local_mappings() {
    let mut projects = Projects::parse(
        br#"{"mappings":[
        {"path":"~/src/atlas-api/scratch","project":null},
        {"path":"~/src/atlas-api","project":"Atlas"},
        {"path":"~/teams/*/api","project":"Atlas","agent":"pi"},
        {"path":"D:/code","project":"Atlas"}
    ]}"#,
    )
    .unwrap();
    projects.home = Some("/fern".into());
    let resolve = |path| projects.resolve(Harness::Pi, Some(path));
    assert_eq!(projects.resolve(Harness::Pi, None), None);
    for path in [
        "",
        r"/\\/",
        "/fern/src/atlas-api/scratch",
        "/fern/src/atlas-api/scratch/a/b",
    ] {
        assert_eq!(resolve(path), None);
    }
    for path in [
        r"D:\gone\Atlas\///",
        "/fern/notes/Atlas",
        "/fern/src/atlas-api",
        "/fern/src/atlas-api/scratchpad",
        "/fern/teams/red/api/src",
        r"D:\code\x",
    ] {
        assert_eq!(resolve(path), Some("Atlas"));
    }
    for path in [
        "/fern/teams/api",
        "/fern/teams//api",
        "/fern/teams/a/b/api",
        "/Fern/teams/a/api",
        "relative/fern/teams/a/api",
    ] {
        assert_eq!(resolve(path), Some("api"));
    }
    assert_eq!(
        projects.resolve(Harness::Codex, Some("/fern/teams/red/api")),
        Some("api")
    );
    assert_eq!(resolve("/fern/src/atlas-api2"), Some("atlas-api2"));
    assert_eq!(resolve("/fern/notes/atlas"), Some("atlas"));
    assert_eq!(resolve("/fern/notes/Atlas/tests"), Some("tests"));
    assert_eq!(resolve(r"D:\"), Some("D:"));
    projects.mappings.reverse();
    assert_eq!(
        projects.resolve(Harness::Pi, Some("/fern/src/atlas-api/scratch")),
        Some("Atlas")
    );
}

#[test]
fn invalid_files_are_ignored_in_full_and_warnings_are_generic() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("fictional.json");
    let load = |path: PathBuf, explicit, warning| {
        let mut messages = Vec::new();
        let config = Projects::configured(Some((path, explicit)), "linux", None, |s| {
            messages.push(s.to_owned())
        });
        assert_eq!(messages, if warning { vec![WARNING] } else { vec![] });
        assert_eq!(config.resolve(Harness::Pi, Some("/tmp/unit")), None);
    };
    load(path.clone(), false, false);
    assert!(!path.exists());
    load(path.clone(), true, true);
    load(dir.path().into(), false, true);
    #[cfg(unix)]
    {
        // Reading this device would succeed with zero bytes. Reject it before opening.
        let device = PathBuf::from("/dev/null");
        assert_eq!(
            read_config(device.clone()).unwrap_err().kind(),
            io::ErrorKind::InvalidInput
        );
        load(device, true, true);
        let link = dir.path().join("link.json");
        fs::write(&path, r#"  {"mappings":[]}"#).unwrap();
        std::os::unix::fs::symlink(&path, &link).unwrap();
        load(link, true, false);
    }
    for input in [
        "{",
        "{}",
        "[[],true]",
        r#"{"mappings":[["/foo","private-map"]],"disableDefaults":true}"#,
        r#"{"mappings":[{"path":"/tmp","project":"Fiction"},["/foo","private-map"]]}"#,
        r#"{"mappings":[],"mappings":[]}"#,
        r#"{"mappings":[{"path":"/foo","project":null,"project":"Fiction"}]}"#,
        r#"{"mappings":[],"extra":true}"#,
        r#"{"mappings":[{"path":"/x"}]}"#,
        r#"{"mappings":[{"path":"relative","project":null}]}"#,
        r#"{"mappings":[{"path":"/x","project":null,"agent":"unknown"}]}"#,
        r#"{"disableDefaults":true,"mappings":[{"path":"/tmp","project":"Fiction"},{"path":"/x","project":""}]}"#,
    ] {
        fs::write(&path, input).unwrap();
        load(path.clone(), false, true);
        assert_eq!(fs::read_to_string(&path).unwrap(), input);
    }
}

#[test]
fn restarting_changes_only_the_mapping_of_the_same_recorded_path() {
    let dir = tempfile::tempdir().unwrap();
    let file = dir.path().join("projects.json");
    for (input, group, other) in [
        (
            r#"{"mappings":[{"path":"/tmp/unit","project":"Atlas"}]}"#,
            Some("Atlas"),
            None,
        ),
        (
            r#"{"disableDefaults":true,"mappings":[]}"#,
            Some("unit"),
            Some("other"),
        ),
    ] {
        fs::write(&file, input).unwrap();
        let projects =
            Projects::configured(Some((file.clone(), true)), "linux", None, |_| panic!());
        assert_eq!(projects.resolve(Harness::Pi, Some("/tmp/unit")), group);
        assert_eq!(projects.resolve(Harness::Pi, Some("/tmp/other")), other);
        assert_eq!(fs::read_to_string(&file).unwrap(), input);
    }
}

#[test]
fn references_distinguish_missing_ambiguous_and_no_project() {
    let name = Some("Atlas");
    let id = reference(name);
    let none = reference(None);
    assert!(!id.contains("Atlas"));
    assert_ne!(id, reference(Some("atlas")));
    assert_ne!(none, reference(Some("No project")));
    let groups = [(id.as_str(), name), (none.as_str(), None)];
    assert_eq!(lookup(&reference(name), groups), Some(name));
    assert_eq!(lookup(&none, groups), Some(None));
    assert_eq!(lookup("gone", groups), None);
    assert_eq!(
        lookup(&id, [(id.as_str(), name), (id.as_str(), None)]),
        None
    );
}
