# Third-party notices
| Component | Use | License |
|---|---|---|
| Firebase JS SDK (`firebase`) | Firebase AI Logic, App Check | Apache-2.0 |
| pdf.js (`pdfjs-dist`) | reads text from PDFs on the device (lazy-loaded, bundled, no network) | Apache-2.0 |
| Mammoth (`mammoth`) and its dependencies (jszip used under MIT, lop, underscore, xmlbuilder, argparse, base64-js, dingbat-to-unicode) | reads text from Word .docx on the device | BSD-2-Clause / MIT |
| Mermaid CLI (`@mermaid-js/mermaid-cli`, development tool only, not bundled; renders `docs/diagrams/*.mmd` to `docs/images/*.png`) | diagram images | MIT |
| Vite | build/dev server | MIT |
| Vitest | unit tests | MIT |
| TypeScript | type checking | Apache-2.0 |
| Playwright (not in package.json; used by `tests/e2e.mjs`) | end-to-end test | Apache-2.0 |
The QR code image `docs/images/live-app-qr.png` was generated with the Python `qrcode` library (BSD) and is documentation only. Screenshots in `docs/screenshots/` are of this app (synthetic data). No other images, fonts, audio or datasets from third parties are bundled. Verify versions against `package-lock.json`.
