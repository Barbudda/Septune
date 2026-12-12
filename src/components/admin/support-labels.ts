import type { TicketCategory, TicketStatus } from "@/lib/support/tickets";

export const CATEGORY_FR: Record<TicketCategory, string> = {
  billing: "Facturation",
  audits: "Audits et correctifs",
  monitoring: "Surveillance",
  account: "Compte",
  bug: "Quelque chose casse",
  other: "Autre",
};

export const STATUS_FR: Record<TicketStatus, string> = { open: "Ouverte", answered: "Répondue", closed: "Fermée" };
export const STATUS_TONE = { open: "warn", answered: "neutral", closed: "neutral" } as const;
