fn main() {
    // rust-embed reads files at runtime with debug assertions. Watch only this
    // script then, or Cargo defaults to scanning the whole package.
    if std::env::var_os("CARGO_CFG_DEBUG_ASSERTIONS").is_some() {
        println!("cargo::rerun-if-changed=build.rs");
    } else {
        // Embedded files are tracked individually, but new files are not.
        println!("cargo::rerun-if-changed=web/dist");
    }
}
