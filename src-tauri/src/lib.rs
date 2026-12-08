use std::{
  fs::{self, File},
  net::{SocketAddr, TcpStream},
  path::PathBuf,
  process::{Child, Command, Stdio},
  sync::Mutex,
  thread,
  time::{Duration, Instant},
};

use tauri::{Manager, RunEvent};

const BACKEND_ADDR: &str = "127.0.0.1:8000";

/// The local Django backend this app started, if any. Killed when the app exits.
struct Backend(Mutex<Option<Child>>);

/// Where the Django project lives. build.rs bakes in the build-time location;
/// a runtime env var (only seen when launched from a terminal) overrides it.
fn backend_dir() -> PathBuf {
  std::env::var("MEDIA_LEDGER_BACKEND_DIR")
    .map(PathBuf::from)
    .unwrap_or_else(|_| PathBuf::from(env!("MEDIA_LEDGER_BACKEND_DIR")))
}

fn venv_python(dir: &std::path::Path) -> PathBuf {
  if cfg!(windows) {
    dir.join(".venv").join("Scripts").join("python.exe")
  } else {
    dir.join(".venv").join("bin").join("python")
  }
}

fn backend_is_up() -> bool {
  let addr: SocketAddr = BACKEND_ADDR.parse().unwrap();
  TcpStream::connect_timeout(&addr, Duration::from_millis(300)).is_ok()
}

/// Start `manage.py runserver` unless something is already serving on the port
/// (e.g. you started Django yourself). Output goes to the app's log directory.
fn start_backend(app: &tauri::App) -> Option<Child> {
  if backend_is_up() {
    log::info!("backend already running on {BACKEND_ADDR}, not starting one");
    return None;
  }

  let dir = backend_dir();
  let python = venv_python(&dir);
  if !python.exists() {
    log::error!("no virtualenv python at {}", python.display());
    return None;
  }

  let log_dir = app.path().app_log_dir().ok()?;
  fs::create_dir_all(&log_dir).ok()?;
  let log_file = File::create(log_dir.join("backend.log")).ok()?;
  let log_file_err = log_file.try_clone().ok()?;

  // --noreload keeps it to a single process, so killing the child stops Django.
  let child = Command::new(python)
    .args(["manage.py", "runserver", BACKEND_ADDR, "--noreload"])
    .current_dir(&dir)
    .stdin(Stdio::null())
    .stdout(log_file)
    .stderr(log_file_err)
    .spawn();

  match child {
    Ok(child) => {
      // Wait briefly so the first API calls don't hit a closed port.
      let deadline = Instant::now() + Duration::from_secs(15);
      while Instant::now() < deadline && !backend_is_up() {
        thread::sleep(Duration::from_millis(200));
      }
      Some(child)
    }
    Err(err) => {
      log::error!("failed to start backend: {err}");
      None
    }
  }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(
      tauri_plugin_log::Builder::default()
        .level(log::LevelFilter::Info)
        .build(),
    )
    .setup(|app| {
      let child = start_backend(app);
      app.manage(Backend(Mutex::new(child)));
      Ok(())
    })
    .build(tauri::generate_context!())
    .expect("error while building tauri application")
    .run(|app, event| {
      if let RunEvent::Exit = event {
        if let Some(mut child) = app.state::<Backend>().0.lock().unwrap().take() {
          let _ = child.kill();
          let _ = child.wait();
        }
      }
    });
}
