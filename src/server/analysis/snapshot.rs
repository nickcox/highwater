//! Reads a session file as it was when the read started, while the agent may still be writing it.

use super::FlightError;
use crate::discovery::FileStamp;
use std::{
    fs::{self, File},
    io::{self, BufRead, BufReader, Read},
    path::Path,
};

const ATTEMPTS: usize = 3;

/// Calls `load` with the bytes the file holds when it is opened, and that length. The result is
/// returned only if those bytes are still the start of the file afterwards, so appended records
/// are left for a later read and a truncated, replaced or rewritten file is read again. The bytes
/// are compared by hash, and only when the file's size or modification time changed.
pub(super) fn read<T>(
    path: &Path,
    mut load: impl FnMut(&mut dyn BufRead, u64) -> Result<T, FlightError>,
) -> Result<(T, FileStamp), FlightError> {
    for _ in 0..ATTEMPTS {
        let file = File::open(path).map_err(FlightError::Io)?;
        let stamp = FileStamp::of(&file.metadata().map_err(FlightError::Io)?);
        let mut input = BufReader::with_capacity(
            64 * 1024,
            Hashed {
                input: file.take(stamp.byte_size),
                hasher: blake3::Hasher::new(),
            },
        );
        let result = load(&mut input, stamp.byte_size);
        if FileStamp::of(&fs::metadata(path).map_err(FlightError::Io)?) == stamp {
            return result.map(|value| (value, stamp));
        }
        // A failure while the file was changing is not evidence that the session is invalid.
        let Ok(value) = result else {
            continue;
        };
        let read = input.into_inner().hasher;
        let mut current = blake3::Hasher::new();
        current
            .update_reader(
                File::open(path)
                    .map_err(FlightError::Io)?
                    .take(stamp.byte_size),
            )
            .map_err(FlightError::Io)?;
        if read.count() == stamp.byte_size && read.finalize() == current.finalize() {
            return Ok((value, stamp));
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
