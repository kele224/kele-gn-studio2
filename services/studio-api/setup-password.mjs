import { hashStudioPassword } from "./lib.mjs";

const password = process.env.KG_STUDIO_PASSWORD_INPUT;
if (!password) {
  console.error("Définis KG_STUDIO_PASSWORD_INPUT dans ton terminal avant de lancer ce script.");
  process.exit(1);
}
console.log(await hashStudioPassword(password));
