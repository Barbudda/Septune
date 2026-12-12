import type { Framework } from "@/types";

/**
 * Un site peut être surveillé sans dépôt (beaucoup de clients n'en ont pas).
 * Représentation retenue, sans migration : owner = "" et full_name = nom d'hôte
 * (« exemple.fr »). Les colonnes not null et l'index unique (user_id, full_name)
 * restent satisfaits, et un hôte ne contient jamais « / », contrairement à « owner/repo ».
 */
export function hasGithubRepo(repo: { owner: string; fullName: string }): boolean {
  return repo.owner !== "" && repo.fullName.includes("/");
}

/** « owner/repo » depuis ce qu'on colle : la page github.com, une URL de clone ou le nom seul. */
export function parseRepoInput(input: string): { owner: string; name: string } | null {
  const parts = input
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "")
    .replace(/^git@github\.com:/i, "")
    .replace(/\.git$/i, "")
    .replace(/\/+$/, "")
    .split("/");
  if (parts.length !== 2) return null;
  const [owner, name] = parts.map((p) => p.trim());
  // Les caractères que GitHub accepte ; le reste finirait dans un chemin d'API.
  if (!owner || !name || !/^[A-Za-z0-9-]+$/.test(owner) || !/^[A-Za-z0-9._-]+$/.test(name) || name === "." || name === "..") return null;
  return { owner, name };
}

/** Le framework d'un dépôt, d'après son package.json et les fichiers de config à la racine. */
export function detectFramework(
  packageJson: string | null,
  rootFiles: string[],
): { framework: Framework; confidence: number } {
  let deps: Record<string, string> = {};
  if (packageJson) {
    try {
      const pkg = JSON.parse(packageJson) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
      deps = { ...pkg.devDependencies, ...pkg.dependencies };
    } catch {
      /* package.json illisible : on se rabat sur les fichiers */
    }
  }
  const has = (...names: string[]) => names.some((n) => n in deps);
  const file = (re: RegExp) => rootFiles.some((f) => re.test(f));

  if (has("next") || file(/^next\.config\./)) return { framework: "nextjs", confidence: has("next") ? 95 : 80 };
  if (has("nuxt", "nuxt3") || file(/^nuxt\.config\./)) return { framework: "nuxt", confidence: has("nuxt", "nuxt3") ? 95 : 80 };
  if (has("astro") || file(/^astro\.config\./)) return { framework: "astro", confidence: has("astro") ? 95 : 80 };
  if (has("@sveltejs/kit") || file(/^svelte\.config\./)) return { framework: "sveltekit", confidence: has("@sveltejs/kit") ? 95 : 75 };
  if (has("@remix-run/react", "@remix-run/node", "@react-router/dev")) return { framework: "remix", confidence: 90 };
  if (has("vite") && has("react")) return { framework: "vite-react", confidence: 85 };
  if (rootFiles.includes("index.html") && !packageJson) return { framework: "static", confidence: 70 };
  return { framework: "static", confidence: 30 };
}
