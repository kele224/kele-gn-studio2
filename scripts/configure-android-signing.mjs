/**
 * Ajoute une configuration de signature release sans écrire les mots de passe dans Gradle.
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

const secrets = [
  process.env.ANDROID_KEYSTORE_BASE64,
  process.env.ANDROID_KEYSTORE_PASSWORD,
  process.env.ANDROID_KEY_ALIAS,
  process.env.ANDROID_KEY_PASSWORD
];
if (secrets.every((value) => !value)) {
  console.log("Secrets de signature absents; les builds release ne seront pas configurés.");
  process.exit(0);
}
if (secrets.some((value) => !value)) {
  throw new Error("Les quatre secrets Android de signature sont requis.");
}
if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(secrets[0])) {
  throw new Error("ANDROID_KEYSTORE_BASE64 n'est pas un Base64 valide.");
}

const gradleFile = path.resolve(args["gradle-file"] || "");
const keystoreFile = path.resolve(args["keystore-file"] || "");
if (!fs.existsSync(gradleFile) || !keystoreFile || keystoreFile === path.parse(keystoreFile).root) {
  throw new Error("Fichier Gradle ou keystore cible invalide.");
}

const keystore = Buffer.from(secrets[0], "base64");
if (!keystore.length) throw new Error("Le keystore encodé est vide.");
fs.writeFileSync(keystoreFile, keystore, { mode: 0o600 });

const config = gradleFile.endsWith(".kts")
  ? `
android {
    signingConfigs {
        create("kgRelease") {
            storeFile = file("${path.basename(keystoreFile)}")
            storePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias = System.getenv("ANDROID_KEY_ALIAS")
            keyPassword = System.getenv("ANDROID_KEY_PASSWORD")
        }
    }
    buildTypes {
        getByName("release") {
            signingConfig = signingConfigs.getByName("kgRelease")
        }
    }
}
`
  : `
android {
    signingConfigs {
        release {
            storeFile file("${path.basename(keystoreFile)}")
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
`;

fs.appendFileSync(gradleFile, config, "utf8");
console.log("Configuration de signature release ajoutée.");
