use rusqlite::Connection;

pub fn seed_legacy_opencode(db: &Connection) {
    db.execute_batch(include_str!("../../fixtures/opencode/legacy-schema.sql"))
        .unwrap();
    db.execute_batch(include_str!("../../fixtures/opencode/simple.sql"))
        .unwrap();
}
