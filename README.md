# mon-usine-apps — Dépôt Universel

Signature : `# Kele-GN #`

Dépôt modulaire (Template Repository + Plugins) destiné à générer et compiler des applications Web/PWA et Android (WebView, Capacitor, Kotlin/Java, Flutter/Dart, NDK) **sans jamais modifier `core/`**.

> **Note** : KG-Studio est un outil externe et ne réside **pas** dans ce dépôt.

## Arborescence

- `core/loader.js` : chargeur dynamique piloté par `config.json`
- `core/plugins/` : 11 plugins résilients et isolés par `slug`/`app_id`
- `template-app/` : gabarit standard (`__APP_SLUG__`, `__APP_NAME__`, `__APP_ID__`, `__APP_SIGNATURE__`)
- `apps/<slug>/` : applications générées et isolées
- `scripts/create-app.mjs` : script d'initialisation sécurisé (UTF-8, anti-écrasement)
- `.github/workflows/create-app.yml` : création d'une app depuis Actions ou API
- `.github/workflows/kg-studio-build.yml` : pipeline multi-stacks
