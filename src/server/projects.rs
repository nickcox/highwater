//! Resolve recorded directories at query time. Only startup reads configuration files.
use super::Harness;
use serde::Deserialize;
use std::{
    env, fs, io,
    path::{Path, PathBuf},
};

const WARNING: &str = "Warning: could not load project mappings. Using bundled defaults.";

#[derive(Default, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub(super) struct Projects {
    #[serde(deserialize_with = "mappings")]
    mappings: Vec<Mapping>,
    #[serde(default)]
    disable_defaults: bool,
    #[serde(skip)]
    home: Option<String>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Mapping {
    path: String,
    // Require the key even when its value is null.
    #[serde(deserialize_with = "Option::deserialize")]
    project: Option<String>,
    #[serde(default, deserialize_with = "agent")]
    agent: Option<Harness>,
}

// Serde also accepts positional arrays for structs. Check the JSON shape before
// deserialising the original bytes so duplicate keys still reach the derived parser.
fn object<T: serde::de::DeserializeOwned>(bytes: &[u8]) -> Option<T> {
    if bytes.iter().find(|b| !b.is_ascii_whitespace()) != Some(&b'{') {
        return None;
    }
    serde_json::from_slice(bytes).ok()
}

fn mappings<'de, D: serde::Deserializer<'de>>(input: D) -> Result<Vec<Mapping>, D::Error> {
    Vec::<&serde_json::value::RawValue>::deserialize(input)?
        .into_iter()
        .map(|entry| {
            object(entry.get().as_bytes())
                .ok_or_else(|| serde::de::Error::custom("invalid mapping"))
        })
        .collect()
}

fn agent<'de, D: serde::Deserializer<'de>>(input: D) -> Result<Option<Harness>, D::Error> {
    let name = String::deserialize(input)?;
    Harness::ALL
        .into_iter()
        .find(|h| h.as_str() == name)
        .map(Some)
        .ok_or_else(|| serde::de::Error::custom("unknown agent"))
}

fn absolute(path: &str) -> bool {
    path.starts_with('/')
        || path.starts_with(r"\\")
        || matches!(path.as_bytes(), [drive, b':', b'/' | b'\\', ..] if drive.is_ascii_alphabetic())
}

fn components(path: &str) -> impl Iterator<Item = &str> {
    path.split(['/', '\\']).filter(|s| !s.is_empty())
}

impl Mapping {
    fn matches(&self, directory: &str, home: Option<&str>, harness: Harness) -> bool {
        if self.agent.is_some_and(|a| a != harness) || !absolute(directory) {
            return false;
        }
        let mut actual = components(directory);
        let mut pattern = components(&self.path);
        let root = if self.path.starts_with('~') {
            pattern.next();
            let Some(home) = home else { return false };
            if !components(home).all(|part| actual.next() == Some(part)) {
                return false;
            }
            home
        } else {
            &self.path
        };
        // Distinguish a drive, a network share and a Unix root, even with mixed separators.
        let leading = |s: &str| {
            s.chars()
                .take_while(|c| matches!(c, '/' | '\\'))
                .count()
                .min(2)
        };
        leading(root) == leading(directory)
            && pattern.all(|part| actual.next().is_some_and(|s| part == "*" || part == s))
    }
}

fn select_file(
    cli: Option<PathBuf>,
    variable: Option<PathBuf>,
    platform: &str,
    home: Option<&Path>,
    xdg: Option<PathBuf>,
    appdata: Option<PathBuf>,
) -> Option<(PathBuf, bool)> {
    if let Some(file) = cli.or(variable) {
        return Some((file, true));
    }
    let base = if platform == "windows" {
        appdata.filter(|p| !p.as_os_str().is_empty())?
    } else {
        xdg.filter(|p| p.as_os_str().as_encoded_bytes().starts_with(b"/"))
            .or_else(|| home.map(|h| h.join(".config")))?
    };
    Some((base.join("highwater").join("projects.json"), false))
}

fn read_config(path: PathBuf) -> io::Result<Vec<u8>> {
    // Follow symlinks, but never wait for a writer on a named pipe.
    if !fs::metadata(&path)?.is_file() {
        return Err(io::ErrorKind::InvalidInput.into());
    }
    fs::read(path)
}

impl Projects {
    pub(super) fn load(cli: Option<PathBuf>) -> Self {
        let platform = env::consts::OS;
        let home = env::home_dir().filter(|p| p.is_absolute());
        let var = |name| env::var_os(name).map(PathBuf::from);
        let file = select_file(
            cli,
            var("HIGHWATER_PROJECTS_FILE"),
            platform,
            home.as_deref(),
            var("XDG_CONFIG_HOME"),
            var("APPDATA"),
        );
        Self::configured(file, platform, home, |message| eprintln!("{message}"))
    }

    fn configured(
        file: Option<(PathBuf, bool)>,
        platform: &str,
        home: Option<PathBuf>,
        warn: impl FnOnce(&str),
    ) -> Self {
        let mut projects = file
            .and_then(|(path, explicit)| {
                match read_config(path) {
                    Err(e) if !explicit && e.kind() == io::ErrorKind::NotFound => return None,
                    Ok(bytes) => {
                        if let Some(config) = Self::parse(&bytes) {
                            return Some(config);
                        }
                    }
                    Err(_) => (),
                }
                warn(WARNING);
                None
            })
            .unwrap_or_default();
        if !projects.disable_defaults {
            let mut bundled: std::collections::HashMap<String, Self> =
                serde_json::from_str(include_str!("projects.json"))
                    .expect("valid bundled project mappings");
            for key in ["common", platform] {
                if let Some(defaults) = bundled.remove(key) {
                    projects.mappings.extend(defaults.mappings);
                }
            }
        }
        projects.home = home.and_then(|p| p.into_os_string().into_string().ok());
        projects
    }

    fn parse(bytes: &[u8]) -> Option<Self> {
        let config: Self = object(bytes)?;
        config
            .mappings
            .iter()
            .all(|m| {
                (absolute(&m.path)
                    || m.path == "~"
                    || m.path.starts_with("~/")
                    || m.path.starts_with("~\\"))
                    && m.project.as_deref() != Some("")
            })
            .then_some(config)
    }

    pub(super) fn resolve<'a>(
        &'a self,
        harness: Harness,
        directory: Option<&'a str>,
    ) -> Option<&'a str> {
        let directory = directory?;
        if let Some(mapping) = self
            .mappings
            .iter()
            .find(|m| m.matches(directory, self.home.as_deref(), harness))
        {
            return mapping.project.as_deref();
        }
        // Same basename rule as projectOf() in web/src/lib/session-browser.ts.
        directory
            .trim_end_matches(['/', '\\'])
            .rsplit(['/', '\\'])
            .next()
            .filter(|name| !name.is_empty())
    }
}

pub(super) fn reference(project: Option<&str>) -> String {
    let mut hash = blake3::Hasher::new_derive_key("Highwater project reference v1");
    if let Some(name) = project {
        hash.update(&[1]).update(name.as_bytes());
    }
    hash.finalize().to_hex().to_string()
}

/// Resolve against distinct groups. An outer None means absent or ambiguous;
/// Some(None) selects No project, not All projects.
pub(super) fn lookup<'a, 'k>(
    id: &str,
    groups: impl IntoIterator<Item = (&'k str, Option<&'a str>)>,
) -> Option<Option<&'a str>> {
    let mut matches = groups.into_iter().filter(|(key, _)| *key == id);
    let (_, project) = matches.next()?;
    matches.next().is_none().then_some(project)
}

#[cfg(test)]
mod tests;
