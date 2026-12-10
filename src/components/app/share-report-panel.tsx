"use client";

import { useState } from "react";
import { Check, Copy, Link2, Loader2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createReportShare, revokeReportShare } from "@/lib/share/actions";

/**
 * Lien public en lecture seule vers ce rapport, à envoyer à un client.
 * `disabledReason` : affiché à la place des boutons quand le partage est
 * impossible (mode sans Supabase).
 */
export function ShareReportPanel({
  auditId,
  initialUrl,
  disabledReason,
}: {
  auditId: string;
  initialUrl: string | null;
  disabledReason?: string;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState<"create" | "revoke" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const run = async (kind: "create" | "revoke") => {
    setBusy(kind);
    setError(null);
    try {
      const res = kind === "create" ? await createReportShare(auditId) : await revokeReportShare(auditId);
      if (!res.ok) setError(res.error ?? "Something went wrong. Please try again.");
      else setUrl(kind === "create" ? (res.url ?? null) : null);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy. Select the link and copy it by hand.");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Link2 className="size-4 text-fg-subtle" aria-hidden />
          Share this report
        </CardTitle>
        <CardDescription>
          {disabledReason ?? "Anyone with the link can read this report. You can turn it off anytime."}
        </CardDescription>
      </CardHeader>
      {!disabledReason && (
        <div className="px-5 pb-5">
          {url ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                value={url}
                aria-label="Public report link"
                onFocus={(e) => e.currentTarget.select()}
                className="h-10 min-w-0 flex-1 rounded-md border border-border bg-code px-3 font-mono text-xs text-fg-muted transition-colors hover:border-molten/50 focus-visible:border-molten"
              />
              <Button variant="secondary" onClick={copy} disabled={busy !== null} className="sm:w-32">
                {copied ? <Check className="size-4 text-signal" /> : <Copy className="size-4" />}
                {copied ? "Copied" : "Copy link"}
              </Button>
              <Button variant="outline" onClick={() => run("revoke")} disabled={busy !== null}>
                {busy === "revoke" && <Loader2 className="size-4 animate-spin" />}
                {busy === "revoke" ? "Turning off…" : "Turn off link"}
              </Button>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => run("create")} disabled={busy !== null}>
              {busy === "create" ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />}
              {busy === "create" ? "Creating link…" : "Create share link"}
            </Button>
          )}
          <p role="status" aria-live="polite" className="mt-2 min-h-4 text-xs text-danger">
            {error}
          </p>
        </div>
      )}
    </Card>
  );
}
