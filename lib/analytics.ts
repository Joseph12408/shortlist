import posthog from "posthog-js";

/**
 * Named product events sent to PostHog.
 *
 * PostHog's autocapture records pageviews and clicks, but it can't tell
 * whether an analysis actually succeeded or a PDF was actually downloaded.
 * These few events mark the steps that matter, so a funnel can show where
 * signed-up users stop.
 *
 * Never put personal details in the properties (no email, name or resume
 * text). People are identified by their Clerk user ID only, in
 * components/providers/analytics-identify.tsx. tests/analytics.test.ts checks
 * both rules.
 */
export const ANALYTICS_EVENTS = [
    "resume_analyzed",
    "upload_limit_hit",
    "upgrade_clicked",
    "checkout_completed",
    "cover_letter_generated",
    "pdf_exported",
] as const;

export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];
export type AnalyticsProps = Record<string, string | number | boolean>;

type Capture = { capture: (event: string, props?: AnalyticsProps) => unknown };

/**
 * Sends one event. Returns true if it was handed to PostHog.
 *
 * Analytics must never break the page: outside the browser this does nothing,
 * and if PostHog is blocked (ad blockers often do) the error is swallowed.
 */
export function track(event: AnalyticsEvent, props?: AnalyticsProps, client?: Capture): boolean {
    const target: Capture | undefined = client ?? (typeof window === "undefined" ? undefined : posthog);
    if (!target) return false;
    try {
        target.capture(event, props);
        return true;
    } catch {
        return false;
    }
}
