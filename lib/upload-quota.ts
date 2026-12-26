import { createClerkClient } from "@clerk/nextjs/server";
import { uploadQuotaDecision, type UploadQuota } from "./tiers";

/**
 * Free-tier monthly resume-upload cap (FREE_MONTHLY_UPLOADS).
 *
 * The counter lives in Clerk `privateMetadata.uploads = { period, count }`:
 * server-only, so a user cannot read or reset it from the browser, and it ships
 * with the Next.js deploy (Vercel's build does not deploy Convex). The decision
 * itself is the pure `uploadQuotaDecision` in lib/tiers.ts, which is tested.
 *
 * Two uploads racing in the same instant can both pass at count 4. That is an
 * acceptable edge for a soft free-tier cap; Arcjet's hourly bucket still bounds
 * abuse.
 */

const clerk = createClerkClient({
    secretKey: process.env.CLERK_SECRET_KEY,
});

/** Current quota for this user. Pro is always allowed and never read. */
export async function getUploadQuota(userId: string, isPro: boolean): Promise<UploadQuota> {
    if (isPro) return uploadQuotaDecision({ isPro: true, stored: null });
    const user = await clerk.users.getUser(userId);
    return uploadQuotaDecision({ isPro: false, stored: user.privateMetadata?.uploads });
}

/**
 * Count one successful upload for a free user. Call only after the parse
 * succeeded, so a failed Gemini call never costs the user an upload.
 */
export async function recordUpload(userId: string, isPro: boolean): Promise<void> {
    if (isPro) return;
    const current = await getUploadQuota(userId, false);
    await clerk.users.updateUserMetadata(userId, {
        privateMetadata: {
            uploads: { period: current.period, count: current.used + 1 },
        },
    });
}

/** Standard 402 body when a free user has used this month's uploads. */
export function uploadLimitResponse(quota: UploadQuota) {
    return {
        error: "upload_limit_reached",
        message: `You've used your ${quota.limit} free resume analyses this month. Upgrade to Pro for unlimited analyses.`,
        used: quota.used,
        limit: quota.limit,
    } as const;
}
