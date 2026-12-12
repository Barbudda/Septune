// Formats de la console : toujours fr-FR, toujours Europe/Paris, quel que soit le fuseau du serveur.
const TZ = "Europe/Paris";
const dt = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const d = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" });
const dShort = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, day: "numeric", month: "short" });
const num = new Intl.NumberFormat("fr-FR");
const eur = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const rtf = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });

const valid = (iso: string | null | undefined): Date | null => {
  if (!iso) return null;
  const x = new Date(iso);
  return Number.isNaN(x.getTime()) ? null : x;
};

export const fmtDateTime = (iso: string | null | undefined) => { const x = valid(iso); return x ? dt.format(x) : "Jamais"; };
export const fmtDate = (iso: string | null | undefined) => { const x = valid(iso); return x ? d.format(x) : "Jamais"; };
/** Jour sans année, pour les axes de graphique ("2026-12-01" lu comme une date calendaire). */
export const fmtDay = (day: string) => { const x = valid(`${day.slice(0, 10)}T12:00:00Z`); return x ? dShort.format(x) : day; };
export const fmtNumber = (n: number) => num.format(n);
export const fmtEuro = (n: number) => eur.format(n);

export function fmtAgo(iso: string | null | undefined): string {
  const x = valid(iso);
  if (!x) return "Jamais";
  const min = Math.round((x.getTime() - Date.now()) / 60_000);
  const abs = Math.abs(min);
  if (abs < 60) return rtf.format(min, "minute");
  if (abs < 60 * 48) return rtf.format(Math.round(min / 60), "hour");
  return rtf.format(Math.round(min / 1440), "day");
}

export const PLAN_LABEL: Record<string, string> = { free: "Gratuit", pro: "Pro", studio: "Studio" };
export const planLabel = (p: string | null | undefined) => (p ? (PLAN_LABEL[p] ?? p) : "Aucune");

/** Lit un paramètre d'URL qui peut être répété. */
export const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);
export const pageParam = (v: string | string[] | undefined): number => {
  const n = Number.parseInt(first(v) ?? "1", 10);
  return Number.isFinite(n) && n >= 1 && n <= 10_000 ? n : 1;
};
