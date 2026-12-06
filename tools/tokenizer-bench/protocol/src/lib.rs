use serde::{Deserialize, Deserializer, Serialize};
use std::io::{self, BufReader, BufWriter, Read, Write};
use std::panic::{self, AssertUnwindSafe};
use std::time::Instant;

pub const MAX_FRAME_BYTES: usize = 16 * 1024 * 1024;

#[derive(Deserialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct Target {
    #[serde(deserialize_with = "nullable_string")]
    pub provider: Option<String>,
    #[serde(deserialize_with = "nullable_string")]
    pub model: Option<String>,
    #[serde(deserialize_with = "nullable_string")]
    pub api: Option<String>,
}

// Explicit null is valid; omitted fields are not.
fn nullable_string<'de, D: Deserializer<'de>>(d: D) -> Result<Option<String>, D::Error> {
    Option::deserialize(d)
}

impl Target {
    pub fn is_valid(&self) -> bool {
        [&self.provider, &self.model, &self.api]
            .into_iter()
            .flatten()
            .all(|s| !s.is_empty() && s.len() <= 256 && !s.chars().any(char::is_control))
    }

    pub fn is_anthropic(&self) -> bool {
        self.provider.as_deref() == Some("anthropic")
            && self.api.as_deref() == Some("anthropic-messages")
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Request {
    schema_version: u64,
    request_id: String,
    pub candidate: String,
    pub target: Target,
    pub text: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Outcome {
    status: &'static str,
    tokens: Option<u64>,
    family: Option<String>,
    provenance: Option<String>,
    error_code: Option<&'static str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    engine_load_ns: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    count_ns: Option<u64>,
}

impl Outcome {
    pub fn ok(
        tokens: u64,
        family: impl Into<String>,
        provenance: impl Into<String>,
        count_ns: u64,
        engine_load_ns: Option<u64>,
    ) -> Self {
        Self {
            status: "ok",
            tokens: Some(tokens),
            family: Some(family.into()),
            provenance: Some(provenance.into()),
            error_code: None,
            engine_load_ns,
            count_ns: Some(count_ns),
        }
    }

    pub fn unsupported(code: &'static str) -> Self {
        Self {
            status: "unsupported",
            ..Self::error(code)
        }
    }

    pub fn error(code: &'static str) -> Self {
        Self {
            status: "error",
            tokens: None,
            family: None,
            provenance: None,
            error_code: Some(code),
            engine_load_ns: None,
            count_ns: None,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Response<'a> {
    schema_version: u64,
    request_id: &'a str,
    #[serde(flatten)]
    outcome: Outcome,
}

fn frame(input: &mut impl Read) -> Result<Option<Vec<u8>>, &'static str> {
    let mut header = [0; 4];
    if input.read(&mut header[..1]).map_err(|_| "read_failed")? == 0 {
        return Ok(None);
    }
    input
        .read_exact(&mut header[1..])
        .map_err(|_| "truncated_header")?;
    let size = u32::from_be_bytes(header) as usize;
    if size > MAX_FRAME_BYTES {
        return Err("oversized_frame");
    }
    let mut body = vec![0; size];
    input.read_exact(&mut body).map_err(|_| "truncated_body")?;
    Ok(Some(body))
}

fn opaque_id(s: &str) -> bool {
    !s.is_empty()
        && s.len() <= 128
        && s.bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"-_.:".contains(&b))
}

fn serve(
    input: &mut impl Read,
    output: &mut impl Write,
    mut count: impl FnMut(&Request) -> Outcome,
) -> Result<(), &'static str> {
    while let Some(bytes) = frame(input)? {
        let request: Request =
            serde_json::from_slice(&bytes).map_err(|_| "invalid_request_json")?;
        drop(bytes);
        if !opaque_id(&request.request_id) {
            return Err("invalid_request_id");
        }
        let mut panicked = false;
        let outcome = if request.schema_version != 1 {
            Outcome::error("unsupported_schema")
        } else if !opaque_id(&request.candidate) || !request.target.is_valid() {
            Outcome::error("invalid_request_fields")
        } else {
            match panic::catch_unwind(AssertUnwindSafe(|| count(&request))) {
                Ok(result) => result,
                Err(payload) => {
                    // A panic payload can have its own panicking destructor.
                    std::mem::forget(payload);
                    panicked = true;
                    Outcome::error("candidate_panic")
                }
            }
        };
        let response = serde_json::to_vec(&Response {
            schema_version: 1,
            request_id: &request.request_id,
            outcome,
        })
        .map_err(|_| "response_encode_failed")?;
        if response.len() > MAX_FRAME_BYTES {
            return Err("oversized_response");
        }
        output
            .write_all(&(response.len() as u32).to_be_bytes())
            .and_then(|_| output.write_all(&response))
            .and_then(|_| output.flush())
            .map_err(|_| "write_failed")?;
        if panicked {
            return Err("candidate_panic");
        }
    }
    Ok(())
}

pub fn run(count: impl FnMut(&Request) -> Outcome) {
    panic::set_hook(Box::new(|_| {}));
    let mut input = BufReader::new(io::stdin().lock());
    let mut output = BufWriter::new(io::stdout().lock());
    if let Err(code) = serve(&mut input, &mut output, count) {
        fail(code);
    }
}

pub fn fail(code: &'static str) -> ! {
    eprintln!("tokenizer_bench: {code}");
    std::process::exit(2);
}

pub fn elapsed_ns(start: Instant) -> u64 {
    start.elapsed().as_nanos().try_into().unwrap_or(u64::MAX)
}

pub const LOAD_PROBE: &str = "a é 🧪\r\n\0";
