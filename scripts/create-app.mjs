/**
 * Générateur d'application isolée depuis template-app/
 * Signature : # Kele-GN #
 */
import fs from "node:fs";
import path from "node:path";

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith("--") && i + 1 < process.argv.length) args[a.slice(2)] = process.argv[++i];
}

const slug = (args.slug || process.env.APP_SLUG || "").trim().toLowerCase();
const name = (args.name || process.env.APP_NAME || "").trim();
const appId = (args["app-id"] || process.env.APP_ID || "").trim();
const signature = (args.signature || process.env.APP_SIGNATURE || "# Kele-GN #").trim();

if (!/^[a-z][a-z0-9-]{1,40}$/.test(slug)) {
  console.error(`Slug invalide: "${slug}"`);
  process.exit(1);
}
if (!name) {
  console.error("Nom d'application manquant (--name)");
  process.exit(1);
}
if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/.test(appId)) {
  console.error(`app_id reverse-DNS invalide: "${appId}"`);
  process.exit(1);
}

const root = process.cwd();
const srcDir = path.join(root, "template-app");
const dstDir = path.join(root, "apps", slug);

if (!fs.existsSync(srcDir)) {
  console.error("Dossier template-app/ introuvable.");
  process.exit(1);
}
if (fs.existsSync(dstDir)) {
  console.error(`REFUS: apps/${slug} existe déjà (écrasement silencieux interdit).`);
  process.exit(1);
}

const replacements = {
  "__APP_SLUG__": slug,
  "__APP_NAME__": name,
  "__APP_ID__": appId,
  "__APP_SIGNATURE__": signature
};
const TEXT_EXT = new Set([".html", ".json", ".js", ".mjs", ".css", ".md", ".txt", ".xml", ".svg"]);

function copyRecursive(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const fromPath = path.join(from, entry.name);
    const toPath = path.join(to, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(fromPath, toPath);
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (TEXT_EXT.has(ext) || entry.name === ".gitkeep") {
        let content = fs.readFileSync(fromPath, "utf8");
        for (const [token, val] of Object.entries(replacements)) content = content.replaceAll(token, val);
        fs.writeFileSync(toPath, content, { encoding: "utf8" });
      } else {
        fs.copyFileSync(fromPath, toPath);
      }
    }
  }
}

copyRecursive(srcDir, dstDir);
console.log(`OK: apps/${slug}/ créée pour ${appId} (${signature})`);
