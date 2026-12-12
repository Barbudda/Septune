"use client";

import { useActionState, useEffect, useRef } from "react";
import { createTicketAction, replyAction, type SupportState } from "@/lib/support/actions";
import { BODY_MAX, CATEGORY_LABEL, SUBJECT_MAX, TICKET_CATEGORIES } from "@/lib/support/tickets";
import { Field, Notice, SelectField, SubmitButton, TextArea } from "./form-bits";

const IDLE: SupportState = { status: "idle" };

function useResetOnDone(state: SupportState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "done") ref.current?.reset();
  }, [state]);
  return ref;
}

export function NewTicketForm() {
  const [state, action, pending] = useActionState(createTicketAction, IDLE);
  const ref = useResetOnDone(state);
  return (
    <form ref={ref} action={action} className="space-y-4 px-5 pb-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_14rem]">
        <Field label="Subject" name="subject" required minLength={3} maxLength={SUBJECT_MAX} autoComplete="off" />
        <SelectField label="Category" name="category" defaultValue="other" required>
          {TICKET_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABEL[c]}
            </option>
          ))}
        </SelectField>
      </div>
      <TextArea
        label="What happened? Include the site, the page and what you expected."
        name="message"
        rows={5}
        required
        maxLength={BODY_MAX}
      />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pending={pending}>{pending ? "Sending..." : "Send request"}</SubmitButton>
        <Notice error={state.status === "error" ? state.error : null} message={state.status === "done" ? state.message : null} />
      </div>
    </form>
  );
}

export function ReplyForm({ ticketId }: { ticketId: string }) {
  const [state, action, pending] = useActionState(replyAction, IDLE);
  const ref = useResetOnDone(state);
  return (
    <form ref={ref} action={action} className="space-y-3 border-t border-border pt-4">
      <input type="hidden" name="ticketId" value={ticketId} />
      <TextArea label="Reply" name="message" rows={3} required maxLength={BODY_MAX} />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pending={pending} tone="outline">
          {pending ? "Sending..." : "Send reply"}
        </SubmitButton>
        <Notice error={state.status === "error" ? state.error : null} message={state.status === "done" ? state.message : null} />
      </div>
    </form>
  );
}
