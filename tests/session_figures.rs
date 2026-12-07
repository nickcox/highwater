use serde_json::Value;
use std::{
    io::{BufRead, BufReader, Read, Write},
    net::TcpStream,
    path::Path,
    process::{Child, Command, Stdio},
    thread,
    time::{Duration, Instant},
};

const NO_SESSION_FIGURES: &str = "HIGHWATER_NO_SESSION_FIGURES";

struct Server {
    child: Child,
    address: String,
}

impl Server {
    fn start(root: &Path, flags: &[&str], setting: Option<&str>) -> Self {
        let mut command = Command::new(env!("CARGO_BIN_EXE_highwater"));
        command
            .args(["serve", "--port", "0", "--session-root"])
            .arg(root)
            .args(flags)
            .stdout(Stdio::piped());
        if let Some(setting) = setting {
            command.env(NO_SESSION_FIGURES, setting);
        } else {
            command.env_remove(NO_SESSION_FIGURES);
        }
        let child = command.spawn().expect("start Highwater");
        let mut server = Self {
            child,
            address: String::new(),
        };
        let stdout = BufReader::new(server.child.stdout.take().expect("server stdout"));
        server.address = stdout
            .lines()
            .find_map(|line| {
                line.expect("startup output")
                    .strip_prefix("Listening on http://")
                    .map(str::to_owned)
            })
            .expect("listening address");
        server
    }

    fn session(&self) -> Value {
        let mut stream = TcpStream::connect(&self.address).expect("connect to Highwater");
        stream
            .set_read_timeout(Some(Duration::from_secs(5)))
            .expect("read timeout");
        write!(
            stream,
            "GET /api/sessions HTTP/1.1\r\nHost: {}\r\nConnection: close\r\n\r\n",
            self.address
        )
        .expect("catalogue request");
        let mut response = String::new();
        stream
            .read_to_string(&mut response)
            .expect("catalogue response");
        let (headers, body) = response.split_once("\r\n\r\n").expect("HTTP response");
        assert!(headers.starts_with("HTTP/1.1 200 "), "{headers}");
        let catalogue: Value = serde_json::from_str(body).expect("catalogue JSON");
        let sessions = catalogue["sessions"].as_array().expect("sessions");
        assert_eq!(sessions.len(), 1);
        sessions[0].clone()
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

#[test]
fn no_session_figures_keeps_catalogue_fields_absent() {
    let root = tempfile::tempdir().expect("temporary session root");
    std::fs::write(
        root.path().join("copilot-economics.jsonl"),
        include_bytes!("../fixtures/pi/copilot-economics.jsonl"),
    )
    .expect("Pi session fixture");

    // The same file must produce both figures when the setting is unset or false.
    for setting in [None, Some(""), Some("OFF")] {
        let enabled = Server::start(root.path(), &[], setting);
        let deadline = Instant::now() + Duration::from_secs(5);
        loop {
            let session = enabled.session();
            if session["total"].is_object() && session["calls"].is_object() {
                break;
            }
            assert!(
                Instant::now() < deadline,
                "session figures were not published with {setting:?}"
            );
            thread::sleep(Duration::from_millis(20));
        }
    }

    let disabled = [
        Server::start(root.path(), &["--no-session-figures"], Some("0")),
        Server::start(root.path(), &[], Some("1")),
        Server::start(root.path(), &[], Some("true")),
    ];
    let deadline = Instant::now() + Duration::from_secs(1);
    loop {
        for server in &disabled {
            let session = server.session();
            assert!(session.get("total").is_none());
            assert!(session.get("calls").is_none());
        }
        if Instant::now() >= deadline {
            break;
        }
        thread::sleep(Duration::from_millis(20));
    }
}
