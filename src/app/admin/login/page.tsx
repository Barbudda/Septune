import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasConsoleSession, requireOperator } from "@/lib/admin/guard";
import { LoginForm } from "@/components/admin/login-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Console", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  const op = await requireOperator();
  if (await hasConsoleSession(op)) redirect("/admin");
  return (
    <main className="forge-ui flex min-h-screen items-center justify-center bg-bg px-5 py-10">
      <div className="w-full max-w-sm">
        <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">Septune</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-fg">Console d&apos;exploitation</h1>
        <p className="mt-2 text-sm text-fg-muted">
          Connecté en tant que <span className="text-fg">{op.email}</span>. Il faut encore le mot de passe de la console et un code.
        </p>
        <div className="mt-6 rounded-lg border border-border bg-surface/60 p-5">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
