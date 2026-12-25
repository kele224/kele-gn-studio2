/**
 * Plugin backup-json — Export / Import JSON complet isolé par app
 * Signature : # Kele-GN #
 */
export function init(config, loadedPlugins = {}) {
  const storage = loadedPlugins.storage;

  return {
    exportObject() {
      return {
        signature: config.signature || "# Kele-GN #",
        app_id: config.app_id,
        slug: config.slug,
        exportedAt: new Date().toISOString(),
        data: storage ? storage.exportAll() : {}
      };
    },
    exportJson() {
      return JSON.stringify(this.exportObject(), null, 2);
    },
    importJson(raw) {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!parsed || typeof parsed !== "object" || typeof parsed.data !== "object") {
        throw new Error("Format de sauvegarde JSON invalide");
      }
      if (storage) storage.importAll(parsed.data);
      return { importedKeys: Object.keys(parsed.data).length };
    },
    downloadFile(filename = `${config.slug || "app"}-backup.json`) {
      if (typeof document === "undefined") return;
      const blob = new Blob([this.exportJson()], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };
}
