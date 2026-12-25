/**
 * Plugin router — Navigation multi-vues légère via hash
 * Signature : # Kele-GN #
 */
export function init(config) {
  const routes = new Map();
  let current = config.defaultRoute || "home";

  const activate = (name) => {
    current = name;
    document.querySelectorAll("[data-kg-view]").forEach((el) => {
      el.hidden = el.getAttribute("data-kg-view") !== name;
    });
    document.querySelectorAll("[data-kg-nav]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-kg-nav") === name);
    });
    const handler = routes.get(name);
    if (typeof handler === "function") handler(name);
  };

  const go = (name) => {
    if (typeof location !== "undefined") location.hash = `#/${name}`;
    activate(name);
  };

  if (typeof window !== "undefined") {
    window.addEventListener("hashchange", () => {
      const target = location.hash.replace(/^#\/?/, "").trim();
      if (target) activate(target);
    });
    document.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("[data-kg-nav]");
      if (btn) {
        e.preventDefault();
        go(btn.getAttribute("data-kg-nav"));
      }
    });
    const initial = location.hash.replace(/^#\/?/, "").trim() || current;
    setTimeout(() => activate(initial), 0);
  }

  return {
    register: (name, fn) => routes.set(name, fn),
    go,
    current: () => current
  };
}
