/**
 * Crée un workspace temporaire depuis le HTML envoyé par KG-Studio.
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

const slug = (args.slug || "").trim().toLowerCase();
const appId = (args["app-id"] || "").trim();
const name = (args.name || "").trim();
const versionName = (args["version-name"] || "1.0.0").trim();
const versionCode = (args["version-code"] || "1").trim();
const signature = (args.signature || "# Kele-GN #").trim();
const output = path.resolve(args.output || "");
const html = process.env.KG_STUDIO_HTML || "";
const maxBytes = 24 * 1024;
const encodedHtmlSize = Buffer.byteLength(html, "utf8");

if (!/^[a-z][a-z0-9-]{1,40}$/.test(slug)) {
  throw new Error(`Slug invalide: ${slug}`);
}
if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/.test(appId)) {
  throw new Error(`app_id invalide: ${appId}`);
}
if (!name || /[\r\n]/.test(name) || /[\r\n]/.test(signature)) {
  throw new Error("Nom ou signature invalide.");
}
if (!/^[0-9]+(?:\.[0-9]+){0,2}(?:[-+][A-Za-z0-9.-]+)?$/.test(versionName)) {
  throw new Error(`versionName invalide: ${versionName}`);
}
if (!/^[1-9][0-9]*$/.test(versionCode)) {
  throw new Error(`versionCode invalide: ${versionCode}`);
}
if (!output || output === path.parse(output).root) {
  throw new Error("Dossier de sortie invalide.");
}
if (encodedHtmlSize === 0 || encodedHtmlSize > maxBytes) {
  throw new Error(`Le HTML doit peser entre 1 octet et ${maxBytes} octets (24 Kio).`);
}
if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(html)) {
  throw new Error("Le HTML contient des caractères de contrôle non autorisés.");
}
if (!/<(?:!doctype\s+html|html)\b/i.test(html)) {
  throw new Error("Le code reçu ne semble pas être un document HTML.");
}

const appDir = path.join(output, "apps", slug);
if (fs.existsSync(appDir)) {
  throw new Error(`Le dossier source existe déjà: ${appDir}`);
}

fs.mkdirSync(appDir, { recursive: true });
const biometricBootstrap = `
<script type="module">
  import { init as initKgBiometric } from "../../core/plugins/native-biometric.js";
  window.KGNativeBiometric = initKgBiometric();
</script>
`;
const closingBodyTags = Array.from(html.matchAll(/<\/body\s*>/ig));
const closingBody = closingBodyTags.at(-1);
const htmlWithNativeBridge = closingBody
  ? `${html.slice(0, closingBody.index)}${biometricBootstrap}${html.slice(closingBody.index)}`
  : `${html}\n${biometricBootstrap}`;
fs.writeFileSync(path.join(appDir, "index.html"), htmlWithNativeBridge, {
  encoding: "utf8",
  flag: "wx"
});
fs.writeFileSync(
  path.join(appDir, "config.json"),
  `${JSON.stringify({
    slug,
    name,
    app_id: appId,
    signature,
    versionName,
    versionCode: Number(versionCode),
    stack: "capacitor",
    corePath: "../../core/plugins",
    swPath: "./sw.js",
    defaultRoute: "home",
    plugins: ["storage", "offline-sw", "toast", "router", "notes", "backup-json", "native-biometric"],
    permissions: ["INTERNET", "ACCESS_NETWORK_STATE", "USE_BIOMETRIC"]
  }, null, 2)}\n`,
  { encoding: "utf8", flag: "wx" }
);
fs.writeFileSync(
  path.join(appDir, "manifest.json"),
  `${JSON.stringify({
    id: appId,
    name,
    short_name: name.slice(0, 20),
    description: `${name} — ${signature}`,
    start_url: "./index.html",
    display: "standalone",
    background_color: "#0f172a",
    theme_color: "#0f766e",
    icons: []
  }, null, 2)}\n`,
  { encoding: "utf8", flag: "wx" }
);

console.log(`HTML temporaire préparé pour ${slug}; ${encodedHtmlSize} octets.`);
