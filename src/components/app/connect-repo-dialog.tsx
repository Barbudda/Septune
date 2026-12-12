"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X, Loader2, ArrowRight } from "lucide-react";
import type { Framework } from "@/types";
import { connectInstalledRepo, connectRepository, connectSite, listInstalledRepos, type InstalledRepo } from "@/lib/data/actions";
import { GithubIcon } from "@/components/brand/github-icon";

const FRAMEWORKS: { value: Framework; label: string }[] = [
  { value: "nextjs", label: "Next.js" },
  { value: "nuxt", label: "Nuxt" },
  { value: "astro", label: "Astro" },
  { value: "sveltekit", label: "SvelteKit" },
  { value: "remix", label: "Remix" },
  { value: "vite-react", label: "Vite + React" },
  { value: "mdx", label: "MDX" },
  { value: "static", label: "Static" },
];

type Way = "site" | "github" | "manual";

const WAYS: { value: Way; label: string }[] = [
  { value: "site", label: "Site URL" },
  { value: "github", label: "GitHub repository" },
  { value: "manual", label: "Enter by hand" },
];

type Picker =
  | { state: "loading" }
  | { state: "ready"; configured: boolean; connected: boolean; repos: InstalledRepo[]; error?: string };

/**
 * Trigger button + modal that connects a site. Three ways in: the production URL
 * alone (no repository needed), a repository picked from the GitHub App
 * installation, or "owner/repo" typed by hand as a fallback.
 */
export function ConnectRepoButton({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [productionUrl, setProductionUrl] = useState("");
  const [framework, setFramework] = useState<Framework>("nextjs");
  const [way, setWay] = useState<Way>("site");
  const [picked, setPicked] = useState("");
  const [picker, setPicker] = useState<Picker>({ state: "loading" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // La liste des dépôts de l'installation ne se charge que si on ouvre cet onglet.
  useEffect(() => {
    if (!open || way !== "github" || picker.state === "ready") return;
    let alive = true;
    listInstalledRepos()
      .then((r) => alive && setPicker({ state: "ready", configured: r.configured, connected: r.connected, repos: r.repos, error: r.error }))
      .catch(() => alive && setPicker({ state: "ready", configured: true, connected: true, repos: [], error: "Couldn't load your repositories." }));
    return () => {
      alive = false;
    };
  }, [open, way, picker.state]);

  // Native <dialog>: showModal() provides the focus trap, Escape handling and
  // focus restore to the trigger; we also lock background scroll while open.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
    } else if (!open && dialog.open) {
      dialog.close();
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res =
      way === "site"
        ? await connectSite({ productionUrl, framework })
        : way === "github"
          ? await connectInstalledRepo({ fullName: picked, productionUrl })
          : await connectRepository({ fullName, productionUrl, framework });
    setSaving(false);
    if (res.ok) {
      setOpen(false);
      setFullName("");
      setProductionUrl("");
      setPicked("");
      setPicker({ state: "loading" });
      router.refresh();
    } else {
      setError(res.error ?? "Couldn't connect.");
    }
  };

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="connect-repo-title"
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        onClick={(e) => {
          // A click on the backdrop targets the <dialog> element itself.
          if (e.target === dialogRef.current) setOpen(false);
        }}
        className="z-[120] m-auto w-full max-w-md overflow-hidden rounded-2xl border border-border bg-elevated p-0 text-fg shadow-2xl shadow-black/50 backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        {open && (
          <div className="relative">
            <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
              <span className="grid size-8 place-items-center rounded-lg border border-border bg-surface">
                <GithubIcon className="size-4 text-fg" />
              </span>
              <div className="flex-1">
                <h2 id="connect-repo-title" className="text-sm font-semibold text-fg">
                  Connect a site
                </h2>
                <p className="text-[11px] text-fg-subtle">
                  Add the production URL to start auditing. A repository is optional.
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="grid size-7 place-items-center rounded-md text-fg-subtle hover:text-fg"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={submit} className="space-y-4 p-5">
              <div role="radiogroup" aria-label="How to connect" className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-surface/60 p-1">
                {WAYS.map((w) => (
                  <button
                    key={w.value}
                    type="button"
                    role="radio"
                    aria-checked={way === w.value}
                    onClick={() => {
                      setWay(w.value);
                      setError(null);
                    }}
                    className={`h-8 rounded-md px-2 text-xs font-medium transition-colors ${
                      way === w.value ? "bg-elevated text-fg shadow-sm" : "text-fg-subtle hover:text-fg"
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>

              {way === "manual" && (
                <Field label="Repository" hint="owner / name">
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="acme/acme-saas-web"
                    required
                    autoFocus
                    className="h-10 w-full rounded-lg border border-border bg-surface/60 px-3 font-mono text-sm text-fg outline-none placeholder:text-fg-subtle focus-visible:border-molten/50"
                  />
                </Field>
              )}

              {way === "github" && <RepoPicker picker={picker} picked={picked} onPick={setPicked} />}

              <Field label="Production URL">
                <input
                  type="url"
                  value={productionUrl}
                  onChange={(e) => setProductionUrl(e.target.value)}
                  placeholder="https://acme.com"
                  required
                  autoFocus={way === "site"}
                  className="h-10 w-full rounded-lg border border-border bg-surface/60 px-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus-visible:border-molten/50"
                />
              </Field>

              {way !== "github" && (
                <Field label="Framework" hint={way === "site" ? "best guess" : undefined}>
                  <select
                    value={framework}
                    onChange={(e) => setFramework(e.target.value as Framework)}
                    className="h-10 w-full rounded-lg border border-border bg-surface/60 px-3 text-sm text-fg outline-none focus-visible:border-molten/50"
                  >
                    {FRAMEWORKS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </Field>
              )}

              {error && (
                <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-medium text-fg-muted transition-colors hover:text-fg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || (way === "github" && !picked)}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-molten px-5 text-sm font-medium text-ink transition-colors hover:bg-molten-bright disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <>
                      Connect
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </dialog>
    </>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-2 text-sm font-medium text-fg-muted">
        {label}
        {hint && <span className="text-[11px] text-fg-subtle">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

/** Le choix d'un dépôt parmi ceux que l'installation de l'App voit. */
function RepoPicker({ picker, picked, onPick }: { picker: Picker; picked: string; onPick: (v: string) => void }) {
  const note = "text-sm text-fg-muted";
  if (picker.state === "loading") {
    return (
      <p className={`${note} flex items-center gap-2`} role="status">
        <Loader2 className="size-4 animate-spin" />
        Loading your repositories
      </p>
    );
  }
  if (!picker.configured) {
    return <p className={note}>The GitHub App isn&apos;t set up on this server yet. Connect the site by URL, or enter the repository by hand.</p>;
  }
  if (!picker.connected) {
    return (
      <div className="space-y-3">
        <p className={note}>Install the Septune GitHub App to pick a repository. Septune can then open pull requests for you, always on a new branch.</p>
        <a
          href="/api/github/install"
          className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-4 text-sm font-medium text-fg transition-colors hover:border-molten/50"
        >
          <GithubIcon className="size-4" />
          Install the GitHub App
        </a>
      </div>
    );
  }
  const free = picker.repos.filter((r) => !r.alreadyConnected);
  return (
    <div className="space-y-2">
      <Field label="Repository" hint="from your installation">
        <select
          value={picked}
          onChange={(e) => onPick(e.target.value)}
          required
          className="h-10 w-full rounded-lg border border-border bg-surface/60 px-3 font-mono text-sm text-fg outline-none focus-visible:border-molten/50"
        >
          <option value="">{free.length ? "Choose a repository" : "No repository left to connect"}</option>
          {free.map((r) => (
            <option key={r.fullName} value={r.fullName}>
              {r.fullName}
              {r.private ? " (private)" : ""}
            </option>
          ))}
        </select>
      </Field>
      <p className="text-[11px] text-fg-subtle">The default branch and the framework are read from the repository itself.</p>
      {picker.error && <p className="text-xs text-danger">{picker.error}</p>}
    </div>
  );
}
