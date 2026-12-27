use std::{
    collections::{HashMap, HashSet},
    fs, io,
    path::{Path, PathBuf},
    time::UNIX_EPOCH,
};
use thiserror::Error;

#[derive(Debug, Error)]
pub(crate) enum DiscoveryError {
    #[error("cannot read the transcript directory: {0}")]
    Io(#[from] io::Error),
    #[error("a transcript entry is outside the configured root")]
    OutsideRoot,
    #[error("discovery was cancelled")]
    Cancelled,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) struct FileStamp {
    pub byte_size: u64,
    pub modified_nanos: Option<u128>,
}

impl FileStamp {
    pub(crate) fn of(metadata: &fs::Metadata) -> Self {
        Self {
            byte_size: metadata.len(),
            modified_nanos: metadata
                .modified()
                .ok()
                .and_then(|modified| modified.duration_since(UNIX_EPOCH).ok())
                .map(|duration| duration.as_nanos()),
        }
    }
}

pub(crate) trait ListedFile {
    fn path(&self) -> &Path;
    fn stamp(&self) -> FileStamp;
    fn sidecar_stamp(&self) -> Option<FileStamp> {
        None
    }
}

type ListingKey = (FileStamp, Option<FileStamp>);

pub(crate) struct ListingCache<L> {
    entries: HashMap<PathBuf, (ListingKey, L)>,
    #[cfg(test)]
    pub(crate) reads: usize,
}

impl<L> Default for ListingCache<L> {
    fn default() -> Self {
        Self {
            entries: HashMap::new(),
            #[cfg(test)]
            reads: 0,
        }
    }
}

impl<L: Clone> ListingCache<L> {
    /// `Ok(None)` when the file was removed after it was found.
    pub(crate) fn listing<F: ListedFile>(
        &mut self,
        file: &F,
        read: impl FnOnce(&F) -> io::Result<L>,
    ) -> io::Result<Option<L>> {
        let path = file.path();
        let stamp = file.stamp();
        let key = (stamp, file.sidecar_stamp());
        if let Some((cached_key, listing)) = self.entries.get(path) {
            if *cached_key == key && stamp.modified_nanos.is_some() {
                return Ok(Some(listing.clone()));
            }
        }
        #[cfg(test)]
        {
            self.reads += 1;
        }
        let listing = match read(file) {
            Ok(listing) => listing,
            Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(None),
            Err(error) => return Err(error),
        };
        self.entries.insert(path.to_owned(), (key, listing.clone()));
        Ok(Some(listing))
    }

    pub(crate) fn clear(&mut self) {
        self.entries.clear();
    }

    pub(crate) fn retain(&mut self, files: &[impl ListedFile]) {
        let current: HashSet<&Path> = files.iter().map(ListedFile::path).collect();
        self.entries
            .retain(|path, _| current.contains(path.as_path()));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    struct TestFile {
        path: &'static str,
        stamp: FileStamp,
        sidecar: Option<FileStamp>,
    }

    impl ListedFile for TestFile {
        fn path(&self) -> &Path {
            Path::new(self.path)
        }

        fn sidecar_stamp(&self) -> Option<FileStamp> {
            self.sidecar
        }

        fn stamp(&self) -> FileStamp {
            self.stamp
        }
    }

    fn file(path: &'static str) -> TestFile {
        TestFile {
            path,
            stamp: FileStamp {
                byte_size: 10,
                modified_nanos: Some(1),
            },
            sidecar: None,
        }
    }

    #[test]
    fn reuses_an_unchanged_listing() {
        let file = file("session");
        let mut cache = ListingCache::default();
        assert_eq!(cache.listing(&file, |_| Ok(1)).unwrap(), Some(1));
        assert_eq!(cache.listing(&file, |_| Ok(2)).unwrap(), Some(1));
        assert_eq!(cache.reads, 1);
    }

    #[test]
    fn reads_again_when_either_stamp_changes() {
        let mut file = file("session");
        let mut cache = ListingCache::default();
        assert_eq!(cache.listing(&file, |_| Ok(1)).unwrap(), Some(1));
        file.stamp.byte_size += 1;
        assert_eq!(cache.listing(&file, |_| Ok(2)).unwrap(), Some(2));
        file.sidecar = Some(file.stamp);
        assert_eq!(cache.listing(&file, |_| Ok(3)).unwrap(), Some(3));
        assert_eq!(cache.reads, 3);
    }

    #[test]
    fn reads_every_time_when_modified_time_is_unknown() {
        let mut file = file("session");
        file.stamp.modified_nanos = None;
        let mut cache = ListingCache::default();
        assert_eq!(cache.listing(&file, |_| Ok(1)).unwrap(), Some(1));
        assert_eq!(cache.listing(&file, |_| Ok(2)).unwrap(), Some(2));
        assert_eq!(cache.reads, 2);
    }

    #[test]
    fn a_removed_file_has_no_listing() {
        let mut cache = ListingCache::<u32>::default();
        let listing = cache.listing(&file("session"), |_| Err(io::ErrorKind::NotFound.into()));
        assert_eq!(listing.unwrap(), None);
        assert_eq!(cache.reads, 1);
    }

    #[test]
    fn retains_only_files_found_in_the_latest_discovery() {
        let kept = file("kept");
        let removed = file("removed");
        let mut cache = ListingCache::default();
        assert_eq!(cache.listing(&kept, |_| Ok(1)).unwrap(), Some(1));
        assert_eq!(cache.listing(&removed, |_| Ok(2)).unwrap(), Some(2));
        cache.retain(std::slice::from_ref(&kept));
        assert_eq!(cache.listing(&kept, |_| Ok(3)).unwrap(), Some(1));
        assert_eq!(cache.listing(&removed, |_| Ok(4)).unwrap(), Some(4));
        assert_eq!(cache.reads, 3);
    }
}

pub(crate) fn compact_prompt(text: &str) -> Option<String> {
    compact_prompt_with_limit(text, 300)
}

pub(crate) fn compact_prompt_with_limit(text: &str, mut remaining: usize) -> Option<String> {
    let mut result = String::new();
    let mut separator = false;
    for character in text.trim_start().chars() {
        if character.is_whitespace() {
            separator = true;
            continue;
        }
        if separator && remaining > 0 {
            result.push(' ');
            remaining -= 1;
        }
        if remaining == 0 {
            result.push('…');
            break;
        }
        result.push(character);
        remaining -= 1;
        separator = false;
    }
    (!result.is_empty()).then_some(result)
}

#[cfg(test)]
mod prompt_tests {
    use super::compact_prompt;

    #[test]
    fn compact_prompt_collapses_whitespace_only() {
        assert_eq!(compact_prompt(""), None);
        assert_eq!(compact_prompt(" \t\n\r\u{a0}\u{2003}\u{3000}"), None);
        assert_eq!(
            compact_prompt(" \t hello \r\n\u{2003} world\u{a0}again \t ").as_deref(),
            Some("hello world again")
        );
        let text = "中文 😀 cafe\u{301}\u{200b}ine";
        assert_eq!(compact_prompt(text).as_deref(), Some(text));
    }

    #[test]
    fn compact_prompt_counts_300_unicode_scalars_after_collapsing_whitespace() {
        let prefix = "e\u{301}".repeat(149);
        assert_eq!(
            compact_prompt(&format!("{prefix}\t x")),
            Some(format!("{prefix} x"))
        );

        for prefix in [
            "a".repeat(299),
            "😀".repeat(299),
            format!("{}e", "e\u{301}".repeat(149)),
        ] {
            for (suffix, expected) in [
                ("", ""),
                ("a", "a"),
                ("ab", "a…"),
                ("abc", "a…"),
                ("a \t\u{a0}", "a"),
                ("\t x", " …"),
                ("a\n\u{2003}y", "a…"),
                ("😀x", "😀…"),
                ("e\u{301}", "e…"),
                ("\u{301}x", "\u{301}…"),
            ] {
                let text = format!(" \u{3000}{prefix}{suffix}");
                assert_eq!(compact_prompt(&text), Some(format!("{prefix}{expected}")));
            }
        }
    }
}
