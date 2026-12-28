import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const script = path.join(root, "scripts", "stage-external-html.mjs");

function stageHtml(output, html) {
  execFileSync(process.execPath, [
    script,
    "--slug", "from-studio",
    "--app-id", "com.example.fromstudio",
    "--name", "Studio App",
    "--version-name", "1.2.0",
    "--version-code", "8",
    "--output", output
  ], {
    cwd: root,
    env: { ...process.env, KG_STUDIO_HTML: html },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  });
}

test("stages Studio HTML and wires the native biometric bridge without repository writes", (t) => {
  const output = mkdtempSync(path.join(os.tmpdir(), "kg-external-html-"));
  t.after(() => rmSync(output, { recursive: true, force: true }));
  stageHtml(output, "<!doctype html><html><body><h1>Studio App</h1></body></html>");

  const app = path.join(output, "apps", "from-studio");
  const html = readFileSync(path.join(app, "index.html"), "utf8");
  const config = JSON.parse(readFileSync(path.join(app, "config.json"), "utf8"));
  assert.match(html, /KGNativeBiometric = initKgBiometric/);
  assert.match(html, /<\/body>/);
  assert.equal(config.app_id, "com.example.fromstudio");
  assert.equal(config.versionCode, 8);
  assert.ok(config.plugins.includes("native-biometric"));
});

test("rejects HTML that cannot fit safely in a GitHub dispatch payload", (t) => {
  const output = mkdtempSync(path.join(os.tmpdir(), "kg-external-html-"));
  t.after(() => rmSync(output, { recursive: true, force: true }));
  assert.throws(() => stageHtml(output, `<!doctype html>${"x".repeat(24 * 1024)}`));
});

test("rejects non-HTML payloads", (t) => {
  const output = mkdtempSync(path.join(os.tmpdir(), "kg-external-html-"));
  t.after(() => rmSync(output, { recursive: true, force: true }));
  assert.throws(() => stageHtml(output, "console.log('not a document')"));
});

test("injects the native bridge after inline scripts containing a body-close string", (t) => {
  const output = mkdtempSync(path.join(os.tmpdir(), "kg-external-html-"));
  t.after(() => rmSync(output, { recursive: true, force: true }));
  stageHtml(output, '<!doctype html><html><body><script>const text = "</body>";</script></body></html>');
  const html = readFileSync(path.join(output, "apps", "from-studio", "index.html"), "utf8");
  assert.ok(html.indexOf('const text = "</body>"') < html.indexOf("KGNativeBiometric = initKgBiometric"));
  assert.ok(html.indexOf("KGNativeBiometric = initKgBiometric") < html.lastIndexOf("</body>"));
});
