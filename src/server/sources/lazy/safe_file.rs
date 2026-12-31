//! A locator can outlive the directory walk. Check the opened handle before reading
//! any bytes, including when an ancestor directory changed during the open.
use std::{
    fs::{self, File},
    io,
    path::Path,
};

pub(in crate::server) fn open(path: &Path) -> io::Result<File> {
    // The expected file is no longer at this path. Let the client resolve it again.
    let changed = || io::Error::from(io::ErrorKind::NotFound);
    let before = fs::symlink_metadata(path)?;
    if !before.is_file() || fs::canonicalize(path)? != path {
        return Err(changed());
    }
    let mut options = File::options();
    options.read(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.custom_flags(libc::O_NOFOLLOW | libc::O_NONBLOCK);
    }
    let file = options.open(path)?;
    if !file.metadata()?.is_file() || fs::canonicalize(path)? != path {
        return Err(changed());
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        let identity = |m: &fs::Metadata| (m.dev(), m.ino());
        let opened = identity(&file.metadata()?);
        if opened != identity(&before) || opened != identity(&fs::symlink_metadata(path)?) {
            return Err(changed());
        }
    }
    #[cfg(windows)]
    if same_file::Handle::from_file(file.try_clone()?)? != same_file::Handle::from_path(path)? {
        return Err(changed());
    }
    Ok(file)
}
