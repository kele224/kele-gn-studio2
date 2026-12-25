/**
 * Plugin toast — Notifications visuelles légères
 * Signature : # Kele-GN #
 */
export function init() {
  const ensureBox = () => {
    let box = document.getElementById("kg-toast-box");
    if (!box && document.body) {
      box = document.createElement("div");
      box.id = "kg-toast-box";
      Object.assign(box.style, {
        position: "fixed",
        bottom: "18px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: "9999",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        pointerEvents: "none",
        maxWidth: "92vw"
      });
      document.body.appendChild(box);
    }
    return box;
  };

  function show(message, { type = "info", duration = 2600 } = {}) {
    if (typeof document === "undefined") return;
    const box = ensureBox();
    if (!box) return;
    const el = document.createElement("div");
    const bg = type === "error" ? "#b91c1c" : type === "success" ? "#047857" : "#111827";
    el.textContent = String(message);
    Object.assign(el.style, {
      background: bg,
      color: "#fff",
      padding: "10px 16px",
      borderRadius: "10px",
      fontSize: "14px",
      boxShadow: "0 6px 20px rgba(0,0,0,0.28)",
      opacity: "0",
      transition: "opacity 0.2s ease"
    });
    box.appendChild(el);
    requestAnimationFrame(() => { el.style.opacity = "1"; });
    setTimeout(() => {
      el.style.opacity = "0";
      setTimeout(() => el.remove(), 220);
    }, duration);
  }

  return { show };
}
