use super::*;
use crate::statistics::{CallSubtotal, Daily};
use chrono::NaiveDate;

const STATISTICS_VERSION: u32 = 2;
const PROMPT_COUNT_VERSION: u32 = 1;

// A single replacement covers both independent sets, including their availability.
// Keep this optional table out of normal startup and figures schema checks.
const CREATE: &str = "CREATE TABLE IF NOT EXISTS daily (
    reference TEXT PRIMARY KEY, identity BLOB NOT NULL, version TEXT NOT NULL,
    calendar TEXT NOT NULL, data BLOB NOT NULL, checksum BLOB NOT NULL
)";

type Payload = (
    Option<Vec<CallSubtotal>>,
    Option<Vec<(Option<NaiveDate>, u64)>>,
);

fn checksum(
    reference: &str,
    identity: &Identity,
    version: &str,
    calendar: &str,
    data: &[u8],
) -> Identity {
    let mut hash = blake3::Hasher::new();
    for bytes in [
        reference.as_bytes(),
        identity,
        version.as_bytes(),
        calendar.as_bytes(),
        data,
    ] {
        super::super::analysis::hash_bytes(&mut hash, bytes);
    }
    *hash.finalize().as_bytes()
}

impl Cache {
    fn daily_version(&self) -> String {
        format!(
            "{}:{}:{STATISTICS_VERSION}:{PROMPT_COUNT_VERSION}:{}",
            self.version,
            crate::analysis::ANALYSIS_SCHEMA_VERSION,
            prompt_index::RULES_VERSION
        )
    }

    pub(in crate::server) fn daily_hits(
        &self,
        keys: &[(&str, Identity)],
        calendar: &str,
    ) -> Result<HashMap<String, Daily>> {
        let version = self.daily_version();
        self.read(|db| {
            let mut hits = HashMap::new();
            let mut query = db.prepare_cached(
                "SELECT data, checksum FROM daily
                WHERE reference=?1 AND identity=?2 AND version=?3 AND calendar=?4",
            )?;
            for &(reference, identity) in keys {
                let mut rows = query.query(params![reference, identity, version, calendar])?;
                let Some(row) = rows.next()? else { continue };
                let (Ok(data), Ok(stored)) = (row.get_ref(0)?.as_blob(), row.get_ref(1)?.as_blob())
                else {
                    continue;
                };
                if checksum(reference, &identity, &version, calendar, data) != stored {
                    continue;
                }
                if let Ok((calls, prompts)) = serde_json::from_slice::<Payload>(data) {
                    hits.insert(
                        reference.to_owned(),
                        Daily {
                            calls,
                            prompts: prompts.map(|rows| rows.into_iter().collect()),
                        },
                    );
                }
            }
            Ok(hits)
        })
    }

    pub(in crate::server) fn store_daily(
        &self,
        entries: &[(&str, Identity, &Daily)],
        calendar: &str,
    ) -> Result<()> {
        let Some(writer) = &self.writer else {
            return Ok(());
        };
        let version = self.daily_version();
        let mut db = writer.blocking_lock();
        db.execute_batch(CREATE)?;
        for batch in entries.chunks(WRITE_BATCH) {
            let tx = db.transaction()?;
            for &(reference, identity, daily) in batch {
                // JSON object keys cannot represent an undated prompt.
                let prompts = daily
                    .prompts
                    .as_ref()
                    .map(|counts| counts.iter().collect::<Vec<_>>());
                let data = serde_json::to_vec(&(&daily.calls, prompts))?;
                let digest = checksum(reference, &identity, &version, calendar, &data);
                tx.prepare_cached(
                    "INSERT OR REPLACE INTO daily (reference,identity,version,calendar,data,checksum)
                     VALUES (?1,?2,?3,?4,?5,?6)",
                )?.execute(params![reference, identity, version, calendar, data, digest])?;
            }
            tx.commit()?;
        }
        Ok(())
    }

    pub(in crate::server) fn prune_daily(&self, current: &HashSet<String>) -> Result<()> {
        let Some(writer) = &self.writer else {
            return Ok(());
        };
        let mut db = writer.blocking_lock();
        db.execute_batch(CREATE)?;
        let mut removed = Vec::new();
        for reference in db
            .prepare("SELECT reference FROM daily")?
            .query_map([], |row| row.get::<_, String>(0))?
        {
            let reference = reference?;
            if !current.contains(reference.as_str()) {
                removed.push(reference);
            }
        }
        for batch in removed.chunks(WRITE_BATCH) {
            let tx = db.transaction()?;
            for reference in batch {
                tx.prepare_cached("DELETE FROM daily WHERE reference=?1")?
                    .execute([reference])?;
            }
            tx.commit()?;
        }
        Ok(())
    }
}

#[test]
fn price_and_rule_changes_miss_and_failed_writes_preserve_both_sets() {
    let mut cache = Cache::in_memory(&Index::default()).unwrap();
    let original = Daily {
        calls: Some(vec![]),
        prompts: Some([(None, 1)].into()),
    };
    let new = Daily {
        calls: None,
        prompts: Some(Default::default()),
    };
    let keys = [("session", [1; 32])];
    cache
        .store_daily(&[("session", keys[0].1, &original)], "rules")
        .unwrap();
    assert!(cache.daily_hits(&keys, "new rules").unwrap().is_empty());
    let version = cache.version.clone();
    let (prefix, _) = version.rsplit_once(':').unwrap();
    cache.version = format!("{prefix}:changed-price-digest");
    assert!(cache.daily_hits(&keys, "rules").unwrap().is_empty());
    cache.version = version;
    cache
        .writer
        .as_ref()
        .unwrap()
        .blocking_lock()
        .execute_batch(
            "CREATE TRIGGER interrupt BEFORE INSERT ON daily WHEN new.reference='other'
         BEGIN SELECT RAISE(ABORT,'interrupted'); END;",
        )
        .unwrap();
    assert!(cache
        .store_daily(
            &[("session", keys[0].1, &new), ("other", [2; 32], &new)],
            "rules"
        )
        .is_err());
    assert_eq!(
        cache.daily_hits(&keys, "rules").unwrap()["session"],
        original
    );
}
