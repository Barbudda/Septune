import type { AgentMode } from "@/types";

/**
 * The modification-autonomy spectrum, ordered from least to most invasive.
 * The UI renders this ladder so a user can choose exactly how far Septune
 * is allowed to go on their site. Nothing here runs on its own: at every level
 * a pull request starts from a click, and the level decides whether it opens as
 * a draft or ready for review.
 */
export interface AutonomyLevel {
  id: AgentMode;
  step: number; // 1..5
  label: string;
  short: string;
  description: string;
  /** Does this level write to GitHub at all? */
  writes: boolean;
  /** Risk posture, drives the color accent. */
  risk: "none" | "low" | "medium" | "high";
}

export const AUTONOMY_LEVELS: AutonomyLevel[] = [
  {
    id: "advisor",
    step: 1,
    label: "Advisor",
    short: "Advice only",
    description:
      "Detects issues and explains the fix in plain language. Recommendations only: no code, no diffs.",
    writes: false,
    risk: "none",
  },
  {
    id: "suggest",
    step: 2,
    label: "Suggest",
    short: "Suggested patches",
    description:
      "Generates a ready-to-copy diff for every issue, pointed at the files most likely behind it.",
    writes: false,
    risk: "none",
  },
  {
    id: "draft_pr",
    step: 3,
    label: "Draft PRs",
    short: "Draft pull requests",
    description:
      "Prepares a draft pull request for each fix. On a repository connected through the GitHub App it is opened on GitHub, on a new branch; otherwise it stays a preview in Septune.",
    writes: true,
    risk: "low",
  },
  {
    id: "auto_low_risk",
    step: 4,
    label: "Ready when low-risk",
    short: "Ready PRs for safe fixes",
    description:
      "The pull request you open is ready for review when the fix is low-risk, and a draft otherwise. Same rule for GitHub and previews.",
    writes: true,
    risk: "medium",
  },
  {
    id: "autopilot",
    step: 5,
    label: "Always ready",
    short: "Ready PRs for every fix",
    description:
      "Every pull request you open is ready for review, whatever the risk. Septune still never merges and never writes to your default branch.",
    writes: true,
    risk: "high",
  },
];

export function getAutonomyLevel(id: AgentMode): AutonomyLevel {
  return AUTONOMY_LEVELS.find((l) => l.id === id) ?? AUTONOMY_LEVELS[0]!;
}

export const RISK_ACCENT: Record<AutonomyLevel["risk"], string> = {
  none: "var(--color-signal)",
  low: "var(--color-cyan)",
  medium: "var(--color-amber)",
  high: "var(--color-danger)",
};
