/**
 * Dépôt Universel — Chargeur dynamique de plugins
 * Signature : # Kele-GN #
 * Contrat : chaque plugin exporte init(config, loadedPlugins)
 */
export async function loadApp(configUrl = "./config.json") {
  let config = {};
  try {
    const res = await fetch(configUrl, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status} sur ${configUrl}`);
    config = await res.json();
  } catch (err) {
    console.error("[core/loader] Impossible de charger config.json :", err);
    return { config, plugins: {}, errors: [{ plugin: "config", error: String(err) }] };
  }

  const pluginNames = Array.isArray(config.plugins) ? config.plugins : [];
  const plugins = {};
  const errors = [];
  const basePath = config.corePath || "../../core/plugins";
  const appBaseUrl = typeof document !== "undefined" && document.baseURI
    ? document.baseURI
    : import.meta.url;
  const pluginBaseUrl = new URL(
    basePath.endsWith("/") ? basePath : `${basePath}/`,
    appBaseUrl
  );

  for (const rawName of pluginNames) {
    const name = String(rawName).trim().replace(/\.js$/, "");
    if (!/^[a-z0-9-]+$/i.test(name)) {
      errors.push({ plugin: rawName, error: "Nom de plugin invalide" });
      continue;
    }
    try {
      const mod = await import(new URL(`${name}.js`, pluginBaseUrl).href);
      if (typeof mod.init !== "function") {
        throw new Error(`Le plugin "${name}" n'exporte pas init(config, loadedPlugins)`);
      }
      const instance = await mod.init(config, plugins);
      plugins[name] = instance ?? { ready: true };
    } catch (err) {
      console.warn(`[core/loader] Plugin "${name}" désactivé (résilience) :`, err);
      errors.push({ plugin: name, error: String(err) });
    }
  }

  if (typeof window !== "undefined") {
    window.__KG_APP__ = {
      signature: config.signature || "# Kele-GN #",
      config,
      plugins,
      errors
    };
  }

  return { config, plugins, errors };
}
