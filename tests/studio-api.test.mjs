import assert from "node:assert/strict";
import test from "node:test";
import {
  createSessionToken,
  hashStudioPassword,
  MAX_HTML_BYTES,
  validateBuildPayload,
  verifySessionToken,
  verifyStudioPassword
} from "../services/studio-api/lib.mjs";
import { makeSingleHtml } from "../services/studio-api/client.mjs";

const validPayload = {
  app_id: "com.example.myapp",
  slug: "my-app",
  name: "My App",
  version_name: "1.2.0",
  version_code: "3",
  stack: "capacitor",
  html: "<!doctype html><html><body><h1>Hello</h1></body></html>"
};

test("validates a build payload and creates a request ID", () => {
  const result = validateBuildPayload(validPayload);
  assert.match(result.request_id, /^kg-/);
  assert.equal(result.stack, "capacitor");
  assert.equal(result.version_code, "3");
});

test("rejects oversized or malformed build payloads", () => {
  assert.throws(() => validateBuildPayload({
    ...validPayload,
    html: `<!doctype html>${"x".repeat(MAX_HTML_BYTES)}`
  }), /24 Kio/);
  assert.throws(() => validateBuildPayload({ ...validPayload, stack: "arbitrary-shell" }), /Stack Android/);
  assert.throws(() => validateBuildPayload({ ...validPayload, request_id: "../main" }), /requête invalide/);
});

test("creates expiring, tamper-resistant Studio session tokens", () => {
  const secret = "test-session-secret-with-at-least-thirty-two-bytes";
  const issuedAt = 1_800_000_000_000;
  const token = createSessionToken(secret, issuedAt);
  assert.equal(verifySessionToken(token, secret, issuedAt), true);
  assert.equal(verifySessionToken(token, "different-secret", issuedAt), false);
  assert.equal(verifySessionToken(`${token.slice(0, -2)}xx`, secret, issuedAt), false);
  assert.equal(verifySessionToken(token, secret, issuedAt + 2 * 60 * 60 * 1000), false);
});

test("hashes Studio passwords using scrypt and verifies without storing plaintext", async () => {
  const password = "a-long-studio-password-for-test";
  const hash = await hashStudioPassword(password);
  assert.match(hash, /^scrypt\$16384\$8\$1\$/);
  assert.equal(hash.includes(password), false);
  assert.equal(await verifyStudioPassword(password, hash), true);
  assert.equal(await verifyStudioPassword("wrong-password", hash), false);
});

test("inlines local CSS and JavaScript for the single-HTML build payload", () => {
  const html = makeSingleHtml({
    "index.html": '<!doctype html><html><head><link rel="stylesheet" href="./styles.css"></head><body><script src="app.js"></script></body></html>',
    "styles.css": "body { color: green; }",
    "app.js": 'console.log("ready");'
  });
  assert.match(html, /<style>\s*body \{ color: green; \}\s*<\/style>/);
  assert.match(html, /<script>\s*console\.log\("ready"\);\s*<\/script>/);
  assert.doesNotMatch(html, /href="\.\/styles\.css"|src="app\.js"/);
});
