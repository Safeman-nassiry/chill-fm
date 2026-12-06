use tauri::{AppHandle, LogicalSize, Manager, PhysicalPosition, Position, Size};

use crate::state::WidgetConfig;

pub const WIDGET_WIDTH: f64 = 348.0;
pub const WIDGET_HEIGHT: f64 = 76.0;
pub const COMPACT_WIDTH: f64 = 280.0;
pub const COMPACT_HEIGHT: f64 = 64.0;
pub const TOP_MARGIN_LOGICAL: f64 = 14.0;
pub const SIDE_MARGIN_LOGICAL: f64 = 18.0;

/// Computes the target physical `(x, y)` coordinates for the floating widget window
/// on a monitor with the given origin, physical width, and DPI scale factor.
pub fn compute_widget_position(
    monitor_x: i32,
    monitor_y: i32,
    monitor_width: u32,
    scale_factor: f64,
    logical_width: f64,
    position: &str,
) -> (i32, i32) {
    let scale = if scale_factor.is_finite() && scale_factor > 0.0 {
        scale_factor
    } else {
        1.0
    };

    let width_phys = (logical_width * scale).round() as i32;
    let top_margin_phys = (TOP_MARGIN_LOGICAL * scale).round() as i32;
    let side_margin_phys = (SIDE_MARGIN_LOGICAL * scale).round() as i32;
    let screen_width = monitor_width as i32;

    let x = match position {
        "top-left" => monitor_x + side_margin_phys,
        "top-right" => monitor_x + (screen_width - width_phys - side_margin_phys).max(0),
        _ => monitor_x + ((screen_width - width_phys) / 2).max(0),
    };
    let y = monitor_y + top_margin_phys;

    (x, y)
}

/// Applies always-on-top, size, screen anchor position, and visibility to the `widget` window.
pub fn apply_widget_config(app: &AppHandle, config: &WidgetConfig) -> Result<(), String> {
    config.validate()?;

    let window = app
        .get_webview_window("widget")
        .ok_or_else(|| "Widget window is not available.".to_string())?;

    let (width, height) = if config.compact {
        (COMPACT_WIDTH, COMPACT_HEIGHT)
    } else {
        (WIDGET_WIDTH, WIDGET_HEIGHT)
    };

    window
        .set_always_on_top(config.always_on_top)
        .map_err(|err| format!("Failed to set widget always-on-top: {err}"))?;

    window
        .set_size(Size::Logical(LogicalSize::new(width, height)))
        .map_err(|err| format!("Failed to resize widget window: {err}"))?;

    if let Ok(Some(monitor)) = window.primary_monitor() {
        let mon_pos = monitor.position();
        let mon_size = monitor.size();
        let (x, y) = compute_widget_position(
            mon_pos.x,
            mon_pos.y,
            mon_size.width,
            monitor.scale_factor(),
            width,
            &config.position,
        );
        window
            .set_position(Position::Physical(PhysicalPosition::new(x, y)))
            .map_err(|err| format!("Failed to position widget window: {err}"))?;
    }

    if config.enabled {
        window
            .show()
            .map_err(|err| format!("Failed to show widget window: {err}"))?;
    } else {
        window
            .hide()
            .map_err(|err| format!("Failed to hide widget window: {err}"))?;
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn computes_positions_at_1x_scale() {
        assert_eq!(
            compute_widget_position(0, 0, 1920, 1.0, WIDGET_WIDTH, "top-left"),
            (18, 14)
        );
        assert_eq!(
            compute_widget_position(0, 0, 1920, 1.0, WIDGET_WIDTH, "top-center"),
            ((1920 - 348) / 2, 14)
        );
        assert_eq!(
            compute_widget_position(0, 0, 1920, 1.0, WIDGET_WIDTH, "top-right"),
            (1920 - 348 - 18, 14)
        );
    }

    #[test]
    fn computes_positions_at_hidpi_scale_and_offset_monitor() {
        // 2x Retina display offset at (100, 50), 3840 physical width, compact 280px logical
        let (x, y) = compute_widget_position(100, 50, 3840, 2.0, COMPACT_WIDTH, "top-right");
        // width_phys = 560, side_margin_phys = 36, top_margin_phys = 28
        assert_eq!(x, 100 + 3840 - 560 - 36);
        assert_eq!(y, 50 + 28);
    }
}
