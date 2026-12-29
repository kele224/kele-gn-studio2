import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { hashStudioPassword } from "../services/studio-api/lib.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

async function unusedPort() {
  const listener = createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const address = listener.address();
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return address.port;
}

test("serves the Studio client and authenticates without returning GitHub credentials", async (t) => {
  const port = await unusedPort();
  const origin = "https://studio.example.test";
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const child = spawn(process.execPath, ["services/studio-api/server.mjs"], {
    cwd: root,
    env: {
      ...process.env,
      GITHUB_APP_ID: "1",
      GITHUB_APP_INSTALLATION_ID: "2",
      GITHUB_APP_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
      KG_STUDIO_PASSWORD: await hashStudioPassword("studio-password-long-enough"),
      KG_STUDIO_SESSION_SECRET: "test-session-secret-with-more-than-thirty-two-bytes",
      KG_STUDIO_ALLOWED_ORIGIN: origin,
      PORT: String(port)
    },
    stdio: ["ignore", "ignore", "pipe"]
  });
  t.after(() => child.kill("SIGTERM"));

  let health;
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      health = await fetch(`http://127.0.0.1:${port}/healthz`);
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
  assert.ok(health, "server should start");
  assert.equal(health.status, 200);

  const integrationScript = await fetch(`http://127.0.0.1:${port}/studio-integration.mjs`, {
    headers: { Origin: origin }
  });
  assert.equal(integrationScript.status, 200);
  assert.equal(integrationScript.headers.get("access-control-allow-origin"), origin);
  assert.match(await integrationScript.text(), /btnPushAndBuild/);

  const login = await fetch(`http://127.0.0.1:${port}/api/session`, {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ password: "studio-password-long-enough" })
  });
  assert.equal(login.status, 200);
  const session = await login.json();
  assert.ok(session.token);
  assert.equal(session.expires_in, 7200);
  assert.equal(JSON.stringify(session).includes("GITHUB_APP"), false);

  const rejectedOrigin = await fetch(`http://127.0.0.1:${port}/api/session`, {
    method: "POST",
    headers: {
      Origin: "https://attacker.example",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ password: "studio-password-long-enough" })
  });
  assert.equal(rejectedOrigin.status, 403);
});
