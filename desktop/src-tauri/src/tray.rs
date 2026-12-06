use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter};

use crate::{reveal_main_window, toggle_widget_state, EVENT_REMOTE_COMMAND};

const TRAY_ID: &str = "chill-fm-tray";
const MENU_PLAY_PAUSE: &str = "play_pause";
const MENU_NEXT: &str = "next";
const MENU_TOGGLE_WIDGET: &str = "toggle_widget";
const MENU_SHOW_MAIN: &str = "show_main";
const MENU_QUIT: &str = "quit";

pub fn init_tray(app: &AppHandle) -> tauri::Result<()> {
    let play_pause = MenuItem::with_id(app, MENU_PLAY_PAUSE, "Play / Pause", true, None::<&str>)?;
    let next = MenuItem::with_id(app, MENU_NEXT, "Next Station", true, None::<&str>)?;
    let sep_1 = PredefinedMenuItem::separator(app)?;
    let toggle_widget = MenuItem::with_id(
        app,
        MENU_TOGGLE_WIDGET,
        "Toggle Desktop Widget",
        true,
        None::<&str>,
    )?;
    let show_main = MenuItem::with_id(app, MENU_SHOW_MAIN, "Show Chill FM", true, None::<&str>)?;
    let sep_2 = PredefinedMenuItem::separator(app)?;
    let quit = MenuItem::with_id(app, MENU_QUIT, "Quit Chill FM", true, None::<&str>)?;

    let menu = Menu::with_items(
        app,
        &[
            &play_pause,
            &next,
            &sep_1,
            &toggle_widget,
            &show_main,
            &sep_2,
            &quit,
        ],
    )?;

    let icon = match app.default_window_icon() {
        Some(default_icon) => default_icon.clone(),
        None => Image::from_bytes(include_bytes!("../icons/32x32.png"))?,
    };

    TrayIconBuilder::with_id(TRAY_ID)
        .icon(icon)
        .tooltip("Chill FM — Ambient & Lo-Fi Radio")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app_handle, event| match event.id.as_ref() {
            MENU_PLAY_PAUSE => {
                let _ = app_handle.emit_to("main", EVENT_REMOTE_COMMAND, "toggle-play");
            }
            MENU_NEXT => {
                let _ = app_handle.emit_to("main", EVENT_REMOTE_COMMAND, "next");
            }
            MENU_TOGGLE_WIDGET => {
                if let Err(err) = toggle_widget_state(app_handle) {
                    eprintln!("[chill-fm] Tray failed to toggle widget: {err}");
                }
            }
            MENU_SHOW_MAIN => {
                if let Err(err) = reveal_main_window(app_handle) {
                    eprintln!("[chill-fm] Tray failed to show main window: {err}");
                }
            }
            MENU_QUIT => {
                app_handle.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let _ = reveal_main_window(tray.app_handle());
            }
        })
        .build(app)?;

    Ok(())
}
