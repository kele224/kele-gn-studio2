# mon-usine-apps — Dépôt Universel

Signature : `# Kele-GN #`

Dépôt modulaire (Template Repository + Plugins) destiné à générer des applications Web/PWA et à produire des APK Android depuis les stacks Capacitor, Kotlin, Flutter et NDK **sans jamais modifier `core/`**.

> **Note** : KG-Studio est un outil externe et ne réside **pas** dans ce dépôt.

## Arborescence

- `core/loader.js` : chargeur dynamique piloté par `config.json`
- `core/plugins/` : plugins résilients et isolés par `slug`/`app_id`, dont l'adaptateur biométrique natif
- `template-app/` : gabarit standard (`__APP_SLUG__`, `__APP_NAME__`, `__APP_ID__`, `__APP_SIGNATURE__`)
- `template-native/` : enveloppes Android Kotlin/Java, Flutter et NDK avec authentification biométrique native
- `apps/<slug>/` : applications générées et isolées
- `scripts/create-app.mjs` : script d'initialisation sécurisé (UTF-8, anti-écrasement)
- `scripts/prepare-android-build.mjs` : prépare les projets Android natifs temporaires depuis `apps/<slug>/`
- `.github/workflows/create-app.yml` : création d'une app depuis Actions ou API
- `.github/workflows/kg-studio-build.yml` : pipeline multi-stacks

## Builds Android

Le workflow `KG-Studio Build (Multi-Stack)` construit un APK debug Capacitor, Kotlin/Java, Flutter ou NDK. Les trois dernières stacks sont des enveloppes natives qui embarquent l'app Web dans une WebView; le gabarit Flutter fournit aussi un écran Flutter avec `local_auth`. Ce sont des points de départ compilables, pas des générateurs de code natif arbitraire.

La biométrie utilise l'API système Android. `core/plugins/native-biometric.js` relie Capacitor, Kotlin/NDK et Flutter à cette authentification; l'application peut attendre son résultat avant d'autoriser une action. Les empreintes ne sont jamais exposées à l'application. Le PIN de secours est haché avec PBKDF2; il ne remplace pas Android Keystore pour protéger des secrets. Les autres capacités matérielles (caméra, Bluetooth, NFC, localisation, etc.) nécessitent leurs plugins/modules et permissions propres.

Les quatre stacks produisent une APK debug. Elles produisent aussi une APK et un AAB release signés si les quatre secrets du dépôt `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` et `ANDROID_KEY_PASSWORD` sont configurés. Sans ces secrets, aucun build release n'est publié.

## Envoi de code par KG-Studio externe

KG-Studio envoie son HTML autonome au workflow `KG-Studio Build (Multi-Stack)` via l'événement `repository_dispatch` (`kg-studio-build`). Le workflow valide le projet, crée un workspace temporaire, compile et conserve les artefacts GitHub Actions pour une journée. Il ne crée ni ne modifie `apps/<slug>/` et ne pousse aucun commit. Le champ `html` contient un document HTML complet, avec CSS et JavaScript intégrés, limité à 24 Kio pour tenir dans la limite de taille GitHub après encodage JSON. Les assets séparés et les projets source natifs ne sont pas inclus dans ce contrat.

Le backend de KG-Studio doit s'authentifier avec un jeton d'installation GitHub App à courte durée de vie ayant `Contents: write` pour déclencher le dépôt et `Actions: read` pour suivre le build/télécharger l'artefact; ne jamais placer de jeton GitHub dans le HTML ou le navigateur. Envoyer le corps suivant à `POST https://api.github.com/repos/kele224/kele-gn-studio2/dispatches` avec `Accept: application/vnd.github+json` et `X-GitHub-Api-Version: 2022-11-28` :

```json
{
  "event_type": "kg-studio-build",
  "client_payload": {
    "request_id": "studio-01JXYZ",
    "app_id": "com.example.monapp",
    "slug": "mon-app",
    "name": "Mon application",
    "version_name": "1.0.0",
    "version_code": "1",
    "stack": "capacitor",
    "signature": "# Kele-GN #",
    "html": "<!doctype html><html lang=\"fr\"><head><meta charset=\"utf-8\"><title>Mon application</title></head><body><h1>Bonjour</h1></body></html>"
  }
}
```

Le backend garde `request_id`, repère l'exécution correspondante (son nom de workflow contient cet identifiant), attend sa conclusion et télécharge l'artefact de cette exécution via l'API Actions. Le dépôt ne connaît pas le Studio et aucun appel GitHub authentifié n'est fait depuis sa page HTML. Sans `html`, le workflow conserve le mode historique fondé sur une app déjà présente dans `apps/<slug>/`.

Le bootstrap ajouté au document expose `window.KGNativeBiometric`. Une action de l'app peut appeler `await window.KGNativeBiometric.authenticate({ reason: "Confirmer l'action" })`; l'appel réussit après confirmation système ou lève une erreur si l'utilisateur annule ou si l'appareil ne peut pas authentifier. Le code envoyé doit autoriser ou refuser explicitement l'action en fonction de cette promesse.
