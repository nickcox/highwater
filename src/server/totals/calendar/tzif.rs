//! `chrono::Local` silently falls back if its private parser rejects a file.
//! Admit only the TZif subset we can verify against chrono 0.4.45. This checks
//! metadata, not event dates. In particular, reject leap-second tables and
//! unfamiliar POSIX rules rather than trying to interpret them for the reader.
use chrono::{DateTime, Datelike, NaiveDate, Weekday};
use regex::Regex;
use std::sync::LazyLock;

#[derive(PartialEq)]
struct ZoneType<'a> {
    offset: i32,
    daylight: bool,
    name: &'a str,
}

pub(super) fn validate(mut bytes: &[u8]) -> Option<()> {
    let version = *bytes.get(4)?;
    if !matches!(version, 0 | b'2' | b'3') {
        return None;
    }
    for width in [4, 8] {
        let header = bytes.split_off(..44)?;
        if &header[..4] != b"TZif" || header[4] != version {
            return None;
        }
        let [ut, standard, leaps, count, types, chars] = std::array::from_fn(|i| {
            let start = 20 + 4 * i;
            u32::from_be_bytes(header[start..start + 4].try_into().unwrap()) as usize
        });
        if leaps != 0
            || !(1..=256).contains(&types)
            || chars == 0
            || [ut, standard].iter().any(|&n| n != 0 && n != types)
        {
            return None;
        }
        let times = bytes.split_off(..count.checked_mul(width)?)?;
        let indices = bytes.split_off(..count)?;
        let records = bytes.split_off(..types * 6)?;
        let names = bytes.split_off(..chars)?;
        let wall = bytes.split_off(..standard)?;
        let universal = bytes.split_off(..ut)?;
        let mut last = None;
        for (raw, &index) in times.chunks_exact(width).zip(indices) {
            let time = if width == 4 {
                i64::from(i32::from_be_bytes(raw.try_into().ok()?))
            } else {
                i64::from_be_bytes(raw.try_into().ok()?)
            };
            if usize::from(index) >= types || last.is_some_and(|t| t >= time) {
                return None;
            }
            last = Some(time);
        }
        let mut final_type = None;
        for (i, record) in records.as_chunks::<6>().0.iter().enumerate() {
            let offset = i32::from_be_bytes(record[..4].try_into().ok()?);
            let suffix = names.get(usize::from(record[5])..)?;
            let name = &suffix[..suffix.iter().position(|&c| c == 0)?];
            let std = wall.get(i).copied().unwrap_or(0);
            let utc = universal.get(i).copied().unwrap_or(0);
            if offset.unsigned_abs() >= 86400
                || record[4] > 1
                || std > 1
                || utc > std
                // Slim TZif files have a placeholder 32-bit block.
                || (!name.is_empty() && !(3..=7).contains(&name.len()))
                || name
                    .iter()
                    .any(|c| !c.is_ascii_alphanumeric() && !matches!(c, b'+' | b'-'))
            {
                return None;
            }
            if indices.last().copied().map(usize::from) == Some(i) {
                final_type = Some(ZoneType {
                    offset,
                    daylight: record[4] == 1,
                    name: std::str::from_utf8(name).ok()?,
                });
            }
        }
        if version == 0 {
            return bytes.is_empty().then_some(());
        }
        if width == 8 {
            let footer = std::str::from_utf8(bytes)
                .ok()?
                .strip_prefix('\n')?
                .strip_suffix('\n')?;
            if !footer.is_empty() {
                // Chrono subtracts one second from the last transition before
                // checking any extra rule, including a fixed offset.
                if last == Some(i64::MIN) {
                    return None;
                }
                // Chrono rejects even a well-formed footer if it disagrees with
                // the last explicit transition (including its abbreviation).
                let expected = footer_type(footer, last.unwrap_or(0), version)?;
                if final_type.is_some_and(|actual| actual != expected) {
                    return None;
                }
            }
        }
    }
    Some(())
}

// Accept fixed offsets and the common Mmonth.week.weekday rules. Limiting
// transitions to February through November avoids rules crossing UTC years.
fn footer_type(text: &str, last: i64, version: u8) -> Option<ZoneType<'_>> {
    static FOOTER: LazyLock<Regex> = LazyLock::new(|| {
        let name = r"([A-Za-z]{3,7}|<[A-Za-z0-9+-]{3,7}>)";
        let offset = r"([+-]?[0-9]{1,2}(?::[0-5][0-9])?)";
        let rule = r",M([2-9]|10|11)\.([1-5])\.([0-6])(?:/(-?[0-9]{1,3}(?::[0-5][0-9])?))?";
        Regex::new(&format!(
            r"\A{name}{offset}(?:{name}{offset}?{rule}{rule})?\z"
        ))
        .unwrap()
    });
    let fields = FOOTER.captures(text)?;
    let field = |i| fields.get(i).map(|m| m.as_str());
    let name = |i| field(i).map(|s| s.trim_matches(['<', '>']));
    let offset = |s| seconds(s).filter(|n| n.unsigned_abs() < 86400).map(|n| -n);
    let standard = ZoneType {
        name: name(1)?,
        offset: offset(field(2)?)?,
        daylight: false,
    };
    let Some(dst) = name(3) else {
        return Some(standard);
    };
    let daylight = ZoneType {
        name: dst,
        offset: match field(4) {
            Some(s) => offset(s)?,
            None => standard.offset + 3600,
        },
        daylight: true,
    };
    if daylight.offset.unsigned_abs() >= 86400 {
        return None;
    }
    let year = DateTime::from_timestamp(last, 0)?.year();
    let transition = |i: usize, prior: i32| {
        let month = field(i)?.parse().ok()?;
        let week = field(i + 1)?.parse().ok()?;
        let sunday_based = field(i + 2)?.parse::<u8>().ok()?;
        let weekday = Weekday::try_from((sunday_based + 6) % 7).ok()?;
        let date = NaiveDate::from_weekday_of_month_opt(year, month, weekday, week)
            .or_else(|| NaiveDate::from_weekday_of_month_opt(year, month, weekday, 4))?;
        let clock = field(i + 3).unwrap_or("2");
        let time = seconds(clock)?;
        if time.unsigned_abs() >= 7 * 86400
            || (version == b'2' && (clock.starts_with('-') || time > 86400))
        {
            return None;
        }
        Some(date.and_hms_opt(0, 0, 0)?.and_utc().timestamp() + i64::from(time - prior))
    };
    let start = transition(5, standard.offset)?;
    let end = transition(9, daylight.offset)?;
    let active = if start < end {
        (start..end).contains(&last)
    } else {
        last >= start || last < end
    };
    if start == end {
        return None;
    }
    Some(if active { daylight } else { standard })
}

fn seconds(s: &str) -> Option<i32> {
    let value = s.trim_start_matches(['-', '+']);
    let (hours, minutes) = value.split_once(':').unwrap_or((value, "0"));
    let total = hours.parse::<i32>().ok()? * 3600 + minutes.parse::<i32>().ok()? * 60;
    Some(if s.starts_with('-') { -total } else { total })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn reject_malformed_or_unsupported_rules_before_chrono_can_fall_back() {
        if std::env::var_os("HW_TEST_INVALID_ZONE").is_some() {
            assert!(super::super::local().is_none());
            return;
        }
        let rules = crate::statistics::sydney_rules();
        let valid = fs::read(rules.path()).unwrap();
        assert!(validate(&valid).is_some());
        let mut empty = b"TZif".to_vec();
        empty.resize(44, 0);
        let mut unsupported = valid.clone();
        unsupported[4] = b'4';
        let mut invalid_type = valid.clone();
        invalid_type[52] = 2;
        for data in [
            empty,
            unsupported,
            invalid_type,
            valid[..valid.len() - 1].to_vec(),
        ] {
            fs::write(rules.path(), data).unwrap();
            let status = std::process::Command::new(std::env::current_exe().unwrap())
                .args(["--exact", std::thread::current().name().unwrap()])
                .env("TZ", rules.path())
                .env("HW_TEST_INVALID_ZONE", "1")
                .status()
                .unwrap();
            assert!(status.success());
        }
    }

    #[test]
    fn fixed_footer_requires_a_representable_second_before_the_last_transition() {
        let accepts = |time: i64| {
            let mut bytes = Vec::new();
            for transition in [&0_i32.to_be_bytes()[..], &time.to_be_bytes()[..]] {
                bytes.extend(b"TZif2");
                bytes.extend([0; 15]);
                for count in [0_u32, 0, 0, 1, 1, 4] {
                    bytes.extend(count.to_be_bytes());
                }
                bytes.extend(transition);
                bytes.extend([0; 7]); // type index, offset, DST flag and name index
                bytes.extend(b"UTC\0");
            }
            bytes.extend(b"\nUTC0\n");
            validate(&bytes).is_some()
        };
        assert!(!accepts(i64::MIN));
        assert!(accepts(i64::MIN + 1));
        assert!(accepts(0));
    }

    #[test]
    fn both_blocks_and_the_last_transition_must_agree_with_the_footer() {
        let rules = crate::statistics::sydney_rules();
        let mut first = fs::read(rules.path()).unwrap();
        first[4] = b'2';
        let mut blocks = first.clone();
        blocks.extend(&first[..44]);
        for &time in first[44..52].as_chunks::<4>().0 {
            blocks.extend(i64::from(i32::from_be_bytes(time)).to_be_bytes());
        }
        blocks.extend(&first[52..]);
        let accepts =
            |text: &str| validate(&[blocks.as_slice(), text.as_bytes()].concat()).is_some();
        assert!(accepts("\nAEST-10AEDT,M10.1.0,M4.1.0/3\n"));
        assert!(!accepts("\nUTC0\n"));
        assert!(!accepts("\nAEST-10AEDT,M10.2.0,M4.1.0/3\n"));
        assert!(!accepts("\nAEST-10AEDT,M10.1.0,M4.1.0/3"));
        assert!(!accepts("\ninvalid\n"));
    }
}
