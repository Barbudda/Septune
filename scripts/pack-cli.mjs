// Construit la CLI et écrit cli/septune.tgz, l'archive jointe à chaque release
// GitHub (Septune n'est pas publié sur npm). npm install -g <url de l'archive>.
import { execSync } from "node:child_process";
import { renameSync } from "node:fs";

execSync("npm run cli:build", { stdio: "inherit" });
const [{ filename }] = JSON.parse(execSync("npm pack --json", { cwd: "cli" }).toString());
renameSync(`cli/${filename}`, "cli/septune.tgz");
console.log(`cli/septune.tgz (${filename})`);
