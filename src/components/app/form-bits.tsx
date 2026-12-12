import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shared pieces of the account and support forms: real labels, visible focus. */

const INPUT =
  "w-full rounded-lg border border-border bg-surface/60 px-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus-visible:border-molten focus-visible:ring-2 focus-visible:ring-molten/30 disabled:opacity-60";

export function Field({
  label,
  hint,
  className,
  ...rest
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-medium text-fg-muted">{label}</span>
      <input {...rest} className={cn(INPUT, "h-10")} />
      {hint && <span className="mt-1 block text-xs text-fg-subtle">{hint}</span>}
    </label>
  );
}

export function TextArea({
  label,
  className,
  ...rest
}: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-medium text-fg-muted">{label}</span>
      <textarea {...rest} className={cn(INPUT, "py-2 leading-relaxed")} />
    </label>
  );
}

export function SelectField({
  label,
  className,
  children,
  ...rest
}: { label: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-medium text-fg-muted">{label}</span>
      <select {...rest} className={cn(INPUT, "h-10")}>
        {children}
      </select>
    </label>
  );
}

/** Result line: always mounted so screen readers announce it. */
export function Notice({ error, message }: { error?: string | null; message?: string | null }) {
  return (
    <p role="status" aria-live="polite" className="min-h-5 text-sm">
      {error && <span className="text-danger">{error}</span>}
      {!error && message && (
        <span className="inline-flex items-center gap-1.5 text-signal">
          <Check className="size-4" />
          {message}
        </span>
      )}
    </p>
  );
}

export function SubmitButton({
  pending,
  children,
  tone = "primary",
  ...rest
}: { pending?: boolean; tone?: "primary" | "outline" | "danger" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      {...rest}
      disabled={pending || rest.disabled}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60",
        tone === "primary" && "bg-molten text-ink hover:bg-molten-bright",
        tone === "outline" && "border border-border text-fg hover:border-molten/60 hover:bg-surface/60",
        tone === "danger" && "bg-danger text-white hover:opacity-90",
      )}
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}
