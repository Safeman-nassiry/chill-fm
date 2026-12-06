use std::collections::HashMap;
use std::fs::{self, File};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use crate::security::{validate_storage_key, validate_storage_value};

pub const STORE_FILE_NAME: &str = "chill-fm-store.json";
pub const MAX_STORE_FILE_BYTES: usize = 2 * 1024 * 1024; // 2 MB

/// Thread-safe, atomic JSON key-value store backed by `<app_data_dir>/chill-fm-store.json`.
pub struct SecureStore {
    path: PathBuf,
    data: Mutex<HashMap<String, String>>,
}

impl SecureStore {
    /// Opens or initializes the store at `path`, automatically recovering cleanly
    /// if an existing file is corrupted or exceeds size bounds.
    pub fn open(path: PathBuf) -> Result<Self, String> {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)
                .map_err(|err| format!("Failed to create storage directory: {err}"))?;
        }

        let loaded = load_store_map(&path);
        Ok(Self {
            path,
            data: Mutex::new(loaded),
        })
    }

    pub fn get(&self, key: &str) -> Result<Option<String>, String> {
        validate_storage_key(key)?;
        let guard = self
            .data
            .lock()
            .map_err(|_| "Storage lock poisoned.".to_string())?;
        Ok(guard.get(key).cloned())
    }

    pub fn set(&self, key: String, value: String) -> Result<(), String> {
        validate_storage_key(&key)?;
        validate_storage_value(&value)?;

        let mut guard = self
            .data
            .lock()
            .map_err(|_| "Storage lock poisoned.".to_string())?;

        let mut next = guard.clone();
        next.insert(key, value);

        let serialized = serialize_and_check_size(&next)?;
        write_atomic(&self.path, &serialized)?;
        *guard = next;
        Ok(())
    }

    pub fn remove(&self, key: &str) -> Result<(), String> {
        validate_storage_key(key)?;

        let mut guard = self
            .data
            .lock()
            .map_err(|_| "Storage lock poisoned.".to_string())?;

        if !guard.contains_key(key) {
            return Ok(());
        }

        let mut next = guard.clone();
        next.remove(key);

        let serialized = serialize_and_check_size(&next)?;
        write_atomic(&self.path, &serialized)?;
        *guard = next;
        Ok(())
    }
}

fn load_store_map(path: &Path) -> HashMap<String, String> {
    let metadata = match fs::metadata(path) {
        Ok(meta) => meta,
        Err(_) => return HashMap::new(),
    };

    if metadata.len() as usize > MAX_STORE_FILE_BYTES {
        eprintln!(
            "[chill-fm] Store file exceeds {MAX_STORE_FILE_BYTES} bytes; resetting to clean state."
        );
        return HashMap::new();
    }

    let raw = match fs::read_to_string(path) {
        Ok(content) => content,
        Err(err) => {
            eprintln!("[chill-fm] Failed to read store file ({err}); starting with empty store.");
            return HashMap::new();
        }
    };

    match serde_json::from_str::<HashMap<String, String>>(&raw) {
        Ok(map) => map
            .into_iter()
            .filter(|(k, v)| validate_storage_key(k).is_ok() && validate_storage_value(v).is_ok())
            .collect(),
        Err(err) => {
            eprintln!(
                "[chill-fm] Store file contained corrupted JSON ({err}); recovering with empty store."
            );
            HashMap::new()
        }
    }
}

fn serialize_and_check_size(map: &HashMap<String, String>) -> Result<Vec<u8>, String> {
    let bytes = serde_json::to_vec(map)
        .map_err(|err| format!("Failed to serialize store contents: {err}"))?;
    if bytes.len() > MAX_STORE_FILE_BYTES {
        return Err(format!(
            "Store size exceeds maximum limit of {MAX_STORE_FILE_BYTES} bytes."
        ));
    }
    Ok(bytes)
}

fn write_atomic(target: &Path, payload: &[u8]) -> Result<(), String> {
    let tmp_path = temp_path_for(target);

    let write_res = (|| -> Result<(), String> {
        let mut file = File::create(&tmp_path)
            .map_err(|err| format!("Failed to create temporary store file: {err}"))?;

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let perms = fs::Permissions::from_mode(0o600);
            file.set_permissions(perms)
                .map_err(|err| format!("Failed to set 0600 permissions on store file: {err}"))?;
        }

        file.write_all(payload)
            .map_err(|err| format!("Failed to write store payload: {err}"))?;
        file.sync_all()
            .map_err(|err| format!("Failed to sync temporary store file: {err}"))?;
        Ok(())
    })();

    if let Err(err) = write_res {
        let _ = fs::remove_file(&tmp_path);
        return Err(err);
    }

    if let Err(err) = fs::rename(&tmp_path, target) {
        let _ = fs::remove_file(&tmp_path);
        return Err(format!("Failed to atomically commit store file: {err}"));
    }

    Ok(())
}

fn temp_path_for(target: &Path) -> PathBuf {
    let mut os = target.as_os_str().to_os_string();
    os.push(".tmp");
    PathBuf::from(os)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU64, Ordering};

    static TEST_COUNTER: AtomicU64 = AtomicU64::new(0);

    fn unique_test_store_path(name: &str) -> PathBuf {
        let id = TEST_COUNTER.fetch_add(1, Ordering::Relaxed);
        let pid = std::process::id();
        std::env::temp_dir()
            .join(format!("chill-fm-store-test-{pid}-{id}-{name}"))
            .join(STORE_FILE_NAME)
    }

    fn cleanup(path: &Path) {
        if let Some(parent) = path.parent() {
            let _ = fs::remove_dir_all(parent);
        }
    }

    #[test]
    fn read_write_remove_and_persist() {
        let path = unique_test_store_path("rw");
        {
            let store = SecureStore::open(path.clone()).expect("open store");
            assert_eq!(store.get("theme").unwrap(), None);

            store
                .set("theme".to_string(), "electric-blue".to_string())
                .expect("set theme");
            assert_eq!(
                store.get("theme").unwrap(),
                Some("electric-blue".to_string())
            );

            store
                .set("volume".to_string(), "0.8".to_string())
                .expect("set volume");
        }

        // Reopen from disk to confirm durability
        {
            let store = SecureStore::open(path.clone()).expect("reopen store");
            assert_eq!(
                store.get("theme").unwrap(),
                Some("electric-blue".to_string())
            );
            assert_eq!(store.get("volume").unwrap(), Some("0.8".to_string()));

            store.remove("theme").expect("remove theme");
            assert_eq!(store.get("theme").unwrap(), None);
            assert_eq!(store.get("volume").unwrap(), Some("0.8".to_string()));
        }

        // Verify no leftover .tmp file
        assert!(!temp_path_for(&path).exists());
        cleanup(&path);
    }

    #[test]
    fn recovers_gracefully_from_corrupted_json() {
        let path = unique_test_store_path("corrupt");
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(&path, "{not valid json!!!").unwrap();

        let store = SecureStore::open(path.clone()).expect("recover from corruption");
        assert_eq!(store.get("anything").unwrap(), None);

        store
            .set("recovered".to_string(), "yes".to_string())
            .expect("write after recovery");
        assert_eq!(store.get("recovered").unwrap(), Some("yes".to_string()));

        cleanup(&path);
    }

    #[test]
    fn enforces_key_validation_and_total_size_cap() {
        let path = unique_test_store_path("bounds");
        let store = SecureStore::open(path.clone()).expect("open store");

        assert!(store.set("invalid key!".to_string(), "x".to_string()).is_err());

        // Fill up to near 2 MB using 500 KB chunks; 5th chunk must fail cleanly without corrupting state
        let chunk = "a".repeat(500 * 1024);
        for i in 0..4 {
            store
                .set(format!("chunk_{i}"), chunk.clone())
                .expect("within 2 MB cap");
        }
        assert!(store.set("chunk_4".to_string(), chunk).is_err());
        assert_eq!(store.get("chunk_4").unwrap(), None);
        assert!(store.get("chunk_0").unwrap().is_some());

        cleanup(&path);
    }
}
