/**
 * Client navigateur pour le backend privé KG-Studio.
 * Aucun jeton GitHub n'est lu ou stocké dans le navigateur.
 */
export function createStudioApi(baseUrl) {
  const apiUrl = String(baseUrl || "").replace(/\/+$/, "");
  let sessionToken = "";

  async function request(path, options = {}) {
    if (!apiUrl) throw new Error("Configure l'URL HTTPS du backend KG-Studio.");
    const response = await fetch(`${apiUrl}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}),
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers
      },
      cache: "no-store"
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      if (response.status === 401) sessionToken = "";
      throw new Error(result.error || `Backend Studio indisponible (${response.status}).`);
    }
    return response.status === 204 ? null : response.json();
  }

  return {
    async login(password) {
      const result = await request("/api/session", {
        method: "POST",
        body: JSON.stringify({ password })
      });
      sessionToken = result.token;
      return true;
    },
    logout() {
      sessionToken = "";
    },
    isAuthenticated() {
      return Boolean(sessionToken);
    },
    async startBuild({ app, stack = "capacitor", html }) {
      if (!app || typeof html !== "string") {
        throw new Error("Application et document HTML sont requis.");
      }
      return request("/api/builds", {
        method: "POST",
        body: JSON.stringify({
          request_id: `kg-${crypto.randomUUID()}`,
          app_id: app.androidId,
          slug: app.slug || app.dir?.replace(/^apps\//, "").replace(/\/$/, ""),
          name: app.name,
          version_name: app.versionName || "1.0.0",
          version_code: String(app.versionCode || 1),
          stack,
          signature: "# Kele-GN #",
          html
        })
      });
    },
    getBuild(requestId) {
      return request(`/api/builds/${encodeURIComponent(requestId)}`);
    },
    async downloadArtifact(requestId, artifactId, fileName) {
      if (!sessionToken) throw new Error("Connecte-toi de nouveau au backend Studio.");
      const response = await fetch(
        `${apiUrl}/api/builds/${encodeURIComponent(requestId)}/artifacts/${encodeURIComponent(artifactId)}`,
        {
          headers: { Authorization: `Bearer ${sessionToken}` },
          cache: "no-store"
        }
      );
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        if (response.status === 401) sessionToken = "";
        throw new Error(result.error || `Téléchargement impossible (${response.status}).`);
      }
      const anchor = document.createElement("a");
      const objectUrl = URL.createObjectURL(await response.blob());
      anchor.href = objectUrl;
      anchor.download = fileName || `kg-studio-${requestId}.zip`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
    }
  };
}

export function makeSingleHtml(files) {
  if (!files || typeof files["index.html"] !== "string") {
    throw new Error("Le projet doit contenir un fichier index.html.");
  }

  let html = files["index.html"];
  html = html.replace(
    /<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/gi,
    (tag, href) => {
      const asset = href.replace(/^\.\//, "");
      const css = files[asset];
      return typeof css === "string" ? `<style>\n${css}\n</style>` : tag;
    }
  );
  html = html.replace(
    /<script\b([^>]*?)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi,
    (tag, before, src, after) => {
      const asset = src.replace(/^\.\//, "");
      const js = files[asset];
      if (typeof js !== "string") return tag;
      const type = `${before} ${after}`.match(/\btype=["']([^"']+)["']/i)?.[1];
      const typeAttribute = type === "module" ? ' type="module"' : "";
      return `<script${typeAttribute}>\n${js.replace(/<\/script/gi, "<\\/script")}\n<\/script>`;
    }
  );
  return html;
}
