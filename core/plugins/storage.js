/**
 * Plugin storage — Stockage local isolé par app_id/slug avec repli mémoire
 * Signature : # Kele-GN #
 */
export function init(config) {
  const ns = `kg:${config.app_id || config.slug || "default"}:`;
  const memoryFallback = new Map();
  let hasLocalStorage = false;

  try {
    const probe = `${ns}__probe__`;
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    hasLocalStorage = true;
  } catch {
    hasLocalStorage = false;
  }

  const keyOf = (k) => `${ns}${k}`;

  return {
    namespace: ns,
    persistent: hasLocalStorage,
    get(key, fallback = null) {
      const k = keyOf(key);
      try {
        const raw = hasLocalStorage ? window.localStorage.getItem(k) : memoryFallback.get(k);
        return raw === undefined || raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      const k = keyOf(key);
      const raw = JSON.stringify(value);
      try {
        if (hasLocalStorage) {
          window.localStorage.setItem(k, raw);
        } else {
          memoryFallback.set(k, raw);
        }
        return true;
      } catch {
        memoryFallback.set(k, raw);
        return false;
      }
    },
    remove(key) {
      const k = keyOf(key);
      try {
        if (hasLocalStorage) window.localStorage.removeItem(k);
      } catch { /* ignore */ }
      memoryFallback.delete(k);
    },
    keys() {
      const out = new Set();
      if (hasLocalStorage) {
        try {
          for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (k && k.startsWith(ns)) out.add(k.slice(ns.length));
          }
        } catch { /* ignore */ }
      }
      for (const k of memoryFallback.keys()) {
        if (k.startsWith(ns)) out.add(k.slice(ns.length));
      }
      return Array.from(out);
    },
    exportAll() {
      const data = {};
      for (const k of this.keys()) data[k] = this.get(k);
      return data;
    },
    importAll(data = {}) {
      for (const [k, v] of Object.entries(data)) this.set(k, v);
    }
  };
}
