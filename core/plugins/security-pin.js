/**
 * Plugin security-pin — PIN et code de récupération avec hachage PBKDF2.
 * Signature : # Kele-GN #
 */
const ITERATIONS = 210_000;

function cryptoApi() {
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) {
    throw new Error("Un contexte sécurisé est requis pour protéger le PIN.");
  }
  return globalThis.crypto;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  if (typeof hex !== "string" || !/^(?:[0-9a-f]{2})+$/i.test(hex)) return null;
  return Uint8Array.from(hex.match(/.{2}/g), (byte) => Number.parseInt(byte, 16));
}

function constantTimeEqual(left, right) {
  if (!left || !right || left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
  return difference === 0;
}

function randomSalt() {
  return bytesToHex(cryptoApi().getRandomValues(new Uint8Array(16)));
}

async function deriveHash(secret, salt) {
  const crypto = cryptoApi();
  const saltBytes = hexToBytes(salt);
  if (!saltBytes || saltBytes.length < 16) {
    throw new Error("Les données du PIN enregistré sont invalides.");
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: ITERATIONS,
      hash: "SHA-256"
    },
    key,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

async function legacyHash(salt, purpose, secret) {
  const crypto = cryptoApi();
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${salt}:${purpose}:${secret}`)
  );
  return bytesToHex(new Uint8Array(digest));
}

function createCredentialShape(stored) {
  if (stored?.version === 2) return stored;
  return {
    version: 2,
    pin: stored?.pinHash ? { legacyHash: stored.pinHash } : null,
    recovery: stored?.recHash ? { legacyHash: stored.recHash } : null,
    updatedAt: stored?.updatedAt
  };
}

async function makeCredential(secret) {
  const salt = randomSalt();
  return { salt, hash: await deriveHash(secret, salt) };
}

export function init(config, loadedPlugins = {}) {
  const storage = loadedPlugins.storage;
  const appSalt = config.app_id || config.slug || "kelegn";
  const key = "security_pin_data";

  function read() {
    return storage?.get(key) ?? null;
  }

  function write(value) {
    if (!storage || !storage.set(key, value)) {
      throw new Error("Impossible d'enregistrer les identifiants de sécurité.");
    }
  }

  async function verify(purpose, secret) {
    const stored = read();
    if (!stored) return false;

    const state = createCredentialShape(stored);
    const credential = state[purpose];
    if (!credential) return false;

    if (credential.salt && credential.hash) {
      const actual = hexToBytes(await deriveHash(`${appSalt}:${purpose}:${secret}`, credential.salt));
      return constantTimeEqual(actual, hexToBytes(credential.hash));
    }

    if (!credential.legacyHash || credential.legacyHash.startsWith("fb-")) return false;
    const legacySecret = purpose === "pin" ? "pin" : "rec";
    const legacy = hexToBytes(await legacyHash(appSalt, legacySecret, secret));
    if (!constantTimeEqual(legacy, hexToBytes(credential.legacyHash))) return false;

    state[purpose] = await makeCredential(`${appSalt}:${purpose}:${secret}`);
    state.updatedAt = new Date().toISOString();
    write(state);
    return true;
  }

  return {
    isConfigured() {
      const stored = read();
      return Boolean(stored?.pinHash || stored?.pin?.hash || stored?.pin?.legacyHash);
    },
    async setPin(pin, recoveryCode) {
      if (!/^[0-9]{4,8}$/.test(String(pin))) {
        throw new Error("Le PIN doit contenir de 4 à 8 chiffres.");
      }
      if (typeof recoveryCode !== "string" || !recoveryCode.trim()) {
        throw new Error("Un code de récupération est requis.");
      }
      if (!storage?.persistent) {
        throw new Error("Le stockage persistant n'est pas disponible pour sécuriser le PIN.");
      }

      const [pinCredential, recoveryCredential] = await Promise.all([
        makeCredential(`${appSalt}:pin:${pin}`),
        makeCredential(`${appSalt}:recovery:${recoveryCode}`)
      ]);
      write({
        version: 2,
        pin: pinCredential,
        recovery: recoveryCredential,
        updatedAt: new Date().toISOString()
      });
      return true;
    },
    async verifyPin(pin) {
      if (!/^[0-9]{4,8}$/.test(String(pin))) return false;
      return verify("pin", String(pin));
    },
    async verifyRecovery(recoveryCode) {
      if (typeof recoveryCode !== "string" || !recoveryCode.trim()) return false;
      return verify("recovery", recoveryCode);
    },
    clear() {
      storage?.remove(key);
    }
  };
}
