//! Atomic multi-statement writes.
//!
//! tauri-plugin-sql runs each `execute` on any connection from its pool, so
//! BEGIN/COMMIT sent from the frontend as separate calls is not reliable.
//! `db_batch` borrows the plugin's pool and runs the statements in one transaction.

use serde::Deserialize;
use serde_json::Value as JsonValue;
use sqlx::{Pool, Sqlite};
use tauri::State;
use tauri_plugin_sql::{DbInstances, DbPool};

use crate::DB_URL;

#[derive(Debug, Deserialize)]
pub struct Statement {
    pub sql: String,
    #[serde(default)]
    pub params: Vec<JsonValue>,
}

/// Runs every statement in one transaction; on any error nothing is written.
pub async fn run_batch(pool: &Pool<Sqlite>, statements: Vec<Statement>) -> Result<(), sqlx::Error> {
    let mut tx = pool.begin().await?;
    for stmt in statements {
        let mut query = sqlx::query(sqlx::AssertSqlSafe(stmt.sql));
        for value in stmt.params {
            query = match value {
                JsonValue::Null => query.bind(None::<String>),
                JsonValue::String(s) => query.bind(s),
                JsonValue::Bool(b) => query.bind(b),
                JsonValue::Number(n) => match n.as_i64() {
                    Some(i) => query.bind(i),
                    None => query.bind(n.as_f64().unwrap_or_default()),
                },
                other => query.bind(other.to_string()),
            };
        }
        query.execute(&mut *tx).await?;
    }
    tx.commit().await
}

#[tauri::command]
pub async fn db_batch(
    instances: State<'_, DbInstances>,
    statements: Vec<Statement>,
) -> Result<(), String> {
    let instances = instances.0.read().await;
    let pool = match instances.get(DB_URL) {
        Some(DbPool::Sqlite(pool)) => pool,
        _ => return Err("database is not loaded".to_string()),
    };
    run_batch(pool, statements).await.map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    async fn pool() -> Pool<Sqlite> {
        let pool = sqlx::sqlite::SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();
        sqlx::query("CREATE TABLE t (id INTEGER PRIMARY KEY, name TEXT NOT NULL)")
            .execute(&pool)
            .await
            .unwrap();
        pool
    }

    fn stmt(sql: &str, params: Vec<JsonValue>) -> Statement {
        Statement {
            sql: sql.into(),
            params,
        }
    }

    async fn count(pool: &Pool<Sqlite>) -> i64 {
        sqlx::query_scalar("SELECT COUNT(*) FROM t")
            .fetch_one(pool)
            .await
            .unwrap()
    }

    #[tokio::test]
    async fn commits_all_statements() {
        let pool = pool().await;
        run_batch(
            &pool,
            vec![
                stmt(
                    "INSERT INTO t (id, name) VALUES ($1, $2)",
                    vec![json!(1), json!("a")],
                ),
                stmt(
                    "INSERT INTO t (id, name) VALUES ($1, $2)",
                    vec![json!(2), json!("b")],
                ),
            ],
        )
        .await
        .unwrap();
        assert_eq!(count(&pool).await, 2);
    }

    #[tokio::test]
    async fn rolls_back_on_error() {
        let pool = pool().await;
        let result = run_batch(
            &pool,
            vec![
                stmt(
                    "INSERT INTO t (id, name) VALUES ($1, $2)",
                    vec![json!(1), json!("a")],
                ),
                // violates NOT NULL
                stmt(
                    "INSERT INTO t (id, name) VALUES ($1, $2)",
                    vec![json!(2), JsonValue::Null],
                ),
            ],
        )
        .await;
        assert!(result.is_err());
        assert_eq!(count(&pool).await, 0);
    }
}
