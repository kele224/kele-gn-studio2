import {
  createHmac,
  timingSafeEqual,
  randomUUID,
  randomBytes,
  scrypt as scryptCallback
} from "node:crypto";
import { promisify } from "node:util";

export const MAX_HTML_BYTES = 24 * 1024;
const scrypt = promisify(scryptCallback);
export const ALLOWED_STACKS = new Set([
  "capacitor",
  "kotlin-java",
  "flutter-dart",
  "native-ndk",
  "web-pwa"
]);

export function validateBuildPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Corps de requête invalide.");
  }

  const { app_id: appId, slug, name, html } = payload;
  const versionName = payload.version_name || "1.0.0";
  const versionCode = String(payload.version_code || "1");
  const stack = payload.stack || "capacitor";
  const signature = payload.signature || "# Kele-GN #";

  if (typeof appId !== "string" || !/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/.test(appId)) {
    throw new Error("Identifiant Android invalide.");
  }
  if (typeof slug !== "string" || !/^[a-z][a-z0-9-]{1,40}$/.test(slug)) {
    throw new Error("Slug invalide.");
  }
  if (typeof name !== "string" || !name.trim() || name.length > 80 || /[\r\n]/.test(name)) {
    throw new Error("Nom d'application invalide.");
  }
  if (typeof html !== "string" || Buffer.byteLength(html, "utf8") === 0 ||
      Buffer.byteLength(html, "utf8") > MAX_HTML_BYTES) {
    throw new Error("Le document HTML doit peser au maximum 24 Kio.");
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(html) ||
      !/<(?:!doctype\s+html|html)\b/i.test(html)) {
    throw new Error("Le document HTML est invalide.");
  }
  if (!/^[0-9]+(?:\.[0-9]+){0,2}(?:[-+][A-Za-z0-9.-]+)?$/.test(versionName)) {
    throw new Error("Version de l'application invalide.");
  }
  if (!/^[1-9][0-9]*$/.test(versionCode)) {
    throw new Error("Code de version invalide.");
  }
  if (!ALLOWED_STACKS.has(stack)) {
    throw new Error("Stack Android non prise en charge.");
  }
  if (typeof signature !== "string" || signature.length > 100 || /[\r\n]/.test(signature)) {
    throw new Error("Signature invalide.");
  }

  const requestId = payload.request_id || `kg-${randomUUID()}`;
  if (typeof requestId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(requestId)) {
    throw new Error("Identifiant de requête invalide.");
  }

  return {
    request_id: requestId,
    app_id: appId,
    slug,
    name: name.trim(),
    version_name: versionName,
    version_code: versionCode,
    stack,
    signature,
    html
  };
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

export function createSessionToken(secret, now = Date.now()) {
  const header = encode({ alg: "HS256", typ: "JWT" });
  const payload = encode({
    aud: "kg-studio-api",
    exp: Math.floor(now / 1000) + 2 * 60 * 60,
    iat: Math.floor(now / 1000)
  });
  const input = `${header}.${payload}`;
  const signature = createHmac("sha256", secret).update(input).digest("base64url");
  return `${input}.${signature}`;
}

export function verifySessionToken(token, secret, now = Date.now()) {
  if (typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [headerPart, payloadPart, signaturePart] = parts;
  const input = `${headerPart}.${payloadPart}`;
  const expected = createHmac("sha256", secret).update(input).digest();
  let actual;
  try {
    actual = Buffer.from(signaturePart, "base64url");
  } catch {
    return false;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;

  try {
    const header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8"));
    const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
    return header.alg === "HS256" && payload.aud === "kg-studio-api" &&
      Number.isInteger(payload.exp) && payload.exp > Math.floor(now / 1000);
  } catch {
    return false;
  }
}

export async function hashStudioPassword(password) {
  if (typeof password !== "string" || password.length < 14) {
    throw new Error("Le mot de passe doit contenir au moins 14 caractères.");
  }
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024
  });
  return `scrypt$16384$8$1$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verifyStudioPassword(password, encodedHash) {
  const [scheme, costText, blockText, parallelText, saltText, hashText] =
    String(encodedHash || "").split("$");
  if (scheme !== "scrypt" || !costText || !blockText || !parallelText || !saltText || !hashText) {
    throw new Error("KG_STUDIO_PASSWORD doit utiliser le hash produit par setup-password.mjs.");
  }
  const cost = Number(costText);
  const blockSize = Number(blockText);
  const parallelization = Number(parallelText);
  if (cost !== 16384 || blockSize !== 8 || parallelization !== 1) {
    throw new Error("Paramètres scrypt de mot de passe non autorisés.");
  }
  const salt = Buffer.from(saltText, "base64url");
  const expected = Buffer.from(hashText, "base64url");
  if (salt.length !== 16 || expected.length !== 64) {
    throw new Error("Hash de mot de passe Studio mal formé.");
  }
  const derived = await scrypt(password, salt, expected.length, {
    N: cost,
    r: blockSize,
    p: parallelization,
    maxmem: 64 * 1024 * 1024
  });
  return timingSafeEqual(expected, derived);
}
