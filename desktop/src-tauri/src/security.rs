use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};
use url::{Host, Url};

pub const MAX_STREAM_URL_LEN: usize = 2048;
pub const MAX_STORAGE_KEY_LEN: usize = 64;
pub const MAX_STORAGE_VALUE_BYTES: usize = 512 * 1024; // 512 KB

/// Validates an internet radio stream URL against SSRF, credential injection,
/// control-character smuggling, and non-HTTP(S) schemes.
pub fn validate_stream_url(raw: &str) -> Result<String, String> {
    if raw.is_empty() {
        return Err("Stream URL must not be empty.".to_string());
    }
    if raw.len() > MAX_STREAM_URL_LEN {
        return Err(format!(
            "Stream URL exceeds maximum length of {MAX_STREAM_URL_LEN} bytes."
        ));
    }
    if raw
        .bytes()
        .any(|b| b <= 0x1F || b == 0x7F || b.is_ascii_whitespace())
    {
        return Err("Stream URL contains forbidden control characters or whitespace.".to_string());
    }

    let parsed = Url::parse(raw).map_err(|err| format!("Invalid stream URL: {err}"))?;

    match parsed.scheme() {
        "http" | "https" => {}
        scheme => {
            return Err(format!(
                "Unsupported URL scheme '{scheme}'. Only http and https are allowed."
            ));
        }
    }

    if !parsed.username().is_empty() || parsed.password().is_some() {
        return Err("Stream URL must not contain embedded credentials.".to_string());
    }

    let host = parsed
        .host()
        .ok_or_else(|| "Stream URL must specify a valid host.".to_string())?;

    match host {
        Host::Domain(domain) => validate_domain(domain)?,
        Host::Ipv4(ipv4) => {
            if is_forbidden_ipv4(ipv4) {
                return Err(format!("Stream URL host '{ipv4}' is a restricted IP address."));
            }
        }
        Host::Ipv6(ipv6) => {
            if is_forbidden_ipv6(ipv6) {
                return Err(format!("Stream URL host '{ipv6}' is a restricted IP address."));
            }
        }
    }

    Ok(parsed.to_string())
}

fn validate_domain(domain: &str) -> Result<(), String> {
    let normalized = domain.trim_end_matches('.').to_ascii_lowercase();
    if normalized.is_empty() {
        return Err("Stream URL host must not be empty.".to_string());
    }

    if normalized == "localhost"
        || normalized == "0.0.0.0"
        || normalized.ends_with(".localhost")
        || normalized.ends_with(".local")
        || normalized.ends_with(".internal")
        || normalized.ends_with(".home.arpa")
    {
        return Err(format!("Stream URL host '{domain}' is not permitted."));
    }

    if let Ok(ip) = normalized.parse::<IpAddr>() {
        match ip {
            IpAddr::V4(v4) if is_forbidden_ipv4(v4) => {
                return Err(format!("Stream URL host '{domain}' is a restricted IP address."));
            }
            IpAddr::V6(v6) if is_forbidden_ipv6(v6) => {
                return Err(format!("Stream URL host '{domain}' is a restricted IP address."));
            }
            _ => {}
        }
    }

    Ok(())
}

fn is_forbidden_ipv4(ip: Ipv4Addr) -> bool {
    let octets = ip.octets();
    let is_this_network = octets[0] == 0;
    let is_shared_cgnat = octets[0] == 100 && (octets[1] & 0b1100_0000) == 64;
    let is_benchmark = octets[0] == 198 && (octets[1] == 18 || octets[1] == 19);
    let is_reserved = octets[0] >= 240;

    ip.is_unspecified()
        || ip.is_loopback()
        || ip.is_private()
        || ip.is_link_local()
        || ip.is_broadcast()
        || ip.is_multicast()
        || ip.is_documentation()
        || is_this_network
        || is_shared_cgnat
        || is_benchmark
        || is_reserved
}

fn is_forbidden_ipv6(ip: Ipv6Addr) -> bool {
    let segments = ip.segments();
    let is_unique_local = (segments[0] & 0xfe00) == 0xfc00; // fc00::/7
    let is_link_local = (segments[0] & 0xffc0) == 0xfe80; // fe80::/10

    if let Some(mapped_v4) = ip.to_ipv4_mapped() {
        return is_forbidden_ipv4(mapped_v4);
    }

    // Check deprecated IPv4-compatible IPv6 addresses (::a.b.c.d)
    if segments[0..6] == [0; 6] && !ip.is_unspecified() && !ip.is_loopback() {
        let compat_v4 = Ipv4Addr::new(
            (segments[6] >> 8) as u8,
            (segments[6] & 0xff) as u8,
            (segments[7] >> 8) as u8,
            (segments[7] & 0xff) as u8,
        );
        if is_forbidden_ipv4(compat_v4) {
            return true;
        }
    }

    ip.is_unspecified()
        || ip.is_loopback()
        || ip.is_multicast()
        || is_unique_local
        || is_link_local
}

/// Validates a storage key: 1..=64 characters, strictly ASCII alphanumeric, `_`, or `-`.
pub fn validate_storage_key(key: &str) -> Result<(), String> {
    if key.is_empty() || key.len() > MAX_STORAGE_KEY_LEN {
        return Err(format!(
            "Storage key must be between 1 and {MAX_STORAGE_KEY_LEN} characters."
        ));
    }
    if !key
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
    {
        return Err(
            "Storage key may only contain ASCII letters, digits, underscores, and hyphens."
                .to_string(),
        );
    }
    Ok(())
}

/// Validates a storage value size (maximum 512 KB).
pub fn validate_storage_value(value: &str) -> Result<(), String> {
    if value.len() > MAX_STORAGE_VALUE_BYTES {
        return Err(format!(
            "Storage value exceeds maximum allowed size of {MAX_STORAGE_VALUE_BYTES} bytes."
        ));
    }
    Ok(())
}

/// Validates a widget anchor position string.
pub fn validate_widget_position(position: &str) -> Result<(), String> {
    match position {
        "top-left" | "top-center" | "top-right" => Ok(()),
        other => Err(format!(
            "Invalid widget position '{other}'. Expected 'top-left', 'top-center', or 'top-right'."
        )),
    }
}

/// Validates a theme identifier.
pub fn validate_theme_id(theme_id: &str) -> Result<(), String> {
    validate_storage_key(theme_id)
        .map_err(|_| "Invalid theme identifier.".to_string())
}

/// Validates an inbound remote command from the floating widget or tray.
pub fn validate_remote_command(command: &str) -> Result<(), String> {
    match command {
        "toggle-play"
        | "play"
        | "pause"
        | "next"
        | "prev"
        | "previous"
        | "mute"
        | "toggle-mute"
        | "volume-up"
        | "volume-down"
        | "open-main"
        | "show-main" => Ok(()),
        other => Err(format!("Unsupported remote command '{other}'.")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allows_valid_public_stream_urls() {
        let valid_urls = [
            "https://stream.zeno.fm/0r0xa792kwzuv",
            "http://ice1.somafm.com/groovesalad-128-mp3",
            "https://radio.example.org:8443/live/stream.aac?token=abc123",
            "http://8.8.8.8:8000/stream",
            "https://[2606:4700:4700::1111]/stream",
        ];

        for url in valid_urls {
            let res = validate_stream_url(url);
            assert!(res.is_ok(), "Expected '{url}' to be valid, got: {res:?}");
        }
    }

    #[test]
    fn rejects_disallowed_schemes() {
        let invalid = [
            "file:///etc/passwd",
            "javascript:alert(1)",
            "ftp://stream.example.com/radio.mp3",
            "data:audio/mpeg;base64,AAAA",
            "ws://stream.example.com/live",
        ];
        for url in invalid {
            assert!(validate_stream_url(url).is_err(), "Should reject '{url}'");
        }
    }

    #[test]
    fn rejects_embedded_credentials() {
        assert!(validate_stream_url("https://user:pass@stream.example.com/live").is_err());
        assert!(validate_stream_url("https://user@stream.example.com/live").is_err());
        assert!(validate_stream_url("http://:secret@stream.example.com/live").is_err());
    }

    #[test]
    fn rejects_ssrf_local_and_private_hosts() {
        let ssrf_targets = [
            "http://localhost/stream",
            "http://LOCALHOST:8080/stream",
            "http://localhost./stream",
            "http://sub.localhost/stream",
            "http://printer.local/stream",
            "http://metadata.internal/latest",
            "http://0.0.0.0/stream",
            "http://127.0.0.1:8000/stream",
            "http://127.255.255.254/stream",
            "http://10.0.0.1/stream",
            "http://172.16.0.1/stream",
            "http://172.31.255.255/stream",
            "http://192.168.1.10/stream",
            "http://169.254.169.254/latest/meta-data/",
            "http://100.64.0.1/stream",
            "http://[::1]/stream",
            "http://[fc00::1]/stream",
            "http://[fd12:3456:789a::1]/stream",
            "http://[fe80::1]/stream",
            "http://[::ffff:127.0.0.1]/stream",
            "http://[::ffff:169.254.169.254]/stream",
            "http://[::ffff:192.168.0.1]/stream",
        ];

        for url in ssrf_targets {
            assert!(
                validate_stream_url(url).is_err(),
                "Expected SSRF target '{url}' to be rejected"
            );
        }
    }

    #[test]
    fn rejects_control_chars_whitespace_and_oversized_urls() {
        assert!(validate_stream_url("").is_err());
        assert!(validate_stream_url("https://example.com/live\r\nInjected: 1").is_err());
        assert!(validate_stream_url("https://example.com/live stream").is_err());
        assert!(validate_stream_url("https://example.com/\x00stream").is_err());

        let long_path = "a".repeat(MAX_STREAM_URL_LEN);
        let too_long = format!("https://example.com/{long_path}");
        assert!(validate_stream_url(&too_long).is_err());
    }

    #[test]
    fn validates_storage_key_and_value_bounds() {
        assert!(validate_storage_key("widget_config").is_ok());
        assert!(validate_storage_key("favorites-v1").is_ok());
        assert!(validate_storage_key(&"k".repeat(MAX_STORAGE_KEY_LEN)).is_ok());

        assert!(validate_storage_key("").is_err());
        assert!(validate_storage_key(&"k".repeat(MAX_STORAGE_KEY_LEN + 1)).is_err());
        assert!(validate_storage_key("../escape").is_err());
        assert!(validate_storage_key("bad key").is_err());
        assert!(validate_storage_key("bad.key").is_err());

        assert!(validate_storage_value(&"v".repeat(MAX_STORAGE_VALUE_BYTES)).is_ok());
        assert!(validate_storage_value(&"v".repeat(MAX_STORAGE_VALUE_BYTES + 1)).is_err());
    }
}
