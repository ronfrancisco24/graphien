//! Desktop companion behavior: tray menu, global hotkeys, close-to-tray,
//! quitting safely, the data folder and daily backups. See docs/features.md §10.
//!
//! The frontend owns the settings; it pushes them here with commands.

use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::Duration;

use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Emitter, Manager, Runtime, State, Window, WindowEvent};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutEvent, ShortcutState};
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_sql::{DbInstances, DbPool};

use crate::DB_URL;

/// How many daily database backups to keep.
pub const BACKUPS_KEPT: usize = 7;
/// If the frontend doesn't confirm it has saved within this time, quit anyway.
const QUIT_TIMEOUT: Duration = Duration::from_secs(3);

#[derive(Default)]
pub struct DesktopState {
    close_to_tray: Mutex<bool>,
    show_shortcut: Mutex<Option<Shortcut>>,
    session_shortcut: Mutex<Option<Shortcut>>,
}

/// Passed by launch-at-login so the app starts in the tray without a window.
pub const HIDDEN_ARG: &str = "--hidden";

pub fn hide_main<R: Runtime>(app: &AppHandle<R>) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.hide();
    }
}

pub fn show_main<R: Runtime>(app: &AppHandle<R>) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

fn navigate<R: Runtime>(app: &AppHandle<R>, path: &str) {
    show_main(app);
    let _ = app.emit("navigate", path);
}

/// Asks the frontend to save drafts, then quits (`quit_app`), or after a timeout.
fn request_quit<R: Runtime>(app: &AppHandle<R>) {
    let _ = app.emit("quit-requested", ());
    let app = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(QUIT_TIMEOUT);
        app.exit(0);
    });
}

pub fn setup_tray(app: &tauri::App) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Show Graphien", true, None::<&str>)?;
    let start = MenuItem::with_id(app, "start", "Start session", true, None::<&str>)?;
    let library = MenuItem::with_id(app, "library", "Open library", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&show, &start, &library, &sep, &quit])?;

    let mut tray = TrayIconBuilder::with_id("main")
        .tooltip("Graphien")
        .menu(&menu)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => show_main(app),
            "start" => navigate(app, "/today"),
            "library" => navigate(app, "/library"),
            "quit" => request_quit(app),
            _ => {}
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

/// Closing the window hides it to the tray, or quits safely.
pub fn on_window_event(window: &Window, event: &WindowEvent) {
    if let WindowEvent::CloseRequested { api, .. } = event {
        api.prevent_close();
        let to_tray = *window.state::<DesktopState>().close_to_tray.lock().unwrap();
        if to_tray {
            let _ = window.emit("flush", ());
            let _ = window.hide();
        } else {
            request_quit(window.app_handle());
        }
    }
}

pub fn on_shortcut<R: Runtime>(app: &AppHandle<R>, shortcut: &Shortcut, event: ShortcutEvent) {
    if event.state() != ShortcutState::Pressed {
        return;
    }
    let state = app.state::<DesktopState>();
    if state.show_shortcut.lock().unwrap().as_ref() == Some(shortcut) {
        show_main(app);
    } else if state.session_shortcut.lock().unwrap().as_ref() == Some(shortcut) {
        navigate(app, "/today");
    }
}

// ---------- commands ----------

#[tauri::command]
pub fn set_close_to_tray(state: State<'_, DesktopState>, enabled: bool) {
    *state.close_to_tray.lock().unwrap() = enabled;
}

/// Replaces a global shortcut. An empty string clears it.
fn replace_shortcut<R: Runtime>(
    app: &AppHandle<R>,
    slot: &Mutex<Option<Shortcut>>,
    accelerator: &str,
) -> Result<(), String> {
    let next = match accelerator.trim() {
        "" => None,
        s => Some(
            s.parse::<Shortcut>()
                .map_err(|e| format!("\"{s}\" isn't a valid shortcut: {e}"))?,
        ),
    };
    let mut current = slot.lock().unwrap();
    if *current == next {
        return Ok(());
    }
    let gs = app.global_shortcut();
    if let Some(old) = current.take() {
        let _ = gs.unregister(old);
    }
    if let Some(new) = next {
        gs.register(new)
            .map_err(|e| format!("Couldn't register {accelerator}: {e}"))?;
        *current = Some(new);
    }
    Ok(())
}

#[tauri::command]
pub fn set_shortcuts<R: Runtime>(
    app: AppHandle<R>,
    state: State<'_, DesktopState>,
    show: String,
    session: String,
) -> Result<(), String> {
    replace_shortcut(&app, &state.show_shortcut, &show)?;
    replace_shortcut(&app, &state.session_shortcut, &session)
}

#[tauri::command]
pub fn set_tray_tooltip<R: Runtime>(app: AppHandle<R>, text: String) {
    if let Some(tray) = app.tray_by_id("main") {
        let _ = tray.set_tooltip(Some(text));
    }
}

#[tauri::command]
pub fn quit_app<R: Runtime>(app: AppHandle<R>) {
    app.exit(0);
}

fn data_dir<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    app.path().app_config_dir().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_data_dir<R: Runtime>(app: AppHandle<R>) -> Result<String, String> {
    Ok(data_dir(&app)?.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn open_data_dir<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    let dir = data_dir(&app)?;
    app.opener()
        .open_path(dir.to_string_lossy(), None::<&str>)
        .map_err(|e| e.to_string())
}

/// Accepts only YYYY-MM-DD, since it becomes part of a file name.
fn is_date_key(s: &str) -> bool {
    s.len() == 10
        && s.char_indices()
            .all(|(i, c)| if i == 4 || i == 7 { c == '-' } else { c.is_ascii_digit() })
}

/// Deletes all but the newest `keep` backups (names sort by date).
pub fn prune_backups(dir: &Path, keep: usize) -> std::io::Result<()> {
    let mut files: Vec<PathBuf> = std::fs::read_dir(dir)?
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| {
            p.file_name()
                .and_then(|n| n.to_str())
                .is_some_and(|n| n.starts_with("graphien-") && n.ends_with(".db"))
        })
        .collect();
    files.sort();
    let excess = files.len().saturating_sub(keep);
    for old in &files[..excess] {
        std::fs::remove_file(old)?;
    }
    Ok(())
}

/// Once a day, snapshots the database to backups/graphien-<date>.db with
/// VACUUM INTO (consistent even while in use) and keeps the last 7.
/// Returns the new backup's path, or None if today's already exists.
#[tauri::command]
pub async fn daily_backup<R: Runtime>(
    app: AppHandle<R>,
    instances: State<'_, DbInstances>,
    date: String,
) -> Result<Option<String>, String> {
    if !is_date_key(&date) {
        return Err(format!("bad date: {date}"));
    }
    let dir = data_dir(&app)?.join("backups");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let target = dir.join(format!("graphien-{date}.db"));
    if target.exists() {
        return Ok(None);
    }

    let instances = instances.0.read().await;
    let Some(DbPool::Sqlite(pool)) = instances.get(DB_URL) else {
        return Err("database is not loaded".into());
    };
    let path = target.to_string_lossy().replace('\'', "''");
    sqlx::query(sqlx::AssertSqlSafe(format!("VACUUM INTO '{path}'")))
        .execute(pool)
        .await
        .map_err(|e| e.to_string())?;

    prune_backups(&dir, BACKUPS_KEPT).map_err(|e| e.to_string())?;
    Ok(Some(target.to_string_lossy().into_owned()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn date_keys() {
        assert!(is_date_key("2026-12-14"));
        assert!(!is_date_key("2026-12-1"));
        assert!(!is_date_key("../../etc/x"));
        assert!(!is_date_key("2026/12/14"));
    }

    #[test]
    fn prunes_oldest_backups_only() {
        let dir = std::env::temp_dir().join(format!("graphien-prune-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        for day in 1..=9 {
            std::fs::write(dir.join(format!("graphien-2026-12-0{day}.db")), b"x").unwrap();
        }
        std::fs::write(dir.join("notes.txt"), b"keep").unwrap();

        prune_backups(&dir, 7).unwrap();

        let mut left: Vec<String> = std::fs::read_dir(&dir)
            .unwrap()
            .map(|e| e.unwrap().file_name().into_string().unwrap())
            .collect();
        left.sort();
        assert_eq!(left.len(), 8);
        assert_eq!(left[0], "graphien-2026-12-03.db");
        assert!(left.contains(&"notes.txt".to_string()));
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
