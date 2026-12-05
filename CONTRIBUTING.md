# Contributing to Chill FM

Thank you for your interest in improving **Chill FM**! Contributions of bug fixes, UI polish, translations, tests, and documentation are welcome.

## Development Workflow

1. Fork the repository and create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Install dependencies (`Node.js 20+`):
   ```bash
   npm install
   ```
3. Make focused, well-typed changes following the existing architecture (`src/components`, `src/context`, `src/services`, `src/storage`).
4. Verify everything passes locally before opening a Pull Request:
   ```bash
   npm run lint
   npm run typecheck
   npm run build
   npm test
   ```
5. Test your unpacked `dist/` folder directly in Google Chrome (`chrome://extensions/` → **Load unpacked**).

## Coding & Privacy Standards

- **Privacy First**: Never add analytics, tracking pixels, external font CDNs, or unnecessary Chrome permissions.
- **MV3 Strictness**: No remote code execution, no `eval()`, and no broad `<all_urls>` host permissions.
- **Accessibility**: Maintain keyboard operability, ARIA labels, and WCAG AA contrast in both Dark and Light modes.
- **Translations**: When adding UI strings, add keys to `src/i18n/I18nProvider.tsx` across all supported locales (`en`, `ar`, `fr`, `es`, `de`).

## Pull Request Checklist

- [ ] `npm run lint`, `npm run typecheck`, `npm run build`, and `npm test` all pass with zero warnings.
- [ ] UI changes verified in both **Dark** and **Light** modes (and compact `340×480` layout).
- [ ] No secrets, `.env` files, or build outputs committed.
