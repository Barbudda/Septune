import { randomBytes } from "node:crypto";

/** 32 octets aléatoires en base64url : 43 caractères, 256 bits d'entropie. */
export function newShareToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Format strict, vérifié avant toute requête : un jeton mal formé ne touche
 * jamais la base et ne peut pas servir de vecteur d'injection ou de parcours.
 */
export function isShareToken(s: unknown): s is string {
  return typeof s === "string" && /^[A-Za-z0-9_-]{43}$/.test(s);
}
