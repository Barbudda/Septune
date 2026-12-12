"use client";

import { useRef } from "react";
import { replyAsStaff } from "@/lib/admin/actions";
import { SubmitButton, TextArea } from "@/components/app/form-bits";
import { useRunner } from "./run-button";

export function StaffReply({ ticketId }: { ticketId: string }) {
  const { pending, run, notice } = useRunner();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const body = String(new FormData(e.currentTarget).get("body") ?? "");
        run(async () => {
          const r = await replyAsStaff(ticketId, body);
          if (r.ok) ref.current?.reset();
          return r;
        });
      }}
    >
      <TextArea label="Ta réponse (envoyée au client par e-mail)" name="body" rows={5} required maxLength={5000} />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending={pending}>{pending ? "Envoi..." : "Envoyer la réponse"}</SubmitButton>
        {notice}
      </div>
    </form>
  );
}
