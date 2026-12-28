import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const script = path.join(root, "scripts", "configure-android-signing.mjs");

function emptySigningEnv() {
  return {
    ...process.env,
    ANDROID_KEYSTORE_BASE64: "",
    ANDROID_KEYSTORE_PASSWORD: "",
    ANDROID_KEY_ALIAS: "",
    ANDROID_KEY_PASSWORD: ""
  };
}

test("adds release signing config without embedding passwords in Gradle", (t) => {
  const temp = mkdtempSync(path.join(os.tmpdir(), "kg-signing-test-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const gradle = path.join(temp, "app", "build.gradle.kts");
  const keystore = path.join(temp, "app", "kg-release.keystore");
  mkdirSync(path.dirname(gradle), { recursive: true });
  writeFileSync(gradle, "plugins { id(\"com.android.application\") }\n");

  const env = {
    ...emptySigningEnv(),
    ANDROID_KEYSTORE_BASE64: Buffer.from("dummy-keystore").toString("base64"),
    ANDROID_KEYSTORE_PASSWORD: "test-store-password",
    ANDROID_KEY_ALIAS: "test-alias",
    ANDROID_KEY_PASSWORD: "test-key-password"
  };
  execFileSync(process.execPath, [
    script,
    "--gradle-file", gradle,
    "--keystore-file", keystore
  ], { cwd: root, env });

  const gradleConfig = readFileSync(gradle, "utf8");
  assert.match(gradleConfig, /create\("kgRelease"\)/);
  assert.match(gradleConfig, /System\.getenv\("ANDROID_KEYSTORE_PASSWORD"\)/);
  assert.equal(gradleConfig.includes("test-store-password"), false);
  assert.equal(statSync(keystore).mode & 0o777, 0o600);
});

test("rejects incomplete signing secrets", (t) => {
  const temp = mkdtempSync(path.join(os.tmpdir(), "kg-signing-test-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const gradle = path.join(temp, "build.gradle");
  writeFileSync(gradle, "android {}\n");
  const env = {
    ...emptySigningEnv(),
    ANDROID_KEYSTORE_BASE64: Buffer.from("dummy").toString("base64")
  };

  assert.throws(() => execFileSync(process.execPath, [
    script,
    "--gradle-file", gradle,
    "--keystore-file", path.join(temp, "kg-release.keystore")
  ], { cwd: root, env, stdio: "pipe" }));
});
