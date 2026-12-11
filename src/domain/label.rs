use super::prompt::is_short_bracketed_tag;

const MAX_LABEL_CHARS: usize = 160;

pub(crate) fn user_message_line(text: &str) -> Option<String> {
    let mut lines = text
        .split(['\r', '\n', '\u{2028}', '\u{2029}'])
        .map(str::trim)
        .filter(|line| !line.is_empty());
    let first = lines.next()?;
    if let Some(next) = lines.next().filter(|_| is_short_bracketed_tag(first)) {
        return Some(bounded_label(&format!("{first} {next}")));
    }
    Some(bounded_label(first))
}

pub(crate) fn first_nonempty_line(text: &str) -> Option<String> {
    text.split(['\r', '\n', '\u{2028}', '\u{2029}'])
        .map(bounded_label)
        .find(|line| !line.is_empty())
}

pub(crate) fn display_path_argument(path: &str, working_directory: Option<&str>) -> String {
    // Use lexical components only; historical labels must not depend on the current filesystem.
    // Paths are read in the style of the system that recorded the session, not the one running
    // Highwater, so a session gets the same labels on every platform.
    let fallback = || path.replace('\\', "/");
    let Some((root, rest, windows)) = working_directory.and_then(split_root) else {
        return fallback();
    };
    let Some(directory) = normalize_lexical_path(rest, windows, Vec::new()) else {
        return fallback();
    };
    let target = match split_root(path) {
        Some((target_root, target_rest, target_windows)) if target_root == root => {
            normalize_lexical_path(target_rest, target_windows, Vec::new())
        }
        Some(_) => None,
        None => normalize_lexical_path(path, windows, directory.clone()),
    };
    match target {
        Some(target) if target.starts_with(&directory) => {
            let relative = &target[directory.len()..];
            if relative.is_empty() {
                ".".into()
            } else {
                relative.join("/")
            }
        }
        _ => fallback(),
    }
}

/// Splits an absolute path into its root, the rest, and whether it is a Windows path.
/// A Windows drive letter is upper-cased, so `c:\` and `C:\` are the same root.
fn split_root(path: &str) -> Option<(String, &str, bool)> {
    if let Some(rest) = path.strip_prefix("\\\\") {
        Some(("\\\\".into(), rest, true))
    } else if looks_like_windows_absolute_path(path) {
        Some((path[..2].to_ascii_uppercase(), &path[3..], true))
    } else if let Some(rest) = path.strip_prefix('/') {
        Some(("/".into(), rest, false))
    } else {
        None
    }
}

fn normalize_lexical_path(
    path: &str,
    windows: bool,
    mut normalized: Vec<String>,
) -> Option<Vec<String>> {
    let separators: &[char] = if windows { &['/', '\\'] } else { &['/'] };
    for segment in path.split(separators) {
        match segment {
            "" | "." => {}
            ".." => {
                normalized.pop()?;
            }
            segment => normalized.push(segment.to_owned()),
        }
    }
    Some(normalized)
}

fn looks_like_windows_absolute_path(path: &str) -> bool {
    let bytes = path.as_bytes();
    bytes.len() >= 3
        && bytes[0].is_ascii_alphabetic()
        && bytes[1] == b':'
        && matches!(bytes[2], b'\\' | b'/')
}

fn is_unsafe_label_control(character: char) -> bool {
    character.is_control()
        || matches!(
            character,
            '\u{061c}'
                | '\u{200e}'
                | '\u{200f}'
                | '\u{202a}'..='\u{202e}'
                | '\u{2066}'..='\u{2069}'
        )
}

pub(crate) fn has_visible_label_text(value: &str) -> bool {
    value
        .chars()
        .any(|character| !character.is_whitespace() && !is_unsafe_label_control(character))
}

pub(crate) fn bounded_label(value: &str) -> String {
    let mut bounded = String::with_capacity(MAX_LABEL_CHARS);
    let mut character_count = 0;
    let mut pending_space = false;
    let mut truncated = false;
    for character in value.chars() {
        if character.is_whitespace() {
            pending_space = !bounded.is_empty();
            continue;
        }
        if is_unsafe_label_control(character) {
            continue;
        }
        if pending_space {
            if character_count == MAX_LABEL_CHARS {
                truncated = true;
                break;
            }
            bounded.push(' ');
            character_count += 1;
            pending_space = false;
        }
        if character_count == MAX_LABEL_CHARS {
            truncated = true;
            break;
        }
        bounded.push(character);
        character_count += 1;
    }
    if truncated {
        bounded.pop();
        bounded.push('…');
    }
    bounded
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn user_message_tag_lines() {
        for (text, expected) in [
            ("[tag]\n\nhello", "[tag] hello"),
            ("[tag]", "[tag]"),
            ("[tag] hello\nmore", "[tag] hello"),
            ("\n  [tag]\nhello", "[tag] hello"),
        ] {
            assert_eq!(user_message_line(text).as_deref(), Some(expected));
        }
        let long = format!("[{}]", "x".repeat(81));
        assert_eq!(user_message_line(&format!("{long}\nhello")), Some(long));
    }

    #[test]
    fn label_normalization_is_safe_unicode_aware_and_bounded() {
        assert_eq!(
            bounded_label("  Résumé\t parser\u{0007}\u{202e} status\n "),
            "Résumé parser status"
        );
        let long = bounded_label(&format!("Read · {}", "📦".repeat(200)));
        assert_eq!(long.chars().count(), MAX_LABEL_CHARS);
        assert!(long.ends_with('…'));
        assert!(bounded_label(&"😀".repeat(MAX_LABEL_CHARS)).chars().count() <= MAX_LABEL_CHARS);
    }

    #[test]
    fn file_labels_are_lexically_relative_only_inside_the_session_directory() {
        let cwd = Some("/tmp/project");
        assert_eq!(
            display_path_argument("src/../src/main.rs", cwd),
            "src/main.rs"
        );
        assert_eq!(
            display_path_argument("/tmp/project/src/main.rs", cwd),
            "src/main.rs"
        );
        assert_eq!(display_path_argument("/tmp/project", cwd), ".");
        assert_eq!(
            display_path_argument("../../etc/passwd", cwd),
            "../../etc/passwd"
        );
        assert_eq!(display_path_argument("/etc/passwd", cwd), "/etc/passwd");
        assert_eq!(
            display_path_argument("/tmp/project2/secret.txt", cwd),
            "/tmp/project2/secret.txt"
        );
        assert_eq!(display_path_argument("src/main.rs", None), "src/main.rs");
        assert_eq!(
            display_path_argument(r"C:\outside\secret.txt", cwd),
            "C:/outside/secret.txt"
        );
    }

    #[test]
    fn file_labels_follow_the_recording_systems_path_style_on_every_platform() {
        let windows = Some(r"C:\Users\dev\project");
        assert_eq!(
            display_path_argument(r"C:\Users\dev\project\src\main.rs", windows),
            "src/main.rs"
        );
        assert_eq!(
            display_path_argument(r"c:/Users/dev/project/src/main.rs", windows),
            "src/main.rs"
        );
        assert_eq!(
            display_path_argument(r"src\..\src\main.rs", windows),
            "src/main.rs"
        );
        assert_eq!(
            display_path_argument(r"D:\Users\dev\project\x.rs", windows),
            "D:/Users/dev/project/x.rs"
        );
        assert_eq!(
            display_path_argument("/Users/dev/project/x.rs", windows),
            "/Users/dev/project/x.rs"
        );
        let unc = Some(r"\\server\share\project");
        assert_eq!(
            display_path_argument(r"\\server\share\project\notes.md", unc),
            "notes.md"
        );
        // A backslash is an ordinary character in a Unix file name.
        assert_eq!(
            display_path_argument(r"odd\name.txt", Some("/home/dev/project")),
            r"odd\name.txt"
        );
    }
}
