use std::path::PathBuf;

/// Bake the backend location into the app at build time. A GUI app launched
/// from Finder sees no shell env vars, so it can't be looked up at runtime.
///
/// Default: the backend repo cloned next to this one, i.e.
///   <parent>/your_fav_literary_creation_frontend  (this repo)
///   <parent>/your_fav_literary_creation           (backend)
/// Override with `MEDIA_LEDGER_BACKEND_DIR=/path/to/backend npm run desktop:build`.
fn main() {
  println!("cargo:rerun-if-env-changed=MEDIA_LEDGER_BACKEND_DIR");

  let dir = match std::env::var("MEDIA_LEDGER_BACKEND_DIR") {
    Ok(dir) => PathBuf::from(dir),
    Err(_) => {
      let manifest_dir = PathBuf::from(std::env::var("CARGO_MANIFEST_DIR").unwrap());
      manifest_dir.join("../../your_fav_literary_creation")
    }
  };
  let dir = dir.canonicalize().unwrap_or(dir);

  if !dir.join("manage.py").exists() {
    println!(
      "cargo:warning=no Django backend at {}; the app won't be able to start it. \
       Clone the backend next to this repo or set MEDIA_LEDGER_BACKEND_DIR.",
      dir.display()
    );
  }
  println!("cargo:rustc-env=MEDIA_LEDGER_BACKEND_DIR={}", dir.display());

  tauri_build::build()
}
