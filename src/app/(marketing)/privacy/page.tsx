import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseBlock } from "@/components/marketing/prose-page";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { PLAN_LIMITS } from "@/lib/pricing";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy policy: your email address and what we keep",
  description:
    "What Septune stores, why, who processes it and how to get it deleted. Written in plain language.",
  alternates: { canonical: "/privacy" },
};

const CONTACT = "hugopoene74@gmail.com";

export default function PrivacyPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Privacy", path: "/privacy" },
        ])}
      />
      <ProsePage
        title="Privacy policy"
        intro="Septune is an early-stage product run by a solo founder. This page says exactly what is stored, why, and who processes it, in plain language. Last updated: December 2026."
      >
        <ProseBlock heading="What we store">
          <p>
            When you create an account: your email address and a password hash,
            both handled by Supabase Auth (we never see your plain password).
            When you connect a repository: its name, the production URL you
            provide, and the audits, issues and pull-request metadata Septune
            generates for it.
          </p>
          <p>
            When you write to support from the app: your messages and our
            replies, kept with your account and deleted with it.
          </p>
          <p>
            When you turn on monitoring: the alert email address and webhook URL
            you enter, and a record of each check: the score, what changed, and a
            snapshot of the public pages it read (status codes, titles,
            canonicals, the issues found). History is kept for{" "}
            {PLAN_LIMITS.free.historyMonths} months on Free,{" "}
            {PLAN_LIMITS.pro.historyMonths} on Pro and{" "}
            {PLAN_LIMITS.studio.historyMonths} on Studio; older checks are deleted
            automatically. Removing a site deletes its monitor and every check.
          </p>
          <p>
            When you reserve a plan: your email address and the plan, used
            only to tell you when it opens, then deleted on request.
          </p>
          <p>
            When you subscribe to a paid plan: your Stripe customer id, the
            subscription&apos;s status, renewal and cancellation dates. Invoices
            are kept by Stripe, as accounting law requires.
          </p>
        </ProseBlock>
        <ProseBlock heading="What we don't do">
          <p>
            No advertising trackers, no analytics resale, no selling of your
            data. It goes only to the services listed below, and only for what
            they do to run Septune. Septune reads your site&apos;s rendered
            HTML and your repository structure; it never reads your environment
            secrets.
          </p>
        </ProseBlock>
        <ProseBlock heading="Audience measurement">
          {/* Faits tirés de vercel.com/docs/analytics/privacy-policy, lus le 2026-12-10. */}
          <p>
            septune.dev counts visits with Vercel Web Analytics. It sets no
            cookie and stores nothing in your browser. A visitor is recognised
            by a hash of the incoming request that resets every 24 hours, so a
            visit can&apos;t be followed from one day to the next or to another
            website.
          </p>
          <p>
            What is recorded: the time, the page path, the referring site, an
            approximate location (country, region, city) derived from the
            request, and the browser, system and device type. Before anything leaves
            your browser, Septune strips the address down to its path and
            campaign tags (utm_*), so the URL you type into the free audit is
            never sent. The figures are only read as totals.
          </p>
        </ProseBlock>
        <ProseBlock heading="Local audits, hosted audits and AI explanations">
          {/* TODO(Hugo): confirmer la durée de conservation des audits publics (3 pages) : le code ne dit pas s'ils sont stockés. */}
          <p>
            <strong>CLI, local MCP server and GitHub Action.</strong> These run
            on your machine or in your CI. The pages they read go from your site
            to your machine; nothing is sent to Septune.
          </p>
          <p>
            <strong>Hosted audits on septune.dev.</strong> The free public audit,
            the audits in the app and the hosted MCP server fetch the pages you
            point them at from our servers, on Vercel. Audits run in the app
            are stored in Supabase with your account (the audit, its issues and
            what the audit measured and the issues found); monitoring
            checks are stored as described above.
          </p>
          <p>
            <strong>Optional AI explanations.</strong> Some features can call
            Anthropic&apos;s API to explain findings or answer support
            questions, but only on a deployment where an Anthropic API key is
            set. Septune&apos;s production runs without one, so today nothing
            from your pages or findings is sent to Anthropic by septune.dev. If
            that changes, this page will say so before it happens, and what
            would be sent is the crawled page content and the detected issues,
            never your credentials. If you use Septune through an AI assistant
            such as Claude Code or Cursor, that assistant has its own policy for
            what it sends to its provider.
          </p>
        </ProseBlock>
        <ProseBlock heading="Who processes it">
          <ul className="dot-list">
            <li>
              <strong>Supabase</strong> stores the data in a PostgreSQL project
              with row-level security, so each account can only ever read its own
              rows. It also handles sign-in.
            </li>
            <li>
              <strong>Vercel</strong> hosts the app, keeps the request logs any
              web host keeps, and counts visits as described above.
            </li>
            <li>
              <strong>Resend</strong> delivers the monitoring emails: the alert
              address, the site name and what changed.
            </li>
            <li>
              <strong>Stripe</strong> processes payments for Pro and Studio. It
              holds your card and billing details; Septune only keeps your
              Stripe customer id, the subscription&apos;s status and its renewal
              date, and never sees your card.
            </li>
            <li>
              <strong>Google</strong>: when Core Web Vitals are turned on, the
              monitored site&apos;s URL is sent to the Chrome UX Report API to
              read its public field data. Nothing else is sent.
            </li>
            <li>
              <strong>Google Search Console</strong>, only if you connect it:
              Septune reads your search data with read-only access and shows it
              to you. The access token stays on the server: it is never sent to a
              browser, is used for nothing else, and is revoked when you
              disconnect or delete your account.
            </li>
            <li>
              <strong>GitHub</strong>, only if you install the Septune GitHub
              App: your GitHub id and username, the account it is installed on,
              and the files a fix touches, read at the moment you open a pull
              request and not kept. You choose which repositories it can see,
              and removing the app on GitHub ends the access.
            </li>
          </ul>
          <p>
            Alerts you route to Slack, Discord or your own webhook are delivered
            to the URL you entered, and that service&apos;s own policy applies to
            them.
          </p>
        </ProseBlock>
        <ProseBlock heading="Deletion & contact">
          <p>
            The data controller is {LEGAL.name}, {LEGAL.status}, SIREN {LEGAL.siren}, {LEGAL.address} (see the{" "}
            <Link className="text-ultramarine underline decoration-ultramarine/40 underline-offset-[5px] transition-colors hover:decoration-ultramarine" href="/legal">
              legal notice
            </Link>
            ).
          </p>
          <p>
            Email <a className="text-ultramarine underline decoration-ultramarine/40 underline-offset-[5px] transition-colors hover:decoration-ultramarine" href={`mailto:${CONTACT}`}>{CONTACT}</a>{" "}
            from your account address and your account and all associated data
            will be deleted. GDPR requests (access, rectification, erasure) go
            to the same address.
          </p>
        </ProseBlock>
      </ProsePage>
    </>
  );
}
