"use client";

import { useRef, useState } from "react";
import { eraseUser, grantPlan, saveNote } from "@/lib/admin/actions";
import { Field, SelectField, SubmitButton, TextArea } from "@/components/app/form-bits";
import { useRunner } from "./run-button";

export function GrantForm({ userId, current }: { userId: string; current: boolean }) {
  const { pending, run, notice } = useRunner();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const plan = String(f.get("plan")) as "pro" | "studio" | "none";
        const dur = String(f.get("months"));
        run(() => grantPlan(userId, plan, plan === "none" || dur === "forever" ? null : Number(dur)));
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField label="Offre accordée" name="plan" defaultValue="pro">
          <option value="pro">Pro</option>
          <option value="studio">Studio</option>
          {current && <option value="none">Retirer l&apos;offre accordée</option>}
        </SelectField>
        <SelectField label="Durée" name="months" defaultValue="3">
          {[1, 3, 6, 12, 24].map((m) => (
            <option key={m} value={m}>
              {m} mois
            </option>
          ))}
          <option value="forever">Sans fin</option>
        </SelectField>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending={pending} tone="outline">
          {pending ? "Enregistrement..." : "Accorder"}
        </SubmitButton>
        {notice}
      </div>
    </form>
  );
}

export function NoteForm({ userId, note }: { userId: string; note: string }) {
  const { pending, run, notice } = useRunner();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const text = String(new FormData(e.currentTarget).get("note") ?? "");
        run(() => saveNote(userId, text));
      }}
    >
      <TextArea label="Note privée (jamais visible du client)" name="note" rows={4} maxLength={2000} defaultValue={note} />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending={pending} tone="outline">
          {pending ? "Enregistrement..." : "Enregistrer la note"}
        </SubmitButton>
        {notice}
      </div>
    </form>
  );
}

/** Zone à part : la suppression est définitive, elle passe par une boîte native et l'adresse recopiée. */
export function EraseZone({ userId, email }: { userId: string; email: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const { pending, run, notice } = useRunner();
  const match = typed.trim().toLowerCase() === email.toLowerCase();
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setTyped("");
          ref.current?.showModal();
        }}
        className="inline-flex h-9 items-center rounded-md border border-danger/50 px-3 text-sm font-medium text-danger transition-colors hover:bg-danger/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
      >
        Supprimer définitivement
      </button>
      {notice}
      <dialog
        ref={ref}
        aria-labelledby="erase-title"
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-danger/50 bg-elevated p-5 text-fg backdrop:bg-black/70"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!match) return;
            ref.current?.close();
            run(() => eraseUser(userId, typed));
          }}
          className="space-y-4"
        >
          <h2 id="erase-title" className="text-base font-semibold text-fg">
            Supprimer ce compte pour toujours ?
          </h2>
          <p className="text-sm text-fg-muted">
            L&apos;abonnement est annulé chez Stripe, puis le compte, ses sites et ses audits sont effacés. Rien ne se récupère.
          </p>
          <Field
            label={`Recopie ${email} pour confirmer`}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="none"
          />
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="h-10 rounded-md border border-border px-4 text-sm text-fg transition-colors hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-molten"
            >
              Annuler
            </button>
            <SubmitButton tone="danger" disabled={!match || pending}>
              Supprimer pour toujours
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </div>
  );
}
