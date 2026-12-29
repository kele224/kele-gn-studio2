import {
  createSign,
  createHash
} from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  createSessionToken,
  verifyStudioPassword,
  validateBuildPayload,
  verifySessionToken
} from "./lib.mjs";

const API_VERSION = "2022-11-28";
const GITHUB_API = "https://api.github.com";
const SERVICE_DIR = path.dirname(fileURLToPath(import.meta.url));
const BODY_LIMIT = 60 * 1024;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 8;
const loginAttempts = new Map();
let cachedInstallationToken;

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Variable d'environnement requise manquante: ${name}`);
  return value;
}

const config = {
  appId: requiredEnv("GITHUB_APP_ID"),
  installationId: requiredEnv("GITHUB_APP_INSTALLATION_ID"),
  privateKey: requiredEnv("GITHUB_APP_PRIVATE_KEY").replaceAll("\\n", "\n"),
  owner: process.env.GITHUB_OWNER || "kele224",
  repository: process.env.GITHUB_REPOSITORY || "kele-gn-studio2",
  branch: process.env.GITHUB_BRANCH || "main",
  studioPassword: requiredEnv("KG_STUDIO_PASSWORD"),
  sessionSecret: requiredEnv("KG_STUDIO_SESSION_SECRET"),
  allowedOrigin: requiredEnv("KG_STUDIO_ALLOWED_ORIGIN").replace(/\/$/, ""),
  trustProxy: process.env.KG_STUDIO_TRUST_PROXY === "true",
  port: Number(process.env.PORT || 8080)
};

if (Buffer.byteLength(config.sessionSecret) < 32) {
  throw new Error("KG_STUDIO_SESSION_SECRET doit contenir au moins 32 octets.");
}
if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
  throw new Error("PORT invalide.");
}
await verifyStudioPassword("", config.studioPassword);

function jsonResponse(response, status, value) {
  const body = JSON.stringify(value);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(body);
}

function setCors(request, response) {
  const origin = request.headers.origin;
  if (origin && origin !== config.allowedOrigin) {
    throw Object.assign(new Error("Origine non autorisée."), { status: 403 });
  }
  if (origin) {
    response.setHeader("Access-Control-Allow-Origin", config.allowedOrigin);
    response.setHeader("Vary", "Origin");
    response.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  }
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > BODY_LIMIT) {
      throw Object.assign(new Error("Requête trop volumineuse."), { status: 413 });
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("JSON de requête invalide."), { status: 400 });
  }
}

function studioIp(request) {
  if (config.trustProxy) {
    const forwarded = request.headers["x-forwarded-for"];
    if (typeof forwarded === "string" && forwarded.trim()) {
      return forwarded.split(",")[0].trim();
    }
  }
  return request.socket.remoteAddress || "unknown";
}

function checkLoginLimit(request) {
  const now = Date.now();
  const key = studioIp(request);
  const attempts = (loginAttempts.get(key) || []).filter((time) => now - time < LOGIN_WINDOW_MS);
  if (attempts.length >= LOGIN_MAX_ATTEMPTS) {
    loginAttempts.set(key, attempts);
    throw Object.assign(new Error("Trop de tentatives. Réessaie dans 15 minutes."), { status: 429 });
  }
  attempts.push(now);
  if (loginAttempts.size > 10_000) {
    for (const [ip, times] of loginAttempts) {
      if (!times.some((time) => now - time < LOGIN_WINDOW_MS)) loginAttempts.delete(ip);
    }
  }
  loginAttempts.set(key, attempts);
}

function requireSession(request) {
  const authorization = request.headers.authorization || "";
  const match = authorization.match(/^Bearer (.+)$/);
  if (!match || !verifySessionToken(match[1], config.sessionSecret)) {
    throw Object.assign(new Error("Session absente ou expirée. Connecte-toi de nouveau."), { status: 401 });
  }
}

function base64Url(value) {
  return Buffer.from(value).toString("base64url");
}

function createAppJwt() {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${base64Url(JSON.stringify({
    iat: now - 60,
    exp: now + 8 * 60,
    iss: config.appId
  }))}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  return `${unsigned}.${signer.sign(config.privateKey).toString("base64url")}`;
}

createAppJwt();

async function githubRequest(path, token, options = {}) {
  const response = await fetch(`${GITHUB_API}${path}`, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": API_VERSION,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error(`GitHub API request failed (${response.status}): ${path}`);
    throw Object.assign(new Error(`GitHub a refusé la requête (${response.status}).`), { status: 502 });
  }
  return response;
}

async function installationToken() {
  if (cachedInstallationToken && cachedInstallationToken.expiresAt > Date.now() + 60_000) {
    return cachedInstallationToken.value;
  }
  const appJwt = createAppJwt();
  const response = await githubRequest(
    `/app/installations/${encodeURIComponent(config.installationId)}/access_tokens`,
    appJwt,
    {
      method: "POST",
      body: JSON.stringify({
        permissions: {
          actions: "read",
          contents: "write"
        }
      })
    }
  );
  const result = await response.json();
  if (!result.token || !result.expires_at) {
    throw new Error("GitHub App n'a pas retourné de jeton d'installation valide.");
  }
  cachedInstallationToken = {
    value: result.token,
    expiresAt: Date.parse(result.expires_at)
  };
  return result.token;
}

async function dispatchBuild(payload) {
  const token = await installationToken();
  await githubRequest(
    `/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repository)}/dispatches`,
    token,
    {
      method: "POST",
      body: JSON.stringify({
        event_type: "kg-studio-build",
        client_payload: payload
      })
    }
  );
}

async function findBuildRun(requestId) {
  const token = await installationToken();
  const response = await githubRequest(
    `/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repository)}/actions/runs?event=repository_dispatch&per_page=100`,
    token
  );
  const result = await response.json();
  const expectedName = `KG-Studio ${requestId}`;
  return (result.workflow_runs || []).find((run) => run.name === expectedName) || null;
}

async function listArtifacts(runId) {
  const token = await installationToken();
  const response = await githubRequest(
    `/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repository)}/actions/runs/${runId}/artifacts`,
    token
  );
  const result = await response.json();
  return (result.artifacts || []).filter((artifact) => !artifact.expired)
    .map(({ id, name, size_in_bytes: size }) => ({ id, name, size }));
}

async function downloadArtifact(response, runId, artifactId) {
  const artifacts = await listArtifacts(runId);
  const artifact = artifacts.find((item) => item.id === artifactId);
  if (!artifact) {
    throw Object.assign(new Error("Artefact introuvable ou expiré."), { status: 404 });
  }
  const token = await installationToken();
  const githubResponse = await githubRequest(
    `/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repository)}/actions/artifacts/${artifact.id}/zip`,
    token
  );
  response.writeHead(200, {
    "Content-Type": "application/zip",
    "Content-Disposition": `attachment; filename="${artifact.name.replace(/[^A-Za-z0-9._-]/g, "_")}.zip"`,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  await pipeline(Readable.fromWeb(githubResponse.body), response);
}

async function getBuildStatus(requestId) {
  const run = await findBuildRun(requestId);
  if (!run) return { request_id: requestId, status: "queued" };

  const payload = {
    request_id: requestId,
    run_id: run.id,
    run_number: run.run_number,
    status: run.status,
    conclusion: run.conclusion,
    html_url: run.html_url
  };
  if (run.status === "completed" && run.conclusion === "success") {
    payload.artifacts = await listArtifacts(run.id);
  }
  return payload;
}

const server = createServer(async (request, response) => {
  try {
    setCors(request, response);
    if (request.method === "OPTIONS") {
      response.writeHead(204, { "Cache-Control": "no-store" });
      response.end();
      return;
    }

    const url = new URL(request.url, "http://localhost");
    if (request.method === "GET" && url.pathname === "/healthz") {
      jsonResponse(response, 200, { ok: true });
      return;
    }
    if (request.method === "GET" &&
        ["/client.mjs", "/studio-integration.mjs"].includes(url.pathname)) {
      const file = path.join(SERVICE_DIR, url.pathname.slice(1));
      const content = await readFile(file);
      response.writeHead(200, {
        "Content-Type": "text/javascript; charset=utf-8",
        "Content-Length": content.length,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      });
      response.end(content);
      return;
    }
    if (request.method === "POST" && url.pathname === "/api/session") {
      checkLoginLimit(request);
      const body = await readJson(request);
      if (typeof body.password !== "string" ||
          !await verifyStudioPassword(body.password, config.studioPassword)) {
        throw Object.assign(new Error("Mot de passe Studio incorrect."), { status: 401 });
      }
      loginAttempts.delete(studioIp(request));
      jsonResponse(response, 200, { token: createSessionToken(config.sessionSecret), expires_in: 7200 });
      return;
    }
    if (request.method === "POST" && url.pathname === "/api/builds") {
      requireSession(request);
      let build;
      try {
        build = validateBuildPayload(await readJson(request));
      } catch (error) {
        if (!Number.isInteger(error.status)) error.status = 400;
        throw error;
      }
      await dispatchBuild(build);
      jsonResponse(response, 202, {
        request_id: build.request_id,
        status: "queued"
      });
      return;
    }

    const statusMatch = url.pathname.match(/^\/api\/builds\/([A-Za-z0-9][A-Za-z0-9._-]{0,63})$/);
    if (request.method === "GET" && statusMatch) {
      requireSession(request);
      jsonResponse(response, 200, await getBuildStatus(statusMatch[1]));
      return;
    }

    const artifactMatch = url.pathname.match(
      /^\/api\/builds\/([A-Za-z0-9][A-Za-z0-9._-]{0,63})\/artifacts\/([0-9]+)$/
    );
    if (request.method === "GET" && artifactMatch) {
      requireSession(request);
      const run = await findBuildRun(artifactMatch[1]);
      if (!run || run.status !== "completed" || run.conclusion !== "success") {
        throw Object.assign(new Error("Le build n'est pas terminé avec succès."), { status: 409 });
      }
      await downloadArtifact(response, run.id, Number(artifactMatch[2]));
      return;
    }

    jsonResponse(response, 404, { error: "Route introuvable." });
  } catch (error) {
    if (response.headersSent) {
      response.destroy(error);
      return;
    }
    const status = Number.isInteger(error.status) ? error.status : 500;
    if (status === 500) console.error("Studio API error:", error);
    jsonResponse(response, status, {
      error: status >= 500 ? "Erreur interne du backend Studio." : error.message
    });
  }
});

server.listen(config.port, "0.0.0.0", () => {
  console.log(`KG-Studio API listening on port ${config.port}`);
});
