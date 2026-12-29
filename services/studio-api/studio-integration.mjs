import { createStudioApi, makeSingleHtml } from "./client.mjs";

const API_URL = import.meta.url.replace(/\/studio-integration\.mjs(?:\?.*)?$/, "");
const APPS_KEY = "kelegn_studio_apps_v1";
const ACTIVE_APP_KEY = "kelegn_studio_active_app_v1";
const TOKEN_KEY = "kelegn_studio_github_pat_v1";
const api = createStudioApi(API_URL);
let busy = false;

function log(message, kind = "info") {
  const target = document.getElementById("buildLog");
  if (!target) return;
  const row = document.createElement("div");
  row.className = "studio-api-log";
  row.dataset.kind = kind;
  row.textContent = `${new Date().toLocaleTimeString()} — ${message}`;
  target.appendChild(row);
  target.scrollTop = target.scrollHeight;
}

function notify(message, failed = false) {
  const toast = document.getElementById("toast");
  if (toast) {
    toast.textContent = message;
    toast.classList.toggle("err", failed);
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 4000);
  } else {
    log(message, failed ? "error" : "info");
  }
}

function currentApp() {
  const apps = JSON.parse(localStorage.getItem(APPS_KEY) || "[]");
  const activeId = localStorage.getItem(ACTIVE_APP_KEY);
  const app = apps.find((entry) => entry.id === activeId) || apps[0];
  if (!app?.files) throw new Error("Aucune application Studio valide n'est sélectionnée.");
  return app;
}

function getPassword() {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.innerHTML = `
      <form method="dialog" style="min-width:min(360px,85vw);padding:20px;background:#161f2e;color:#e8eef7;border:1px solid #2a3a54;border-radius:12px">
        <h2 style="margin:0 0 12px">Connexion sécurisée au build</h2>
        <p style="margin:0 0 12px">Mot de passe Studio (fourni par l'administrateur du backend)</p>
        <input name="password" type="password" required autocomplete="current-password"
          style="width:100%;padding:10px;border-radius:8px;color:#e8eef7;background:#0b0f14;border:1px solid #2a3a54">
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
          <button value="cancel">Annuler</button>
          <button value="login">Continuer</button>
        </div>
      </form>`;
    document.body.appendChild(dialog);
    dialog.addEventListener("close", () => {
      const password = dialog.returnValue === "login"
        ? dialog.querySelector('input[name="password"]').value
        : "";
      dialog.remove();
      resolve(password || null);
    }, { once: true });
    dialog.showModal();
    dialog.querySelector('input[name="password"]').focus();
  });
}

async function ensureLogin() {
  if (api.isAuthenticated()) return;
  const password = await getPassword();
  if (!password) throw new Error("Connexion annulée.");
  await api.login(password);
}

function updateBuildUi(status) {
  const badge = document.getElementById("buildStatusBadge");
  if (badge) {
    badge.className = `badge-status ${status.status === "completed" ? status.conclusion : status.status}`;
    badge.textContent = status.status === "completed"
      ? (status.conclusion === "success" ? "Réussi" : `Échec (${status.conclusion || "erreur"})`)
      : status.status === "in_progress" ? "En cours" : "En attente";
  }

  const info = document.getElementById("buildRunInfo");
  if (info) {
    info.replaceChildren();
    if (status.html_url) {
      const link = document.createElement("a");
      link.href = status.html_url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = `Run #${status.run_number} — Voir GitHub Actions`;
      info.append(link);
    } else {
      info.textContent = `Requête ${status.request_id} — ${status.status}`;
    }
  }

  const artifactsBox = document.getElementById("buildArtifactsBox");
  if (!artifactsBox) return;
  artifactsBox.replaceChildren();
  for (const artifact of status.artifacts || []) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-primary";
    button.textContent = `Télécharger ${artifact.name}`;
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await api.downloadArtifact(status.request_id, artifact.id, `${artifact.name}.zip`);
      } catch (error) {
        notify(error.message, true);
      } finally {
        button.disabled = false;
      }
    });
    artifactsBox.append(button);
  }
}

async function runBuild() {
  if (busy) return;
  busy = true;
  const buildButton = document.getElementById("btnPushAndBuild");
  const pushButton = document.getElementById("btnPushOnly");
  if (buildButton) buildButton.disabled = true;

  try {
    await ensureLogin();
    const app = currentApp();
    const html = makeSingleHtml(app.files);
    const stack = document.getElementById("kgStackSelect")?.value || "capacitor";
    const response = await api.startBuild({
      app,
      html,
      stack
    });
    log(`HTML envoyé au backend sécurisé (${new Blob([html]).size} octets). Aucun commit d'application n'est créé.`, "ok");
    updateBuildUi(response);

    const deadline = Date.now() + 60 * 60 * 1000;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 6000));
      const status = await api.getBuild(response.request_id);
      updateBuildUi(status);
      if (status.status === "completed") {
        if (status.conclusion === "success") {
          log("Build réussi. Télécharge l'artefact affiché ci-dessous.", "ok");
          notify("Compilation terminée.");
        } else {
          log(`Le workflow a terminé avec le statut ${status.conclusion || "inconnu"}.`, "error");
          notify("La compilation a échoué. Consulte le détail GitHub Actions.", true);
        }
        return;
      }
    }
    throw new Error(`Le build ${response.request_id} dépasse une heure; consulte GitHub Actions.`);
  } catch (error) {
    log(error.message, "error");
    notify(error.message, true);
  } finally {
    busy = false;
    if (buildButton) buildButton.disabled = false;
    if (pushButton) pushButton.disabled = true;
  }
}

function blockLegacyAction(id, message) {
  const button = document.getElementById(id);
  button?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    notify(message, true);
  }, true);
}

function install() {
  localStorage.removeItem(TOKEN_KEY);
  const tokenInput = document.getElementById("cfgToken");
  if (tokenInput) {
    tokenInput.value = "";
    tokenInput.disabled = true;
    tokenInput.placeholder = "Non utilisé — authentification sécurisée par le backend";
  }
  const tokenCard = tokenInput?.closest(".card");
  if (tokenCard) tokenCard.hidden = true;
  blockLegacyAction("btnTestGithub", "Le PAT GitHub local est désactivé; le backend utilise le token PAT configuré sur le serveur.");
  blockLegacyAction("btnPushOnly", "L'envoi direct vers apps/ est désactivé. Utilise « Envoyer & Compiler ».");

  const buildButton = document.getElementById("btnPushAndBuild");
  if (buildButton && !document.getElementById("kgStackSelect")) {
    const stackSelect = document.createElement("select");
    stackSelect.id = "kgStackSelect";
    stackSelect.className = "select";
    stackSelect.setAttribute("aria-label", "Stack Android à compiler");
    for (const [value, label] of [
      ["capacitor", "Capacitor"],
      ["kotlin-java", "Kotlin / Java"],
      ["flutter-dart", "Flutter / Dart"],
      ["native-ndk", "Android NDK"],
      ["web-pwa", "Web / PWA"]
    ]) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      stackSelect.append(option);
    }
    buildButton.parentElement?.insertBefore(stackSelect, buildButton);
  }

  document.getElementById("btnPushAndBuild")?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    void runBuild();
  }, true);

  log("Backend KG-Studio sécurisé connecté. Le build transmet le HTML sans commit dans apps/.", "ok");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", install, { once: true });
} else {
  install();
}
