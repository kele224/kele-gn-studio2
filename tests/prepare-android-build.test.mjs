import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const script = path.join(root, "scripts", "prepare-android-build.mjs");

function runPreparation(stack, output, name = "Kele & Sons") {
  return execFileSync(process.execPath, [
    script,
    "--stack", stack,
    "--slug", "app1",
    "--app-id", "com.example.generated",
    "--name", name,
    "--version-name", "2.3.1",
    "--version-code", "7",
    "--output", output
  ], { cwd: root, encoding: "utf8" });
}

test("prepares Kotlin and NDK projects with app assets and app metadata", (t) => {
  const temp = mkdtempSync(path.join(os.tmpdir(), "kg-native-test-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));

  const kotlin = path.join(temp, "kotlin");
  runPreparation("kotlin-java", kotlin, "Kele $& Sons");
  assert.match(readFileSync(path.join(kotlin, "app", "build.gradle.kts"), "utf8"), /val appId = "com\.example\.generated"/);
  assert.match(readFileSync(path.join(kotlin, "app", "src", "main", "AndroidManifest.xml"), "utf8"), /Kele \$&amp; Sons/);
  assert.ok(readFileSync(path.join(kotlin, "app", "src", "main", "assets", "www", "apps", "app1", "index.html")));

  const ndk = path.join(temp, "ndk");
  runPreparation("native-ndk", ndk);
  assert.ok(readFileSync(path.join(ndk, "app", "src", "main", "cpp", "native-lib.cpp")));
  assert.match(readFileSync(path.join(ndk, "app", "build.gradle.kts"), "utf8"), /externalNativeBuild/);
});

test("prepares Flutter assets, package metadata, and biometric permission", (t) => {
  const temp = mkdtempSync(path.join(os.tmpdir(), "kg-flutter-test-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const gradle = path.join(temp, "android", "app", "build.gradle");
  const manifest = path.join(temp, "android", "app", "src", "main", "AndroidManifest.xml");
  const mainActivity = path.join(temp, "android", "app", "src", "main", "kotlin", "com", "example", "app", "MainActivity.kt");
  mkdirSync(path.dirname(gradle), { recursive: true });
  mkdirSync(path.dirname(manifest), { recursive: true });
  mkdirSync(path.dirname(mainActivity), { recursive: true });
  mkdirSync(path.join(temp, "lib"), { recursive: true });
  writeFileSync(gradle, [
    'applicationId "com.example.old"',
    "minSdk flutter.minSdkVersion",
    "versionCode flutter.versionCode",
    "versionName flutter.versionName"
  ].join("\n"));
  writeFileSync(manifest, '<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application /></manifest>');
  writeFileSync(mainActivity, [
    "package com.example.app",
    "import io.flutter.embedding.android.FlutterActivity",
    "class MainActivity : FlutterActivity()"
  ].join("\n"));
  writeFileSync(path.join(temp, "pubspec.yaml"), "name: flutter_created_project\n");
  writeFileSync(path.join(temp, "lib", "main.dart"), "void main() {}\n");

  runPreparation("flutter-dart", temp, "Kele $name & Sons");
  assert.match(readFileSync(gradle, "utf8"), /applicationId "com\.example\.generated"/);
  assert.match(readFileSync(gradle, "utf8"), /minSdk 23/);
  assert.match(readFileSync(path.join(temp, "pubspec.yaml"), "utf8"), /version: 2\.3\.1\+7/);
  assert.ok(readFileSync(path.join(temp, "lib", "main.dart"), "utf8").includes(String.raw`Kele \$name & Sons`));
  assert.match(readFileSync(manifest, "utf8"), /android\.permission\.USE_BIOMETRIC/);
  assert.match(readFileSync(manifest, "utf8"), /android\.permission\.INTERNET/);
  assert.match(readFileSync(manifest, "utf8"), /kg_network_security_config/);
  assert.match(readFileSync(mainActivity, "utf8"), /FlutterFragmentActivity/);
  assert.ok(readFileSync(path.join(temp, "android", "app", "src", "main", "res", "xml", "kg_network_security_config.xml")));
  assert.ok(readFileSync(path.join(temp, "assets", "www", "core", "loader.js")));
});

test("build preparation consumes an external Studio workspace without apps/<slug>", (t) => {
  const temp = mkdtempSync(path.join(os.tmpdir(), "kg-external-build-test-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const stage = path.join(root, "scripts", "stage-external-html.mjs");
  const sourceRoot = path.join(temp, "source");
  execFileSync(process.execPath, [
    stage,
    "--slug", "from-studio",
    "--app-id", "com.example.fromstudio",
    "--name", "Studio App",
    "--version-name", "1.0.0",
    "--version-code", "1",
    "--output", sourceRoot
  ], {
    cwd: root,
    env: {
      ...process.env,
      KG_STUDIO_HTML: "<!doctype html><html><body><h1>External source</h1></body></html>"
    },
    stdio: ["ignore", "pipe", "pipe"]
  });

  const android = path.join(temp, "android");
  execFileSync(process.execPath, [
    script,
    "--stack", "kotlin-java",
    "--slug", "from-studio",
    "--app-id", "com.example.fromstudio",
    "--name", "Studio App",
    "--version-name", "1.0.0",
    "--version-code", "1",
    "--source-dir", path.join(sourceRoot, "apps", "from-studio"),
    "--output", android
  ], { cwd: root, encoding: "utf8" });

  const packagedHtml = readFileSync(
    path.join(android, "app", "src", "main", "assets", "www", "apps", "from-studio", "index.html"),
    "utf8"
  );
  assert.match(packagedHtml, /External source/);
  assert.match(packagedHtml, /KGNativeBiometric/);
});
