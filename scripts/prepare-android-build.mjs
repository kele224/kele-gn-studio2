/**
 * Prépare un projet Android natif temporaire depuis une app générée.
 * Signature : # Kele-GN #
 */
import fs from "node:fs";
import path from "node:path";

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const flag = process.argv[i];
  if (!flag.startsWith("--") || i + 1 >= process.argv.length) {
    throw new Error(`Argument invalide: ${flag}`);
  }
  args[flag.slice(2)] = process.argv[++i];
}

const stack = args.stack;
const slug = (args.slug || "").trim().toLowerCase();
const appId = (args["app-id"] || "").trim();
const name = (args.name || "").trim();
const versionName = (args["version-name"] || "1.0.0").trim();
const versionCode = (args["version-code"] || "1").trim();
const output = path.resolve(args.output || "");
const appSource = path.resolve(args["source-dir"] || path.join(process.cwd(), "apps", slug));

if (!["kotlin-java", "flutter-dart", "native-ndk"].includes(stack)) {
  throw new Error(`Stack Android non pris en charge: ${stack}`);
}
if (!/^[a-z][a-z0-9-]{1,40}$/.test(slug)) {
  throw new Error(`Slug invalide: ${slug}`);
}
if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/.test(appId)) {
  throw new Error(`app_id invalide: ${appId}`);
}
if (!name || !/^[1-9][0-9]*$/.test(versionCode)) {
  throw new Error("Nom ou versionCode invalide.");
}
if (!/^[0-9]+(?:\.[0-9]+){0,2}(?:[-+][A-Za-z0-9.-]+)?$/.test(versionName)) {
  throw new Error(`versionName invalide: ${versionName}`);
}
if (!output || output === path.parse(output).root) {
  throw new Error("Dossier de sortie invalide.");
}

const root = process.cwd();
if (output === root || output.startsWith(`${root}${path.sep}`)) {
  throw new Error("Le dossier de sortie doit rester hors du dépôt.");
}
if (!fs.existsSync(appSource) || !fs.statSync(appSource).isDirectory()) {
  throw new Error(`Dossier source d'application introuvable: ${appSource}`);
}

function replaceFile(file, replacements) {
  if (!fs.existsSync(file)) return;
  let content = fs.readFileSync(file, "utf8");
  for (const [token, replacement] of Object.entries(replacements)) {
    content = content.replaceAll(token, () => replacement);
  }
  fs.writeFileSync(file, content, "utf8");
}

function copyAppAssets(destination) {
  const webRoot = path.join(destination, "assets", "www");
  fs.mkdirSync(path.join(webRoot, "apps"), { recursive: true });
  fs.cpSync(appSource, path.join(webRoot, "apps", slug), { recursive: true });
  fs.cpSync(path.join(root, "core"), path.join(webRoot, "core"), { recursive: true });
}

function escapedXml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function dartStringLiteral(value) {
  return JSON.stringify(value).replaceAll("$", "\\$");
}

function findFiles(directory, filename, matches = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) findFiles(entryPath, filename, matches);
    else if (entry.isFile() && entry.name === filename) matches.push(entryPath);
  }
  return matches;
}

if (stack === "flutter-dart") {
  if (!fs.existsSync(path.join(output, "android"))) {
    throw new Error("Flutter doit d'abord générer le projet Android.");
  }
  fs.cpSync(path.join(root, "template-native/flutter/lib"), path.join(output, "lib"), {
    recursive: true,
    force: true
  });
  fs.mkdirSync(path.join(output, "assets"), { recursive: true });
  fs.cpSync(path.join(root, "template-native/flutter/pubspec.yaml"), path.join(output, "pubspec.yaml"));
  const networkSecurityConfig = path.join(
    output,
    "android",
    "app",
    "src",
    "main",
    "res",
    "xml",
    "kg_network_security_config.xml"
  );
  fs.mkdirSync(path.dirname(networkSecurityConfig), { recursive: true });
  fs.copyFileSync(
    path.join(root, "template-native/flutter/android/app/src/main/res/xml/kg_network_security_config.xml"),
    networkSecurityConfig
  );
  copyAppAssets(output);

  const replacements = {
    "__APP_SLUG__": slug,
    "__APP_NAME_DART__": dartStringLiteral(name),
    "__VERSION_NAME__": versionName,
    "__VERSION_CODE__": versionCode
  };
  replaceFile(path.join(output, "pubspec.yaml"), replacements);
  replaceFile(path.join(output, "lib", "main.dart"), replacements);

  const gradleFiles = [
    path.join(output, "android", "app", "build.gradle"),
    path.join(output, "android", "app", "build.gradle.kts")
  ];
  for (const file of gradleFiles) {
    if (!fs.existsSync(file)) continue;
    let gradle = fs.readFileSync(file, "utf8");
    const kotlinDsl = file.endsWith(".kts");
    gradle = gradle.replace(
      /applicationId\s*(?:=\s*)?["'][^"']+["']/,
      `applicationId${kotlinDsl ? " =" : ""} "${appId}"`
    );
    gradle = gradle.replace(/minSdk\s*(?:=\s*)?[\w.]+/, `minSdk${kotlinDsl ? " =" : ""} 23`);
    gradle = gradle.replace(/minSdkVersion\s+[\w.]+/, "minSdkVersion 23");
    gradle = gradle.replace(
      /versionCode\s*(?:=\s*)?[\w.]+/,
      `versionCode${kotlinDsl ? " =" : ""} ${versionCode}`
    );
    gradle = gradle.replace(
      /versionName\s*(?:=\s*)?[\w.]+/,
      `versionName${kotlinDsl ? " =" : ""} "${versionName.replaceAll('"', '\\"')}"`
    );
    fs.writeFileSync(file, gradle, "utf8");
  }
  const mainActivities = findFiles(path.join(output, "android", "app", "src", "main"), "MainActivity.kt");
  if (mainActivities.length !== 1) {
    throw new Error("Flutter doit générer exactement un MainActivity.kt.");
  }
  let mainActivity = fs.readFileSync(mainActivities[0], "utf8");
  if (!mainActivity.includes("FlutterFragmentActivity")) {
    mainActivity = mainActivity.replace(
      /import io\.flutter\.embedding\.android\.FlutterActivity/,
      "import io.flutter.embedding.android.FlutterFragmentActivity"
    ).replace(
      /:\s*FlutterActivity\s*\(/,
      ": FlutterFragmentActivity("
    );
  }
  if (!mainActivity.includes("FlutterFragmentActivity")) {
    throw new Error("Impossible de configurer FlutterFragmentActivity pour l'authentification biométrique.");
  }
  fs.writeFileSync(mainActivities[0], mainActivity, "utf8");
  const manifestPath = path.join(output, "android", "app", "src", "main", "AndroidManifest.xml");
  if (fs.existsSync(manifestPath)) {
    let manifest = fs.readFileSync(manifestPath, "utf8");
    if (!manifest.includes("android.permission.USE_BIOMETRIC")) {
      manifest = manifest.replace(
        /<manifest\b[^>]*>/,
        (tag) => `${tag}\n    <uses-permission android:name="android.permission.USE_BIOMETRIC" />`
      );
    }
    if (!manifest.includes("android.permission.INTERNET")) {
      manifest = manifest.replace(
        /<manifest\b[^>]*>/,
        (tag) => `${tag}\n    <uses-permission android:name="android.permission.INTERNET" />`
      );
    }
    if (!manifest.includes("android:networkSecurityConfig=")) {
      manifest = manifest.replace(
        "<application",
        '<application android:networkSecurityConfig="@xml/kg_network_security_config"'
      );
    }
    fs.writeFileSync(manifestPath, manifest, "utf8");
  }
} else {
  if (fs.existsSync(output)) {
    throw new Error(`Le dossier de sortie existe déjà: ${output}`);
  }
  fs.cpSync(path.join(root, "template-native", "android"), output, { recursive: true });
  if (stack === "native-ndk") {
    fs.cpSync(
      path.join(root, "template-native", "android-ndk", "app"),
      path.join(output, "app"),
      { recursive: true, force: true }
    );
  }
  copyAppAssets(path.join(output, "app", "src", "main"));

  const replacements = {
    "__APP_ID__": appId,
    "__APP_SLUG__": slug,
    "__APP_NAME__": escapedXml(name),
    "__VERSION_NAME__": versionName.replaceAll('"', '\\"'),
    "__VERSION_CODE__": versionCode
  };
  for (const relativePath of [
    "app/build.gradle.kts",
    "app/src/main/AndroidManifest.xml"
  ]) {
    replaceFile(path.join(output, relativePath), replacements);
  }
}

console.log(`Projet ${stack} préparé dans ${output}`);
