/**
 * Plugin security-pin — Verrouillage PIN/SHA-256 & code de récupération
 * Signature : # Kele-GN #
 */
async function sha256Hex(text) {
  if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h1 = 0xdeadbeef ^ text.length;
  let h2 = 0x41c6ce57 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `fb-${(h1 >>> 0).toString(16)}-${(h2 >>> 0).toString(16)}`;
}

export function init(config, loadedPlugins = {}) {
  const storage = loadedPlugins.storage;
  const salt = config.app_id || config.slug || "kelegn";
  const KEY = "security_pin_data";

  return {
    isConfigured() {
      return Boolean(storage && storage.get(KEY));
    },
    async setPin(pin, recoveryCode) {
      const pinHash = await sha256Hex(`${salt}:pin:${pin}`);
      const recHash = await sha256Hex(`${salt}:rec:${recoveryCode}`);
      const payload = { pinHash, recHash, updatedAt: new Date().toISOString() };
      if (storage) storage.set(KEY, payload);
      return true;
    },
    async verifyPin(pin) {
      const data = storage ? storage.get(KEY) : null;
      if (!data) return false;
      return (await sha256Hex(`${salt}:pin:${pin}`)) === data.pinHash;
    },
    async verifyRecovery(recoveryCode) {
      const data = storage ? storage.get(KEY) : null;
      if (!data) return false;
      return (await sha256Hex(`${salt}:rec:${recoveryCode}`)) === data.recHash;
    },
    clear() {
      if (storage) storage.remove(KEY);
    }
  };
}
