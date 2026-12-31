//! Reads a session file as it was when the read started, while the agent may still be writing it.

use super::FlightError;
use crate::discovery::FileStamp;
#[cfg(test)]
use std::path::Path;
use std::{
    fs::File,
    io::{self, BufRead, BufReader, Read},
};

const ATTEMPTS: usize = 3;

/// Calls `load` with the bytes the file holds when it is opened. The result is
/// returned only if those bytes are still the start of the file afterwards, so appended records
/// are left for a later read and a truncated, replaced or rewritten file is read again. The bytes
/// are compared by hash even when a replacement has the same size and modification time.
#[cfg(test)]
pub(super) fn read<T>(
    path: &Path,
    load: impl FnMut(&mut dyn BufRead) -> Result<T, FlightError>,
) -> Result<(T, FileStamp), FlightError> {
    read_with(|| File::open(path), load)
}

pub(super) fn read_with<T>(
    open: impl Fn() -> io::Result<File>,
    mut load: impl FnMut(&mut dyn BufRead) -> Result<T, FlightError>,
) -> Result<(T, FileStamp), FlightError> {
    for _ in 0..ATTEMPTS {
        let file = open().map_err(FlightError::Io)?;
        let stamp = FileStamp::of(&file.metadata().map_err(FlightError::Io)?);
        let mut input = BufReader::with_capacity(
            64 * 1024,
            Hashed {
                input: file.take(stamp.byte_size),
                hasher: blake3::Hasher::new(),
            },
        );
        let result = load(&mut input);
        let read = input.into_inner().hasher;
        let file = open().map_err(FlightError::Io)?;
        // A failure, or a read that stopped early, is only reliable if the file did not change.
        if (result.is_err() || read.count() != stamp.byte_size)
            && FileStamp::of(&file.metadata().map_err(FlightError::Io)?) != stamp
        {
            continue;
        }
        let mut current = blake3::Hasher::new();
        current
            .update_reader(file.take(read.count()))
            .map_err(FlightError::Io)?;
        if read.finalize() == current.finalize() {
            return result.map(|value| (value, stamp));
        }
    }
    Err(FlightError::SourceChanged)
}

struct Hashed<R> {
    input: R,
    hasher: blake3::Hasher,
}

impl<R: Read> Read for Hashed<R> {
    fn read(&mut self, buffer: &mut [u8]) -> io::Result<usize> {
        let read = self.input.read(buffer)?;
        self.hasher.update(&buffer[..read]);
        Ok(read)
    }
}
