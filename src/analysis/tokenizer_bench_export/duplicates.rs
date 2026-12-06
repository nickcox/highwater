//! Resolve duplicate response observations after every selected source has been read.

use super::{Groups, Id, Inventory};
use crate::domain::Harness;
use std::collections::HashMap;

pub(super) const DUPLICATE: &str = "duplicateCall";
pub(super) const CONFLICT: &str = "conflictingDuplicateCall";

pub(super) struct Observation {
    pub occurrence: Id,
    pub session: Id,
    pub harness: Harness,
    pub native_call: Id,
    pub copied_call: Option<Id>,
    /// Prefer an accepted call, then evidence-qualified or more complete observations.
    pub quality: [bool; 6],
    /// Known fields of successful observations. Missing fields do not contradict known ones.
    pub evidence: [Option<Id>; 6],
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum Decision {
    Keep,
    RejectConflict,
    OmitDuplicate,
    OmitConflict,
}

#[derive(Default)]
pub(super) struct Duplicates {
    aliases: Groups,
    observations: Vec<Observation>,
    decisions: HashMap<Id, Decision>,
}

impl Duplicates {
    pub fn observe(&mut self, observation: Observation) {
        if let Some(alias) = observation.copied_call {
            self.aliases.link(observation.native_call, alias);
        }
        self.observations.push(observation);
    }

    pub fn resolve(&mut self, sessions: &mut Groups, inventory: &mut Inventory) {
        struct Selection {
            winner: usize,
            evidence: [Option<Id>; 6],
            conflict: bool,
        }
        let mut by_root: HashMap<Id, Selection> = HashMap::new();
        for (index, observation) in self.observations.iter().enumerate() {
            let root = self.aliases.root(observation.native_call);
            let selected = by_root.entry(root).or_insert(Selection {
                winner: index,
                evidence: observation.evidence,
                conflict: false,
            });
            let current = &self.observations[selected.winner];
            sessions.link(current.session, observation.session);
            if (observation.quality, current.occurrence.as_bytes())
                > (current.quality, observation.occurrence.as_bytes())
            {
                selected.winner = index;
            }
            for (known, alternative) in selected.evidence.iter_mut().zip(observation.evidence) {
                if let Some(alternative) = alternative {
                    match known {
                        Some(known) if *known != alternative => selected.conflict = true,
                        None => *known = Some(alternative),
                        _ => (),
                    }
                }
            }
        }
        for (index, observation) in self.observations.drain(..).enumerate() {
            let selected = &by_root[&self.aliases.root(observation.native_call)];
            let decision = match (selected.winner == index, selected.conflict) {
                (true, false) => {
                    inventory.source(observation.harness, "uniqueCalls");
                    Decision::Keep
                }
                (false, false) => {
                    inventory.exclude(observation.harness, DUPLICATE);
                    Decision::OmitDuplicate
                }
                (true, true) => {
                    inventory.exclude(observation.harness, CONFLICT);
                    Decision::RejectConflict
                }
                (false, true) => {
                    inventory.exclude(observation.harness, CONFLICT);
                    Decision::OmitConflict
                }
            };
            self.decisions.insert(observation.occurrence, decision);
        }
    }

    pub fn decision(&self, occurrence: Id) -> Option<Decision> {
        self.decisions.get(&occurrence).copied()
    }
}
