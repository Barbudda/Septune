"use client";

import { useId, useState, useTransition } from "react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { setRepoClientName } from "@/lib/account-settings/actions";
import { Notice, SubmitButton } from "./form-bits";

/** Groups this site under a client on the Repositories page. Empty removes the grouping. */
export function RepoClientName({ repoId, initial, known }: { repoId: string; initial: string | null; known: string[] }) {
  const [value, setValue] = useState(initial ?? "");
  const [pending, start] = useTransition();
  const [res, setRes] = useState<{ ok: boolean; error?: string; message?: string } | null>(null);
  const listId = useId();
  const inputId = useId();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Client</CardTitle>
        <CardDescription>Group sites by the client they belong to. The Sites page can then be filtered by client.</CardDescription>
      </CardHeader>
      <form
        className="space-y-3 px-5 pb-5"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            setRes(null);
            try {
              setRes(await setRepoClientName(repoId, value));
            } catch {
              setRes({ ok: false, error: "Something went wrong. Please try again." });
            }
          });
        }}
      >
        <label htmlFor={inputId} className="block text-sm font-medium text-fg-muted">
          Client name
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <input
            id={inputId}
            list={listId}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={80}
            placeholder="Leave empty for no client"
            className="h-10 w-full max-w-sm rounded-lg border border-border bg-surface/60 px-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus-visible:border-molten focus-visible:ring-2 focus-visible:ring-molten/30"
          />
          <datalist id={listId}>
            {known.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
          <SubmitButton pending={pending}>{pending ? "Saving..." : "Save"}</SubmitButton>
        </div>
        <Notice error={res?.error} message={res?.ok ? res.message : null} />
      </form>
    </Card>
  );
}
