"use client";

import { useState, useTransition } from "react";
import { Download, LogOut, Trash2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  changeEmail,
  changePassword,
  deleteMyAccount,
  signOutEverywhere,
  updateProfile,
  type ActionResult,
} from "@/lib/account-settings/actions";
import { Field, Notice, SubmitButton } from "./form-bits";

/** One small form: runs `run`, shows its result, optionally clears fields on success. */
function useAction() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const run = (fn: () => Promise<ActionResult>, onOk?: () => void) =>
    start(async () => {
      setResult(null);
      let res: ActionResult;
      try {
        res = await fn();
      } catch {
        res = { ok: false, error: "Something went wrong. Please try again." };
      }
      setResult(res);
      if (res.ok) onOk?.();
    });
  return { pending, result, run };
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <div className="px-5 pb-5">{children}</div>
    </Card>
  );
}

function ProfileForm({ name, workspaceName }: { name: string; workspaceName: string }) {
  const [n, setN] = useState(name);
  const [w, setW] = useState(workspaceName);
  const { pending, result, run } = useAction();
  return (
    <Section title="Profile" description="How you and your workspace appear in Septune.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => updateProfile({ name: n, workspaceName: w }));
        }}
        className="space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name" value={n} onChange={(e) => setN(e.target.value)} maxLength={80} required autoComplete="name" />
          <Field label="Workspace name" value={w} onChange={(e) => setW(e.target.value)} maxLength={80} required />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <SubmitButton pending={pending}>{pending ? "Saving..." : "Save profile"}</SubmitButton>
          <Notice error={result?.error} message={result?.message} />
        </div>
      </form>
    </Section>
  );
}

function EmailForm({ email }: { email: string }) {
  const [value, setValue] = useState("");
  const { pending, result, run } = useAction();
  return (
    <Section title="Email address" description={`You sign in with ${email}. A new address only takes effect once you confirm it.`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => changeEmail({ email: value }), () => setValue(""));
        }}
        className="space-y-4"
      >
        <Field label="New email address" type="email" value={value} onChange={(e) => setValue(e.target.value)} required autoComplete="email" />
        <div className="flex flex-wrap items-center gap-4">
          <SubmitButton pending={pending}>{pending ? "Sending..." : "Send confirmation"}</SubmitButton>
          <Notice error={result?.error} message={result?.message} />
        </div>
      </form>
    </Section>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const { pending, result, run } = useAction();
  return (
    <Section title="Password" description="Enter your current password to choose a new one.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () => changePassword({ current, next }),
            () => {
              setCurrent("");
              setNext("");
            },
          );
        }}
        className="space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Current password" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
          <Field label="New password" type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} maxLength={72} autoComplete="new-password" hint="At least 8 characters." />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <SubmitButton pending={pending}>{pending ? "Changing..." : "Change password"}</SubmitButton>
          <Notice error={result?.error} message={result?.message} />
        </div>
      </form>
    </Section>
  );
}

function SessionsAndData() {
  const { pending, result, run } = useAction();
  return (
    <Section title="Sessions and data" description="Sign out everywhere if a device is lost, or take a copy of what Septune holds.">
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          type="button"
          tone="outline"
          pending={pending}
          onClick={() => run(() => signOutEverywhere())}
        >
          <LogOut className="size-4" />
          Sign out of all devices
        </SubmitButton>
        <a
          href="/api/account/export"
          download
          className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-4 text-sm font-medium text-fg transition-colors hover:border-molten/60 hover:bg-surface/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <Download className="size-4" />
          Export my data (JSON)
        </a>
      </div>
      <p className="mt-3 text-xs text-fg-subtle">
        The export holds your sites, audits, issues, pull requests, monitors and support requests. Access tokens and share links are left out.
      </p>
      <div className="mt-2">
        <Notice error={result?.error} message={result?.message} />
      </div>
    </Section>
  );
}

function DeleteAccount({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const { pending, result, run } = useAction();
  return (
    <Card className="border-danger/30">
      <CardHeader>
        <CardTitle>Delete account</CardTitle>
        <CardDescription>
          Removes your sites, audits, monitors and support history for good, and cancels any active subscription first. This cannot be undone.
        </CardDescription>
      </CardHeader>
      <div className="px-5 pb-5">
        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-danger/40 px-4 text-sm font-medium text-danger transition-colors hover:bg-danger/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Trash2 className="size-4" />
            Delete my account
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(() => deleteMyAccount({ typedEmail: typed, password }));
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`Type ${email} to confirm`} value={typed} onChange={(e) => setTyped(e.target.value)} required autoComplete="off" />
              <Field label="Current password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <SubmitButton tone="danger" pending={pending}>
                {pending ? "Deleting..." : "Delete everything"}
              </SubmitButton>
              <SubmitButton type="button" tone="outline" disabled={pending} onClick={() => setOpen(false)}>
                Keep my account
              </SubmitButton>
            </div>
            <Notice error={result?.error} message={result?.message} />
          </form>
        )}
      </div>
    </Card>
  );
}

export function AccountSettings({ name, email, workspaceName }: { name: string; email: string; workspaceName: string }) {
  return (
    <div className="space-y-6">
      <ProfileForm name={name} workspaceName={workspaceName} />
      <EmailForm email={email} />
      <PasswordForm />
      <SessionsAndData />
      <DeleteAccount email={email} />
    </div>
  );
}
