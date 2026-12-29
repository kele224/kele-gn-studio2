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
- `services/studio-api/` : backend Node sans dépendances, client navigateur et image Docker pour KG-Studio
- `.github/workflows/create-app.yml` : création d'une app depuis Actions ou API
- `.github/workflows/kg-studio-build.yml` : pipeline multi-stacks

## Builds Android

Le workflow `KG-Studio Build (Multi-Stack)` construit un APK debug Capacitor, Kotlin/Java, Flutter ou NDK. Les trois dernières stacks sont des enveloppes natives qui embarquent l'app Web dans une WebView; le gabarit Flutter fournit aussi un écran Flutter avec `local_auth`. Ce sont des points de départ compilables, pas des générateurs de code natif arbitraire.

La biométrie utilise l'API système Android. `core/plugins/native-biometric.js` relie Capacitor, Kotlin/NDK et Flutter à cette authentification; l'application peut attendre son résultat avant d'autoriser une action. Les empreintes ne sont jamais exposées à l'application. Le PIN de secours est haché avec PBKDF2; il ne remplace pas Android Keystore pour protéger des secrets. Les autres capacités matérielles (caméra, Bluetooth, NFC, localisation, etc.) nécessitent leurs plugins/modules et permissions propres.

Les quatre stacks produisent une APK debug. Elles produisent aussi une APK et un AAB release signés si les quatre secrets du dépôt `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` et `ANDROID_KEY_PASSWORD` sont configurés. Sans ces secrets, aucun build release n'est publié.

## Envoi de code par KG-Studio externe

KG-Studio envoie son HTML autonome au workflow `KG-Studio Build (Multi-Stack)` via l'événement `repository_dispatch` (`kg-studio-build`). Le workflow valide le projet, crée un workspace temporaire, compile et conserve les artefacts GitHub Actions pour une journée. Il ne crée ni ne modifie `apps/<slug>/` et ne pousse aucun commit. Le champ `html` contient un document HTML complet, avec CSS et JavaScript intégrés, limité à 24 Kio pour tenir dans la limite de taille GitHub après encodage JSON. Les assets séparés et les projets source natifs ne sont pas inclus dans ce contrat.

Le backend est fourni dans `services/studio-api/`; il garde un Personal Access Token GitHub uniquement dans les variables d'environnement du serveur. La page du Studio ne reçoit jamais ce jeton.

Déploie le conteneur avec Node.js 22 et HTTPS (contexte Docker : racine du dépôt, Dockerfile : `services/studio-api/Dockerfile`). Configure ces variables **dans l'hébergeur**, jamais dans le HTML :

Pour Render, utilise le blueprint [`render.yaml`](render.yaml) depuis le tableau de bord Render (`New` -> `Blueprint`). Il configure le conteneur Docker, `/healthz`, le dépôt GitHub et le proxy HTTPS. Les variables marquées `sync: false` doivent être renseignées dans Render avant la première mise en ligne.

- `GITHUB_TOKEN` : Personal Access Token GitHub limité au dépôt `kele224/kele-gn-studio2`, avec `Actions: read/write` et `Contents: write` pour un PAT fine-grained, ou les scopes `repo` et `workflow` pour un classic PAT.
- `KG_STUDIO_PASSWORD` : mot de passe Studio hashé avec scrypt (au moins 14 caractères). Génère le hash localement sans l'ajouter au dépôt :

```sh
read -rsp 'Mot de passe Studio: ' KG_STUDIO_PASSWORD_INPUT; echo
export KG_STUDIO_PASSWORD_INPUT
node services/studio-api/setup-password.mjs
unset KG_STUDIO_PASSWORD_INPUT
```

- `KG_STUDIO_SESSION_SECRET` : clé aléatoire d'au moins 32 octets pour signer les sessions temporaires.
- `KG_STUDIO_ALLOWED_ORIGIN` : origine HTTPS exacte qui sert le Studio, sans chemin (par exemple `https://studio.example.com`).
- `GITHUB_OWNER`, `GITHUB_REPOSITORY`, `GITHUB_BRANCH` (facultatifs; valeurs par défaut : `kele224`, `kele-gn-studio2`, `main`).
- `KG_STUDIO_TRUST_PROXY=true` uniquement si un reverse proxy de confiance remplace `X-Forwarded-For`; sinon garde `false`.
- `PORT` (facultatif; valeur par défaut : `8080`).

L'API propose `POST /api/session` (connexion), `POST /api/builds` (déclenchement), `GET /api/builds/{request_id}` (suivi), `GET /api/builds/{request_id}/artifacts/{artifact_id}` (ZIP de build), `GET /studio-integration.mjs` (adaptateur pour le Studio fourni) et `GET /healthz`. L'adaptateur désactive le PAT local, empêche l'ancien bouton d'écrire dans `apps/`, ajoute le choix des stacks, demande le mot de passe et soumet le HTML assemblé depuis `localStorage`.

Après le déploiement, ajoute cette ligne **après le script existant du Studio et avant `</body>`**; remplace le domaine par celui du backend :

```html
<script type="module" src="https://api.example.com/studio-integration.mjs"></script>
```

Le Studio doit être servi depuis `KG_STUDIO_ALLOWED_ORIGIN` en HTTPS. L'adaptateur ne garde la session qu'en mémoire; il n'expose jamais le PAT GitHub au navigateur. Les assets séparés sont intégrés aux balises `<style>` et `<script>` locales lorsqu'ils sont présents dans le projet de Studio.

Pour les appels directs au workflow, le corps `repository_dispatch` attendu est le suivant :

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
