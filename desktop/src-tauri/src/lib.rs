#![forbid(unsafe_code)]

pub mod security;
pub mod state;
pub mod storage;
pub mod tray;
pub mod widget;

use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};

use crate::state::{AppState, PlaybackSnapshot, WidgetConfig, WIDGET_CONFIG_STORAGE_KEY};
use crate::storage::{SecureStore, STORE_FILE_NAME};

pub const EVENT_PLAYBACK_UPDATED: &str = "chillfm://playback-updated";
pub const EVENT_WIDGET_CONFIG_UPDATED: &str = "chillfm://widget-config-updated";
pub const EVENT_REMOTE_COMMAND: &str = "chillfm://remote-command";

#[tauri::command]
fn storage_get(state: State<'_, AppState>, key: String) -> Result<Option<String>, String> {
    state.store.get(&key)
}

#[tauri::command]
fn storage_set(state: State<'_, AppState>, key: String, value: String) -> Result<(), String> {
    state.store.set(key, value)
}

#[tauri::command]
fn storage_remove(state: State<'_, AppState>, key: String) -> Result<(), String> {
    state.store.remove(&key)
}

#[tauri::command]
fn validate_stream_url(url: String) -> Result<String, String> {
    security::validate_stream_url(&url)
}

#[tauri::command]
fn get_playback_snapshot(state: State<'_, AppState>) -> Result<PlaybackSnapshot, String> {
    let guard = state
        .playback
        .lock()
        .map_err(|_| "Playback state lock poisoned.".to_string())?;
    Ok(guard.clone())
}

#[tauri::command]
fn update_playback_snapshot(
    app: AppHandle,
    state: State<'_, AppState>,
    snapshot: PlaybackSnapshot,
) -> Result<PlaybackSnapshot, String> {
    let clean = snapshot.sanitized();
    {
        let mut guard = state
            .playback
            .lock()
            .map_err(|_| "Playback state lock poisoned.".to_string())?;
        *guard = clean.clone();
    }

    app.emit(EVENT_PLAYBACK_UPDATED, &clean)
        .map_err(|err| format!("Failed to emit playback update: {err}"))?;

    Ok(clean)
}

#[tauri::command]
fn send_widget_command(app: AppHandle, command: String) -> Result<(), String> {
    security::validate_remote_command(&command)?;

    if matches!(command.as_str(), "open-main" | "show-main") {
        return reveal_main_window(&app);
    }

    app.emit_to("main", EVENT_REMOTE_COMMAND, &command)
        .map_err(|err| format!("Failed to emit remote command: {err}"))
}

#[tauri::command]
fn get_widget_config(state: State<'_, AppState>) -> Result<WidgetConfig, String> {
    let guard = state
        .widget_config
        .lock()
        .map_err(|_| "Widget config lock poisoned.".to_string())?;
    Ok(guard.clone())
}

#[tauri::command]
fn set_widget_config(
    app: AppHandle,
    state: State<'_, AppState>,
    config: WidgetConfig,
) -> Result<WidgetConfig, String> {
    apply_and_persist_widget_config(&app, &state, config)
}

#[tauri::command]
fn toggle_widget(app: AppHandle) -> Result<bool, String> {
    toggle_widget_state(&app).map(|cfg| cfg.enabled)
}

#[tauri::command]
fn show_main_window(app: AppHandle) -> Result<(), String> {
    reveal_main_window(&app)
}

#[tauri::command]
fn hide_main_window(app: AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "Main window is not available.".to_string())?;
    window
        .hide()
        .map_err(|err| format!("Failed to hide main window: {err}"))
}

#[tauri::command]
fn minimize_main_window(app: AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "Main window is not available.".to_string())?;
    window
        .minimize()
        .map_err(|err| format!("Failed to minimize main window: {err}"))
}

pub(crate) fn reveal_main_window(app: &AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "Main window is not available.".to_string())?;
    let _ = window.unminimize();
    window
        .show()
        .map_err(|err| format!("Failed to show main window: {err}"))?;
    window
        .set_focus()
        .map_err(|err| format!("Failed to focus main window: {err}"))
}

pub(crate) fn toggle_widget_state(app: &AppHandle) -> Result<WidgetConfig, String> {
    let state = app.state::<AppState>();
    let next = {
        let guard = state
            .widget_config
            .lock()
            .map_err(|_| "Widget config lock poisoned.".to_string())?;
        let mut updated = guard.clone();
        updated.enabled = !updated.enabled;
        updated
    };

    apply_and_persist_widget_config(app, &state, next)
}

fn apply_and_persist_widget_config(
    app: &AppHandle,
    state: &AppState,
    config: WidgetConfig,
) -> Result<WidgetConfig, String> {
    config.validate()?;

    let serialized = serde_json::to_string(&config)
        .map_err(|err| format!("Failed to serialize widget config: {err}"))?;
    state
        .store
        .set(WIDGET_CONFIG_STORAGE_KEY.to_string(), serialized)?;

    {
        let mut guard = state
            .widget_config
            .lock()
            .map_err(|_| "Widget config lock poisoned.".to_string())?;
        *guard = config.clone();
    }

    widget::apply_widget_config(app, &config)?;

    app.emit(EVENT_WIDGET_CONFIG_UPDATED, &config)
        .map_err(|err| format!("Failed to emit widget config update: {err}"))?;

    Ok(config)
}

fn load_saved_widget_config(store: &SecureStore) -> WidgetConfig {
    match store.get(WIDGET_CONFIG_STORAGE_KEY) {
        Ok(Some(raw)) => match serde_json::from_str::<WidgetConfig>(&raw) {
            Ok(cfg) if cfg.validate().is_ok() => cfg,
            Ok(_) => {
                eprintln!("[chill-fm] Saved widget config failed validation; using defaults.");
                WidgetConfig::default()
            }
            Err(err) => {
                eprintln!("[chill-fm] Failed to parse saved widget config ({err}); using defaults.");
                WidgetConfig::default()
            }
        },
        _ => WidgetConfig::default(),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();

    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            let _ = reveal_main_window(app);
        }));
    }

    builder
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                match window.label() {
                    "main" => {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                    "widget" => {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                    _ => {}
                }
            }
        })
        .setup(|app| {
            let app_data_dir = app.path().app_data_dir()?;
            let store_path = app_data_dir.join(STORE_FILE_NAME);
            let store = SecureStore::open(store_path).map_err(std::io::Error::other)?;

            let initial_widget_config = load_saved_widget_config(&store);
            app.manage(AppState::new(store, initial_widget_config.clone()));

            tray::init_tray(app.handle())?;

            if let Err(err) = widget::apply_widget_config(app.handle(), &initial_widget_config) {
                eprintln!("[chill-fm] Initial widget layout warning: {err}");
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            storage_get,
            storage_set,
            storage_remove,
            validate_stream_url,
            get_playback_snapshot,
            update_playback_snapshot,
            send_widget_command,
            get_widget_config,
            set_widget_config,
            toggle_widget,
            show_main_window,
            hide_main_window,
            minimize_main_window,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Chill FM Desktop");
}
