/**
 * Plugin offline-sw — Enregistrement résilient du Service Worker
 * Signature : # Kele-GN #
 */
export async function init(config) {
  const swUrl = config.swPath || "./sw.js";
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return { supported: false, registered: false };
  }
  try {
    const registration = await navigator.serviceWorker.register(swUrl, {
      scope: config.swScope || "./"
    });
    return {
      supported: true,
      registered: true,
      scope: registration.scope,
      update: () => registration.update().catch(() => null)
    };
  } catch (err) {
    console.warn("[offline-sw] Enregistrement impossible :", err);
    return { supported: true, registered: false, error: String(err) };
  }
}
