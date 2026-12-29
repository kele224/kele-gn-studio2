import assert from "node:assert/strict";
import test from "node:test";
import { init } from "../core/plugins/security-pin.js";

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    persistent: true,
    get(key) {
      return values.get(key) ?? null;
    },
    set(key, value) {
      values.set(key, value);
      return true;
    },
    remove(key) {
      values.delete(key);
    }
  };
}

test("stores salted PBKDF2 credentials and rejects incorrect PINs", async () => {
  const storage = createStorage();
  const plugin = init({ app_id: "com.example.test" }, { storage });
  await assert.rejects(plugin.setPin("123", "recovery-code"), /4 à 8 chiffres/);
  await plugin.setPin("123456", "recovery-code");

  const saved = storage.get("security_pin_data");
  assert.equal(saved.version, 2);
  assert.ok(saved.pin.salt);
  assert.ok(saved.pin.hash);
  assert.ok(saved.recovery.salt);
  assert.ok(saved.recovery.hash);
  assert.equal(JSON.stringify(saved).includes("123456"), false);
  assert.equal(await plugin.verifyPin("000000"), false);
  assert.equal(await plugin.verifyPin("123456"), true);
  assert.equal(await plugin.verifyRecovery("recovery-code"), true);
});

test("upgrades legacy SHA-256 credentials after successful verification", async () => {
  const appId = "com.example.legacy";
  const digest = async (value) => {
    const bytes = await globalThis.crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(value)
    );
    return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
  };
  const storage = createStorage({
    security_pin_data: {
      pinHash: await digest(`${appId}:pin:2468`),
      recHash: await digest(`${appId}:rec:backup`)
    }
  });
  const plugin = init({ app_id: appId }, { storage });

  assert.equal(await plugin.verifyPin("2468"), true);
  assert.equal(storage.get("security_pin_data").version, 2);
  assert.equal(await plugin.verifyRecovery("backup"), true);
  assert.ok(storage.get("security_pin_data").recovery.hash);
});
