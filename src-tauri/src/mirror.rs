//! Markdown mirror: writes and removes single `.md` files in the folder the
//! user chose. Names are checked so a file can never land outside it.

use std::path::{Path, PathBuf};

/// A plain `*.md` file name: no folders, no hidden files, not too long.
fn valid_name(name: &str) -> bool {
    name.ends_with(".md")
        && name.len() > 3
        && name.len() <= 200
        && !name.starts_with('.')
        && !name.contains(['/', '\\', '\0'])
        && name != ".."
}

fn target(folder: &str, name: &str) -> Result<PathBuf, String> {
    let dir = Path::new(folder);
    if !dir.is_absolute() || !dir.is_dir() {
        return Err(format!("Mirror folder not found: {folder}"));
    }
    if !valid_name(name) {
        return Err(format!("Not a valid file name: {name}"));
    }
    Ok(dir.join(name))
}

#[tauri::command]
pub fn mirror_write(folder: String, name: String, content: String) -> Result<(), String> {
    let path = target(&folder, &name)?;
    // write to a temp file first so a crash never leaves half a file
    let tmp = path.with_extension("md.tmp");
    std::fs::write(&tmp, content).map_err(|e| e.to_string())?;
    std::fs::rename(&tmp, &path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn mirror_remove(folder: String, name: String) -> Result<(), String> {
    let path = target(&folder, &name)?;
    match std::fs::remove_file(path) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e.to_string()),
        _ => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names() {
        assert!(valid_name("2026-12-14-a-walk.md"));
        for bad in ["../x.md", "a/b.md", "a\\b.md", ".hidden.md", "x.txt", ".md", ""] {
            assert!(!valid_name(bad), "{bad}");
        }
    }

    #[test]
    fn writes_replaces_and_removes() {
        let dir = std::env::temp_dir().join(format!("graphien-mirror-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let folder = dir.to_str().unwrap().to_string();
        mirror_write(folder.clone(), "a.md".into(), "one".into()).unwrap();
        mirror_write(folder.clone(), "a.md".into(), "two".into()).unwrap();
        assert_eq!(std::fs::read_to_string(dir.join("a.md")).unwrap(), "two");
        assert!(mirror_write(folder.clone(), "../a.md".into(), "x".into()).is_err());
        assert!(mirror_write("relative".into(), "a.md".into(), "x".into()).is_err());
        mirror_remove(folder.clone(), "a.md".into()).unwrap();
        mirror_remove(folder.clone(), "a.md".into()).unwrap(); // already gone is fine
        assert!(!dir.join("a.md").exists());
        std::fs::remove_dir_all(dir).unwrap();
    }
}
