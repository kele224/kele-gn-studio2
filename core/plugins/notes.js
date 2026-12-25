/**
 * Plugin notes — Bloc-notes multi-pages avec export texte/JSON
 * Signature : # Kele-GN #
 */
export function init(config, loadedPlugins = {}) {
  const storage = loadedPlugins.storage;
  const KEY = "notes_pages";

  const getAll = () => (storage ? storage.get(KEY, []) : []);
  const saveAll = (list) => (storage ? storage.set(KEY, list) : false);

  return {
    list: getAll,
    create(title = "Note", content = "") {
      const list = getAll();
      const page = { id: `note-${Date.now()}`, title, content, updatedAt: new Date().toISOString() };
      list.unshift(page);
      saveAll(list);
      return page;
    },
    update(id, patch = {}) {
      const list = getAll().map((p) =>
        p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      );
      saveAll(list);
      return list.find((p) => p.id === id) || null;
    },
    remove(id) {
      saveAll(getAll().filter((p) => p.id !== id));
    },
    exportText() {
      return getAll().map((p) => `# ${p.title}\n${p.content}\n`).join("\n---\n");
    }
  };
}
