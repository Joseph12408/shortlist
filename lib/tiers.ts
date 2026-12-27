/**
 * Single source of truth for what the free tier gets.
 *
 * Imported by both client components and server route guards. If a limit
 * changes it must change here, not in a component.
 */

/**
 * Lifetime-Pro developer account. Lives here rather than in
 * lib/subscription-server.ts so client components can import it without
 * pulling in the Clerk server SDK.
 */
export const LIFETIME_PRO_EMAIL = "josephnjuma793@gmail.com";

/** Free templates: the three ATS-safe layouts promised in the PRD. */
export const FREE_TEMPLATES = ["standard", "classic", "minimal"] as const;

/** Everything else is Pro. */
export const PRO_TEMPLATES = [
    "modern",
    "efficient",
    "sidebar",
    "sidebar_right",
    "banner",
] as const;

export type TemplateId = (typeof FREE_TEMPLATES)[number] | (typeof PRO_TEMPLATES)[number];

export function isTemplateFree(id: string): boolean {
    return (FREE_TEMPLATES as readonly string[]).includes(id);
}

/**
 * Job-description scans a free user gets per calendar month.
 * PRD section 7: "limited job scan" for free, unlimited for paid.
 */
export const FREE_MONTHLY_JOB_SCANS = 5;

/**
 * Watermarked PDF exports a free user gets per calendar month.
 * PRD section 7: free gets a watermarked preview; clean exports are paid.
 */
export const FREE_MONTHLY_EXPORTS = 3;

/** Current usage period key, e.g. "2026-07". Used to scope monthly counters. */
export function currentPeriod(date: Date = new Date()): string {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
}

/** How many feedback items a free user sees in the analysis view. */
export const FREE_VISIBLE_ISSUES = 3;

/**
 * Resume uploads a free user gets per calendar month. Each upload is a Gemini
 * call (/api/parse), used by the Analysis page and by importing a resume into
 * the builder. Pro is unlimited.
 */
export const FREE_MONTHLY_UPLOADS = 5;

// ─── Plans ─────────────────────────────────────────────────────────────────

/** Where a user's plan comes from. */
export type PlanSource = "lifetime" | "paid" | "free";

export interface Plan {
    isPro: boolean;
    source: PlanSource;
}

/**
 * The one rule for who is Pro. Used by the server route guards and the UI.
 *
 *  - lifetime: the founder account (LIFETIME_PRO_EMAIL), always Pro.
 *  - paid:     Clerk publicMetadata.isPro, set by the Whop webhook and the
 *              /api/subscription/check self-heal.
 *  - free:     everyone else.
 */
export function resolvePlan(input: {
    email?: string | null;
    publicMetadata?: Record<string, unknown> | null;
}): Plan {
    const email = (input.email ?? "").trim().toLowerCase();
    if (email && email === LIFETIME_PRO_EMAIL) {
        return { isPro: true, source: "lifetime" };
    }
    const flag = input.publicMetadata?.isPro;
    if (flag === true || flag === "true") {
        return { isPro: true, source: "paid" };
    }
    return { isPro: false, source: "free" };
}

/**
 * Should the founder account's Clerk record be marked Pro? True only for the
 * lifetime account when Clerk does not already say `isPro: true`, so the Pro
 * status shows in Clerk like any paying user's, not only in code.
 */
export function needsLifetimeStamp(
    source: PlanSource,
    publicMetadata?: Record<string, unknown> | null
): boolean {
    return source === "lifetime" && publicMetadata?.isPro !== true;
}

// ─── Features ──────────────────────────────────────────────────────────────

/**
 * Features gated behind Pro. Keys are shared by the UI and the server route
 * guards so both agree on what "Pro" unlocks.
 */
export type Feature =
    | "manual_build"
    | "resume_upload"
    | "ats_score"
    | "ats_detailed_feedback"
    | "job_scan"
    | "standard_templates"
    | "premium_templates"
    | "ai_generation"
    | "ai_cover_letter"
    | "pdf_export"
    | "docx_export"
    | "watermark_free_export"
    | "unlimited_saves";

/** Features a free user can use (some capped server-side per month). */
export const FREE_FEATURES: readonly Feature[] = [
    "manual_build",
    "resume_upload", // capped, see FREE_MONTHLY_UPLOADS
    "ats_score",
    "job_scan", // capped, see FREE_MONTHLY_JOB_SCANS
    "standard_templates",
    "pdf_export", // watermarked + capped, see FREE_MONTHLY_EXPORTS
];

export function canUseFeature(feature: Feature, isPro: boolean): boolean {
    return isPro || FREE_FEATURES.includes(feature);
}

// ─── Upload quota ──────────────────────────────────────────────────────────

/** What is stored per user (Clerk privateMetadata.uploads). */
export interface StoredUploads {
    period: string;
    count: number;
}

export interface UploadQuota {
    allowed: boolean;
    used: number;
    /** null means unlimited (Pro). */
    limit: number | null;
    period: string;
}

/**
 * Can this user upload another resume this month?
 *
 * `stored` comes from user metadata, so it is treated as untrusted: anything
 * that is not a well-formed count for the current month counts as 0 used.
 */
export function uploadQuotaDecision(input: {
    isPro: boolean;
    stored: unknown;
    now?: Date;
}): UploadQuota {
    const period = currentPeriod(input.now);
    const s = input.stored as Partial<StoredUploads> | null | undefined;
    const valid =
        !!s &&
        typeof s === "object" &&
        s.period === period &&
        typeof s.count === "number" &&
        Number.isFinite(s.count) &&
        s.count > 0;
    const used = valid ? Math.floor(s!.count as number) : 0;

    if (input.isPro) return { allowed: true, used, limit: null, period };
    return { allowed: used < FREE_MONTHLY_UPLOADS, used, limit: FREE_MONTHLY_UPLOADS, period };
}

/** Pro prices in US dollars. Whop charges the real amount, so keep these in step with its plans. */
export const PRO_PRICE_MONTHLY = 15;
export const PRO_PRICE_YEARLY = 120;

/** What paying yearly saves against twelve monthly payments, as a whole percent. */
export const YEARLY_SAVING_PERCENT = Math.round((1 - PRO_PRICE_YEARLY / (PRO_PRICE_MONTHLY * 12)) * 100);

/**
 * Whop checkout plan IDs.
 *
 * Read from env so switching between Whop test and live plans, or changing
 * price, is a dashboard change rather than a code deploy. The literals are the
 * currently-live plans and act as a fallback so nothing breaks if the env vars
 * are not set yet.
 */
export const WHOP_PLAN_MONTHLY =
    process.env.NEXT_PUBLIC_WHOP_PLAN_MONTHLY || "plan_y608PYXGfix1q";

export const WHOP_PLAN_YEARLY =
    process.env.NEXT_PUBLIC_WHOP_PLAN_YEARLY || "plan_JEAL8xtw6h1Uo";
