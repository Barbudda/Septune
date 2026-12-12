// Prépare l'accès à la console admin : npm run admin:setup
//
// Demande un mot de passe (jamais affiché, jamais écrit), crée le secret du
// code à six chiffres, et imprime les deux variables à coller dans .env.local
// et sur Vercel. Rien n'est enregistré ni envoyé. Relancer la commande et
// remplacer les variables ferme toutes les sessions ouvertes de la console.
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { MIN_PASSWORD_LENGTH, hashPassword, newTotpSecret } from "../src/lib/admin/crypto.ts";

let muted = false;
const output = new Writable({
  write(chunk, _enc, done) {
    if (!muted) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
const lines = rl[Symbol.asyncIterator]();
async function secretPrompt(label) {
  process.stdout.write(label);
  muted = true;
  const { value } = await lines.next();
  muted = false;
  process.stdout.write("\n");
  return value ?? "";
}

const password = await secretPrompt(`Mot de passe de la console (${MIN_PASSWORD_LENGTH} caractères au moins) : `);
const again = await secretPrompt("Encore une fois : ");
rl.close();

if (password.length < MIN_PASSWORD_LENGTH) {
  console.error(`\nTrop court : il faut ${MIN_PASSWORD_LENGTH} caractères au moins. Une phrase fait très bien l'affaire.`);
  process.exitCode = 1;
} else if (password !== again) {
  console.error("\nLes deux saisies sont différentes. Rien n'a été créé.");
  process.exitCode = 1;
} else {
  const totp = newTotpSecret();
  console.log(`
1. Dans ton application d'authentification (Google Authenticator, 1Password, Aegis…),
   ajoute un compte « Septune » avec cette clé (type : basé sur l'heure) :

   ${totp.match(/.{4}/g).join(" ")}

   ou par lien : otpauth://totp/Septune%20console?secret=${totp}&issuer=Septune

2. Colle ces deux lignes dans .env.local et dans Vercel (Production, « Sensitive ») :

SEPTUNE_ADMIN_PASSWORD_HASH=${await hashPassword(password)}
SEPTUNE_ADMIN_TOTP_SECRET=${totp}

3. Vérifie que RANKFORGE_ADMIN_EMAILS contient l'adresse de ton compte Septune.

Ensuite : connecte-toi sur /login, puis ouvre /admin. Efface ce terminal après usage.
`);
}
