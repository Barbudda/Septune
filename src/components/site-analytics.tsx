"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/**
 * Mesure d'audience Vercel Web Analytics : sans cookie ni identifiant stocké,
 * hébergée par Vercel qui sert déjà le site (aucun sous-traitant de plus).
 * Choix consigné dans docs/adr/0010.
 *
 * On n'envoie que le chemin et les paramètres utm_* : /audit?url=… porte le
 * site saisi par le visiteur, et un lien d'invitation ou de connexion peut
 * porter un jeton. Le fragment (#…) part aussi.
 */
function redact(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  for (const key of [...url.searchParams.keys()]) {
    if (!key.startsWith("utm_")) url.searchParams.delete(key);
  }
  url.hash = "";
  // Un lien de rapport partagé est un secret : seul le motif de la route part.
  if (url.pathname.startsWith("/r/")) url.pathname = "/r/[token]";
  return { ...event, url: url.toString() };
}

export function SiteAnalytics() {
  return <Analytics beforeSend={redact} />;
}
