use rusqlite::Connection;
use std::{
    io::{BufRead, BufReader},
    process::ChildStdout,
    sync::mpsc::{self, RecvTimeoutError},
    time::Duration,
};

pub const LISTENING_PREFIX: &str = "Listening on http://";

pub fn startup_lines(stdout: ChildStdout) -> Result<Vec<String>, RecvTimeoutError> {
    let (send, receive) = mpsc::channel();
    std::thread::spawn(move || {
        let mut lines = Vec::new();
        for line in BufReader::new(stdout).lines() {
            let Ok(line) = line else { break };
            let listening = line.starts_with(LISTENING_PREFIX);
            lines.push(line);
            if listening {
                break;
            }
        }
        let _ = send.send(lines);
    });
    receive.recv_timeout(Duration::from_secs(10))
}

pub fn seed_legacy_opencode(db: &Connection) {
    db.execute_batch(include_str!("../../fixtures/opencode/legacy-schema.sql"))
        .unwrap();
    db.execute_batch(include_str!("../../fixtures/opencode/simple.sql"))
        .unwrap();
}
