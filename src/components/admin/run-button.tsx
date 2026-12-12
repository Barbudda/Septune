"use client";

import { useState, useTransition } from "react";
import type { AdminResult } from "@/lib/admin/actions";
import { Notice } from "@/components/app/form-bits";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

const BASE =
  "inline-flex h-9 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-molten disabled:cursor-not-allowed disabled:opacity-60";
const TONE = {
  neutral: "border-border text-fg hover:border-molten/60 hover:bg-surface/60",
  primary: "border-transparent bg-molten text-ink hover:bg-molten-bright",
  danger: "border-danger/50 text-danger hover:bg-danger/10",
} as const;

/** Lance une action serveur : état en cours, résultat annoncé, jamais bloqué si l'appel échoue. */
export function useRunner() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<AdminResult | null>(null);
  const run = (fn: () => Promise<AdminResult>) => {
    setResult(null);
    start(async () => {
      try {
        setResult(await fn());
      } catch {
        setResult({ ok: false, message: "La requête a échoué. Vérifie ta connexion et recommence." });
      }
    });
  };
  const notice = <Notice error={result && !result.ok ? result.message : null} message={result?.ok ? result.message : null} />;
  return { pending, run, notice, result };
}

export function RunButton({
  action,
  label,
  pendingLabel,
  confirm,
  tone = "neutral",
  disabled,
  disabledReason,
}: {
  action: () => Promise<AdminResult>;
  label: string;
  pendingLabel: string;
  /** Si présent, un second clic de confirmation est exigé, avec cette phrase. */
  confirm?: string;
  tone?: keyof typeof TONE;
  disabled?: boolean;
  /** Pourquoi le bouton est désactivé : affiché à côté, pas seulement en infobulle. */
  disabledReason?: string;
}) {
  const { pending, run, notice } = useRunner();
  const [asking, setAsking] = useState(false);

  return (
    <div className="space-y-1.5">
      {asking && !pending ? (
        <div role="group" aria-label="Confirmation" className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-fg">{confirm}</span>
          <button
            type="button"
            className={cn(BASE, tone === "danger" ? "border-transparent bg-danger text-ink hover:opacity-90" : TONE.primary)}
            onClick={() => {
              setAsking(false);
              run(action);
            }}
            autoFocus
          >
            Confirmer
          </button>
          <button type="button" className={cn(BASE, TONE.neutral)} onClick={() => setAsking(false)}>
            Annuler
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={pending || disabled}
          aria-busy={pending}
          className={cn(BASE, TONE[tone])}
          onClick={() => (confirm ? setAsking(true) : run(action))}
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {pending ? pendingLabel : label}
        </button>
      )}
      {disabled && disabledReason && <p className="text-sm text-amber">{disabledReason}</p>}
      {notice}
    </div>
  );
}
