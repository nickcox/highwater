use super::{events::LiveState, prompt_index, sources::MixedScanner, SessionCatalog, SessionFile};
use crate::{opencode::storage, source::SessionLocator};
use std::{
    collections::HashMap,
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc,
    },
};
use tokio::sync::watch;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) struct PromptState {
    pub(super) instance: u64,
    pub(super) first_listed: u64,
    pub(super) read: bool,
}

pub(super) struct PromptBatch {
    pub(super) instance: u64,
    pub(super) revision: u64,
    pub(super) sessions: HashMap<String, u64>,
}

pub(super) fn pending_batches(sessions: &[SessionFile]) -> HashMap<&Path, PromptBatch> {
    let mut databases = HashMap::new();
    for session in sessions {
        let (
            SessionLocator::OpenCode {
                database,
                native_id,
            },
            Some(PromptState {
                instance,
                first_listed,
                read: false,
            }),
            Some(revision),
        ) = (
            &session.locator,
            session.opencode_prompt,
            session.source_revision,
        )
        else {
            continue;
        };
        databases
            .entry(database.as_path())
            .or_insert_with(|| PromptBatch {
                instance,
                revision,
                sessions: HashMap::new(),
            })
            .sessions
            .insert(native_id.clone(), first_listed);
    }
    databases
}

pub(super) fn read_and_install(
    scanner: &MixedScanner,
    catalog: &SessionCatalog,
    database: &Path,
    batch: &PromptBatch,
    cancelled: Arc<AtomicBool>,
    after_prompt: impl FnMut(),
) -> Option<u64> {
    scanner.at_database_instance(database, batch.instance, || ())?;
    let prompts = storage::discover_first_prompts(
        database,
        Arc::clone(&cancelled),
        |id| batch.sessions.contains_key(id),
        after_prompt,
    )
    .ok()?;
    scanner.at_database_instance(database, batch.instance, || {
        if cancelled.load(Ordering::Acquire) {
            return None;
        }
        catalog
            .install_first_prompts(database, batch, prompts)
            .ok()
            .flatten()
    })?
}

pub(super) struct SearchBatch {
    pub prompts: Vec<(String, String)>,
    pub retry: bool,
}

pub(super) fn read_search_batch(
    scanner: &MixedScanner,
    database: &Path,
    instance: u64,
    sessions: &HashMap<&str, &str>,
    cancelled: Arc<AtomicBool>,
) -> Option<SearchBatch> {
    scanner.at_database_instance(database, instance, || ())?;
    let read = storage::discover_typed_prompts(database, cancelled, |id| sessions.contains_key(id));
    scanner.at_database_instance(database, instance, || {
        let retry = read.is_err();
        let mut text_by_id = read.unwrap_or_default();
        let prompts = sessions
            .iter()
            .map(|(&id, &reference)| {
                let mut text = text_by_id.remove(id).unwrap_or_default();
                prompt_index::strip_markers(&mut text);
                (reference.to_owned(), text)
            })
            .collect();
        SearchBatch { prompts, retry }
    })
}

pub(super) async fn run(
    scanner: Arc<MixedScanner>,
    catalog: Arc<SessionCatalog>,
    live: watch::Sender<LiveState>,
    mut shutdown: watch::Receiver<bool>,
) {
    // Let the first catalogue response be built before any prompt work begins.
    tokio::select! {
        _ = shutdown.changed() => return,
        _ = catalog.first_list_served.notified() => {},
    }
    let cancelled = Arc::new(AtomicBool::new(false));
    while !*shutdown.borrow() {
        let Ok(snapshot) = catalog.snapshot() else {
            break;
        };
        let databases: Vec<(PathBuf, PromptBatch)> = pending_batches(&snapshot.sessions)
            .into_iter()
            .map(|(path, batch)| (path.to_owned(), batch))
            .collect();
        drop(snapshot);
        for (database, batch) in databases {
            if *shutdown.borrow() {
                return;
            }
            let scanner = Arc::clone(&scanner);
            let catalog = Arc::clone(&catalog);
            let stop = Arc::clone(&cancelled);
            let mut read = tokio::task::spawn_blocking(move || {
                read_and_install(&scanner, &catalog, &database, &batch, stop, || {})
            });
            tokio::select! {
                biased;
                _ = shutdown.changed() => {
                    cancelled.store(true, Ordering::Release);
                    let _ = read.await;
                    return;
                }
                result = &mut read => {
                    if let Ok(Some(revision)) = result {
                        super::publish_revision(&live, revision);
                    }
                }
            }
        }
        tokio::select! {
            _ = shutdown.changed() => break,
            _ = catalog.prompt_sources_changed.notified() => {},
        }
    }
}
