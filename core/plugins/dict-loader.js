/**
 * Plugin dict-loader — Indexation, normalisation arabe & pagination
 * Signature : # Kele-GN #
 */
export function normalizeArabic(text = "") {
  return String(text)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0629/g, "\u0647")
    .replace(/\u0649/g, "\u064A")
    .trim()
    .toLowerCase();
}

export function init() {
  let entries = [];

  return {
    normalizeArabic,
    loadArray(list = []) {
      entries = list.map((item, idx) => ({
        ...item,
        __idx: idx,
        __norm: normalizeArabic(
          `${item.term || ""} ${item.arabic || ""} ${item.root || ""} ${item.translation || ""}`
        )
      }));
      return entries.length;
    },
    async loadJson(url) {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} sur ${url}`);
      const data = await res.json();
      return this.loadArray(Array.isArray(data) ? data : []);
    },
    search(query = "", { page = 1, pageSize = 20 } = {}) {
      const q = normalizeArabic(query);
      const filtered = q ? entries.filter((e) => e.__norm.includes(q)) : entries;
      const total = filtered.length;
      const start = Math.max(0, (page - 1) * pageSize);
      return {
        total,
        page,
        pageSize,
        pages: Math.max(1, Math.ceil(total / pageSize)),
        items: filtered.slice(start, start + pageSize)
      };
    }
  };
}
