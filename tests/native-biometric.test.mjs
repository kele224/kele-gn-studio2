import assert from "node:assert/strict";
import test from "node:test";
import { init } from "../core/plugins/native-biometric.js";

test("reports that native biometrics are unavailable outside Capacitor", async () => {
  const previous = globalThis.Capacitor;
  delete globalThis.Capacitor;
  try {
    assert.deepEqual(await init().isAvailable(), {
      isAvailable: false,
      biometryType: "web"
    });
  } finally {
    if (previous === undefined) delete globalThis.Capacitor;
    else globalThis.Capacitor = previous;
  }
});

test("checks availability and forwards the authentication reason", async () => {
  const previous = globalThis.Capacitor;
  let received;
  globalThis.Capacitor = {
    Plugins: {
      NativeBiometric: {
        async isAvailable() {
          return { isAvailable: true, biometryType: "fingerprint" };
        },
        async verifyIdentity(options) {
          received = options;
        }
      }
    }
  };
  try {
    const biometric = init();
    assert.equal((await biometric.isAvailable()).biometryType, "fingerprint");
    assert.equal(await biometric.authenticate({ reason: "Unlock app" }), true);
    assert.equal(received.reason, "Unlock app");
    assert.equal(received.useFallback, true);
  } finally {
    if (previous === undefined) delete globalThis.Capacitor;
    else globalThis.Capacitor = previous;
  }
});

test("does not claim authentication when the device has no configured biometrics", async () => {
  const previous = globalThis.Capacitor;
  globalThis.Capacitor = {
    Plugins: {
      NativeBiometric: {
        async isAvailable() {
          return { isAvailable: false };
        },
        async verifyIdentity() {
          assert.fail("verification must not run when biometrics are unavailable");
        }
      }
    }
  };
  try {
    await assert.rejects(init().authenticate(), /Aucune biométrie utilisable/);
  } finally {
    if (previous === undefined) delete globalThis.Capacitor;
    else globalThis.Capacitor = previous;
  }
});

test("connects Android native biometric bridges to app-level authorization requests", async () => {
  const previous = {
    Capacitor: globalThis.Capacitor,
    KgBiometricBridge: globalThis.KgBiometricBridge,
    addEventListener: globalThis.addEventListener,
    removeEventListener: globalThis.removeEventListener,
    dispatchEvent: globalThis.dispatchEvent
  };
  const listeners = new Set();
  let receivedReason;
  delete globalThis.Capacitor;
  globalThis.addEventListener = (name, listener) => {
    if (name === "kg-biometric-result") listeners.add(listener);
  };
  globalThis.removeEventListener = (_name, listener) => listeners.delete(listener);
  globalThis.dispatchEvent = (event) => {
    for (const listener of listeners) listener(event);
  };
  globalThis.KgBiometricBridge = {
    isAvailable: () => true,
    authenticate(id, reason) {
      receivedReason = reason;
      queueMicrotask(() => {
        globalThis.dispatchEvent({
          detail: { id, success: true, message: "OK" }
        });
      });
    }
  };

  try {
    const biometric = init();
    assert.equal((await biometric.isAvailable()).isAvailable, true);
    assert.equal(await biometric.authenticate({ reason: "Unlock this screen" }), true);
    assert.equal(receivedReason, "Unlock this screen");
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});
