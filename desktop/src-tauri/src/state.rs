use serde::{Deserialize, Serialize};
use std::sync::Mutex;

use crate::security::{validate_theme_id, validate_widget_position};
use crate::storage::SecureStore;

pub const WIDGET_CONFIG_STORAGE_KEY: &str = "widget_config";

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PlaybackSnapshot {
    #[serde(default = "default_status")]
    pub status: String,
    #[serde(default)]
    pub station_uuid: Option<String>,
    #[serde(default)]
    pub station_name: String,
    #[serde(default)]
    pub country: String,
    #[serde(default)]
    pub frequency: String,
    #[serde(default = "default_volume")]
    pub volume: f64,
    #[serde(default)]
    pub is_muted: bool,
}

fn default_status() -> String {
    "idle".to_string()
}

fn default_volume() -> f64 {
    0.8
}

impl Default for PlaybackSnapshot {
    fn default() -> Self {
        Self {
            status: default_status(),
            station_uuid: None,
            station_name: String::new(),
            country: String::new(),
            frequency: String::new(),
            volume: default_volume(),
            is_muted: false,
        }
    }
}

impl PlaybackSnapshot {
    /// Sanitizes untrusted playback fields before storing or broadcasting.
    pub fn sanitized(mut self) -> Self {
        self.status = truncate_str(&self.status, 32);
        self.station_uuid = self.station_uuid.map(|u| truncate_str(&u, 128));
        self.station_name = truncate_str(&self.station_name, 160);
        self.country = truncate_str(&self.country, 80);
        self.frequency = truncate_str(&self.frequency, 32);
        self.volume = if self.volume.is_finite() {
            self.volume.clamp(0.0, 1.0)
        } else {
            default_volume()
        };
        self
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct WidgetConfig {
    #[serde(default = "default_true")]
    pub enabled: bool,
    #[serde(default = "default_true")]
    pub always_on_top: bool,
    #[serde(default = "default_position")]
    pub position: String,
    #[serde(default = "default_theme_id")]
    pub theme_id: String,
    #[serde(default)]
    pub compact: bool,
}

fn default_true() -> bool {
    true
}

fn default_position() -> String {
    "top-center".to_string()
}

fn default_theme_id() -> String {
    "electric-blue".to_string()
}

impl Default for WidgetConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            always_on_top: true,
            position: default_position(),
            theme_id: default_theme_id(),
            compact: false,
        }
    }
}

impl WidgetConfig {
    pub fn validate(&self) -> Result<(), String> {
        validate_widget_position(&self.position)?;
        validate_theme_id(&self.theme_id)?;
        Ok(())
    }
}

pub struct AppState {
    pub playback: Mutex<PlaybackSnapshot>,
    pub widget_config: Mutex<WidgetConfig>,
    pub store: SecureStore,
}

impl AppState {
    pub fn new(store: SecureStore, initial_widget_config: WidgetConfig) -> Self {
        Self {
            playback: Mutex::new(PlaybackSnapshot::default()),
            widget_config: Mutex::new(initial_widget_config),
            store,
        }
    }
}

fn truncate_str(input: &str, max_chars: usize) -> String {
    input.chars().take(max_chars).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn widget_config_defaults_match_spec() {
        let cfg = WidgetConfig::default();
        assert!(cfg.enabled);
        assert!(cfg.always_on_top);
        assert_eq!(cfg.position, "top-center");
        assert_eq!(cfg.theme_id, "electric-blue");
        assert!(!cfg.compact);
        assert!(cfg.validate().is_ok());
    }

    #[test]
    fn playback_snapshot_sanitizes_volume_and_lengths() {
        let snap = PlaybackSnapshot {
            status: "playing".to_string(),
            station_uuid: Some("abc".to_string()),
            station_name: "x".repeat(300),
            country: "Japan".to_string(),
            frequency: "89.7 FM".to_string(),
            volume: 2.5,
            is_muted: false,
        }
        .sanitized();

        assert_eq!(snap.volume, 1.0);
        assert_eq!(snap.station_name.len(), 160);

        let nan_snap = PlaybackSnapshot {
            volume: f64::NAN,
            ..PlaybackSnapshot::default()
        }
        .sanitized();
        assert_eq!(nan_snap.volume, 0.8);
    }
}
