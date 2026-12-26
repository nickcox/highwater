//! Identify the rules used by chrono::Local, not the offset at startup.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(in crate::server) struct Calendar {
    pub zone: String,
    pub metadata: String,
}

impl Calendar {
    pub(super) fn new(zone: &str, rules: &[u8]) -> Self {
        Self {
            zone: zone.to_owned(),
            metadata: format!("{zone}:{}", blake3::hash(rules)),
        }
    }
}

#[cfg(unix)]
mod tzif;

#[cfg(unix)]
pub(super) fn local() -> Option<Calendar> {
    use std::{env, fs, path::PathBuf};
    let tz = env::var_os("TZ").unwrap_or_else(|| "localtime".into());
    let tz = tz.to_str()?;
    if tz.is_empty() {
        return Some(Calendar::new("UTC", b"UTC"));
    }
    // Match chrono's TZif search order. Never use an arbitrary path as a label.
    let name = tz.strip_prefix(':').unwrap_or(tz);
    let (path, zone) = if tz == "localtime" {
        let path = PathBuf::from("/etc/localtime");
        let link = fs::read_link(&path).ok();
        let zone = link
            .as_ref()
            .and_then(|p| p.to_str()?.split_once("zoneinfo/"))
            .map(|(_, name)| name.to_owned());
        (path, zone)
    } else if name.starts_with('/') {
        (PathBuf::from(name), None)
    } else {
        if !name.split('/').all(|s| !matches!(s, "" | "." | "..")) {
            return None;
        }
        let path = [
            "/usr/share/zoneinfo",
            "/share/zoneinfo",
            "/etc/zoneinfo",
            "/usr/share/lib/zoneinfo",
        ]
        .into_iter()
        .map(|root| PathBuf::from(root).join(name))
        .find(|p| fs::File::open(p).is_ok());
        let Some(path) = path else {
            // With no matching file chrono parses POSIX offsets. Bare UTC has
            // no offset, so chrono can try the machine's IANA zone first.
            // Only rely on its final UTC fallback if that database is absent.
            let fallback = if cfg!(target_os = "aix") {
                "/usr/share/lib/zoneinfo"
            } else {
                "/usr/share/zoneinfo"
            };
            let no_database = !cfg!(any(target_os = "android", target_env = "ohos"))
                && !std::path::Path::new(fallback).is_dir();
            return (matches!(tz, "UTC0" | "GMT0" | "UTC+0" | "UTC-0")
                || (matches!(tz, "UTC" | "GMT" | "Etc/UTC") && no_database))
                .then(|| Calendar::new("UTC", b"UTC"));
        };
        (path, Some(name.to_owned()))
    };
    let metadata = fs::metadata(&path).ok()?;
    if !metadata.is_file() || metadata.len() > 1_048_576 {
        return None;
    }
    let data = fs::read(path).ok()?;
    tzif::validate(&data)?;
    // Some distributions copy the file instead of linking it. The file still
    // identifies all applicable rules, but does not tell us an IANA name.
    let zone = zone.filter(|s| !s.is_empty() && !s.contains("..") && !s.starts_with('/'));
    Some(Calendar::new(
        zone.as_deref().unwrap_or("System local"),
        &data,
    ))
}

#[cfg(windows)]
pub(super) fn local() -> Option<Calendar> {
    use windows_sys::Win32::System::Time::*;
    let mut info = DYNAMIC_TIME_ZONE_INFORMATION::default();
    // SAFETY: all output pointers refer to initialised writable structs or integers.
    if unsafe { GetDynamicTimeZoneInformation(&mut info) } == TIME_ZONE_ID_INVALID {
        return None;
    }
    let end = info.TimeZoneKeyName.iter().position(|&c| c == 0)?;
    let zone = String::from_utf16(&info.TimeZoneKeyName[..end]).ok()?;
    if zone.is_empty() {
        return None;
    }
    let (mut first, mut last) = (0, 0);
    // SAFETY: info came from Windows; both outputs are distinct and writable.
    match unsafe { GetDynamicTimeZoneInformationEffectiveYears(&info, &mut first, &mut last) } {
        0 if first <= last && last <= 30827 => (),
        // No Dynamic DST subkey: the default rule applies to all years.
        2 => {
            first = 2000;
            last = 2000;
        }
        _ => return None,
    }
    let mut rules = vec![u8::from(info.DynamicDaylightTimeDisabled)];
    for year in (first..=last).chain([1601, 30827]) {
        let mut rule = TIME_ZONE_INFORMATION::default();
        // SAFETY: as in chrono, null selects the local zone; rule is writable.
        if unsafe { GetTimeZoneInformationForYear(year as u16, std::ptr::null(), &mut rule) } == 0 {
            return None;
        }
        for n in [year as i32, rule.Bias, rule.StandardBias, rule.DaylightBias] {
            rules.extend(n.to_le_bytes());
        }
        for d in [rule.StandardDate, rule.DaylightDate] {
            for n in [
                d.wYear,
                d.wMonth,
                d.wDayOfWeek,
                d.wDay,
                d.wHour,
                d.wMinute,
                d.wSecond,
                d.wMilliseconds,
            ] {
                rules.extend(n.to_le_bytes());
            }
        }
    }
    Some(Calendar::new(&zone, &rules))
}

#[cfg(not(any(unix, windows)))]
pub(super) fn local() -> Option<Calendar> {
    None
}
