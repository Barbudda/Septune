"use client";

import { useActionState } from "react";
import { openConsole, type AdminLoginState } from "@/lib/admin/auth-actions";
import { Field, SubmitButton } from "@/components/app/form-bits";

const IDLE: AdminLoginState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(openConsole, IDLE);
  return (
    <form action={action} className="space-y-4">
      <Field label="Mot de passe de la console" name="password" type="password" autoComplete="current-password" required />
      <Field
        label="Code à six chiffres"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9 ]{6,7}"
        maxLength={7}
        required
        hint="Celui de ton application d'authentification."
        className="[&_input]:tracking-[0.3em] [&_input]:tabular-nums"
      />
      <p role="alert" aria-live="assertive" className="min-h-5 text-sm text-danger">
        {state.error}
      </p>
      <SubmitButton pending={pending} className="w-full">
        {pending ? "Vérification..." : "Ouvrir la console"}
      </SubmitButton>
    </form>
  );
}
