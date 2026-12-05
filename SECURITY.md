# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| `2.0.x` | Yes |
| `< 2.0` | No — please upgrade to v2.0.0+ |

## Reporting a Vulnerability

If you discover a security or privacy issue in Chill FM (such as a Content Security Policy bypass, unsafe stream handling, permission escalation, or dependency vulnerability):

1. **Please do not open a public GitHub issue** containing exploit details.
2. Use GitHub's **Private Vulnerability Reporting** ("Report a vulnerability" under the **Security** tab of the repository) or contact the repository maintainer directly via GitHub.
3. Include clear reproduction steps, Chrome version, extension version, and potential impact.

We aim to acknowledge reports within 48 hours and release a patched build promptly.

## Security Design Principles

- Manifest V3 with strict `script-src 'self'; object-src 'self'` CSP.
- Zero remote JavaScript, zero external font CDNs, and zero `web_accessible_resources`.
- Minimal permissions (`storage`, `offscreen`) and narrowly scoped host permissions (`https://*.api.radio-browser.info/*`).
