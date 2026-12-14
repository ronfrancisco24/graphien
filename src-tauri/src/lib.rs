mod db;
mod desktop;
mod mirror;
mod secrets;

use tauri_plugin_sql::{Migration, MigrationKind};

/// Database file, relative to the OS app-config folder chosen by tauri-plugin-sql.
pub const DB_URL: &str = "sqlite:graphien.db";

/// Ordered schema migrations. Keep in sync with src/data/migrations.ts.
pub fn migrations() -> Vec<Migration> {
    vec![
        Migration {
            version: 1,
            description: "init",
            sql: include_str!("../migrations/001_init.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "edit_drafts",
            sql: include_str!("../migrations/002_edit_drafts.sql"),
            kind: MigrationKind::Up,
        },
    ]
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Must be first: a second launch focuses the running window instead.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            desktop::show_main(app)
        }))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(desktop::on_shortcut)
                .build(),
        )
        // Launch at login starts hidden in the tray (see HIDDEN_ARG).
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec![desktop::HIDDEN_ARG]),
        ))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations(DB_URL, migrations())
                .build(),
        )
        .manage(desktop::DesktopState::default())
        .setup(|app| {
            desktop::setup_tray(app)?;
            if std::env::args().any(|a| a == desktop::HIDDEN_ARG) {
                desktop::hide_main(app.handle());
            }
            Ok(())
        })
        .on_window_event(desktop::on_window_event)
        .invoke_handler(tauri::generate_handler![
            db::db_batch,
            desktop::set_close_to_tray,
            desktop::set_shortcuts,
            desktop::set_tray_tooltip,
            desktop::quit_app,
            desktop::get_data_dir,
            desktop::open_data_dir,
            desktop::daily_backup,
            mirror::mirror_write,
            mirror::mirror_remove,
            secrets::api_key_get,
            secrets::api_key_set,
            secrets::api_key_delete,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Graphien");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn migration_versions_are_sequential() {
        for (i, m) in migrations().iter().enumerate() {
            assert_eq!(m.version, i as i64 + 1);
        }
    }
}
