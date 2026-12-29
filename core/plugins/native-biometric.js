/**
 * Adaptateur Capacitor pour l'authentification biométrique Android.
 * Signature : # Kele-GN #
 */
function nativePlugin() {
  return globalThis.Capacitor?.Plugins?.NativeBiometric ?? null;
}

function nativeBridge() {
  return globalThis.KgBiometricBridge ?? null;
}

function bridgeAvailability(bridge) {
  if (typeof bridge?.isAvailable === "function") {
    return {
      isAvailable: Boolean(bridge.isAvailable()),
      biometryType: "android"
    };
  }
  if (typeof bridge?.postMessage === "function") {
    return { isAvailable: true, biometryType: "android" };
  }
  return null;
}

function authenticateThroughBridge(bridge, options) {
  if (typeof globalThis.addEventListener !== "function") {
    throw new Error("Le pont biométrique natif n'est pas disponible.");
  }

  return new Promise((resolve, reject) => {
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const timeout = setTimeout(() => {
      globalThis.removeEventListener("kg-biometric-result", onResult);
      reject(new Error("La demande biométrique a expiré."));
    }, 60_000);
    const onResult = (event) => {
      if (event.detail?.id !== requestId) return;
      clearTimeout(timeout);
      globalThis.removeEventListener("kg-biometric-result", onResult);
      if (event.detail.success) resolve(true);
      else reject(new Error(event.detail.message || "Authentification biométrique refusée."));
    };

    globalThis.addEventListener("kg-biometric-result", onResult);
    try {
      const request = {
        id: requestId,
        reason: options.reason || "Confirmer votre identité"
      };
      if (typeof bridge.authenticate === "function") {
        bridge.authenticate(requestId, request.reason);
      } else if (typeof bridge.postMessage === "function") {
        bridge.postMessage(JSON.stringify(request));
      } else {
        throw new Error("Le pont biométrique natif n'est pas disponible.");
      }
    } catch (error) {
      clearTimeout(timeout);
      globalThis.removeEventListener("kg-biometric-result", onResult);
      reject(error);
    }
  });
}

export function init() {
  return {
    async isAvailable() {
      const plugin = nativePlugin();
      if (!plugin) {
        return bridgeAvailability(nativeBridge()) || { isAvailable: false, biometryType: "web" };
      }
      return plugin.isAvailable();
    },
    async authenticate(options = {}) {
      const plugin = nativePlugin();
      if (!plugin) {
        const bridge = nativeBridge();
        const availability = bridgeAvailability(bridge);
        if (!availability?.isAvailable) {
          throw new Error("La biométrie native est disponible uniquement dans une application Android compatible.");
        }
        return authenticateThroughBridge(bridge, options);
      }

      const availability = await plugin.isAvailable();
      if (!availability?.isAvailable) {
        throw new Error("Aucune biométrie utilisable n'est configurée sur cet appareil.");
      }

      await plugin.verifyIdentity({
        reason: options.reason || "Confirmer votre identité",
        title: options.title || "Authentification biométrique",
        subtitle: options.subtitle || "",
        description: options.description || "",
        useFallback: options.useFallback ?? true,
        maxAttempts: options.maxAttempts ?? 3
      });
      return true;
    }
  };
}
