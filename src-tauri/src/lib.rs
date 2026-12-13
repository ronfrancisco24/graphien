mod db;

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
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations(DB_URL, migrations())
                .build(),
        )
        .invoke_handler(tauri::generate_handler![db::db_batch])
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
