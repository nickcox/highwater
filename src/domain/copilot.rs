// At US$0.01 per credit, Copilot's recorded Claude charges match the GitHub Copilot price table.
const CREDIT_USD: f64 = 0.01;

pub(crate) fn credits_usd(credits: f64) -> f64 {
    credits * CREDIT_USD
}

pub(crate) fn nano_credits_usd(nano: f64) -> f64 {
    credits_usd(nano / 1e9)
}

pub(crate) fn input_buckets(
    total: Option<u64>,
    cache_read: Option<u64>,
    cache_write: Option<u64>,
) -> (Option<u64>, Option<u64>, Option<u64>) {
    let read = cache_read.unwrap_or(0);
    let write = cache_write.unwrap_or(0);
    let input = total.and_then(|total| total.checked_sub(read)?.checked_sub(write));
    match input {
        Some(input) => (Some(input), Some(read), Some(write)),
        None => (None, None, None),
    }
}
