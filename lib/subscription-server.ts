import { auth, currentUser, createClerkClient } from "@clerk/nextjs/server";
import { LIFETIME_PRO_EMAIL, resolvePlan, needsLifetimeStamp, type PlanSource } from "./tiers";
import { lookupWhopMembership } from "./whop-membership";

/**
 * Server-side source of truth for subscription entitlement.
 *
 * The client hook (`useFeatureAccess`) decides what the UI *shows*. It cannot
 * decide what the API *serves*. Anyone can call a route directly. Every paid
 * route must gate on `getEntitlement()` before doing paid work.
 */

const clerk = createClerkClient({
    secretKey: process.env.CLERK_SECRET_KEY,
});

export { LIFETIME_PRO_EMAIL };

export interface Entitlement {
    userId: string | null;
    email: string | null;
    isPro: boolean;
    /** Where Pro comes from: lifetime (founder), paid (Clerk flag), or free. */
    plan: PlanSource;
}

/**
 * Fast entitlement read: Clerk session + publicMetadata only, no outbound calls.
 *
 * `publicMetadata.isPro` is kept current by the Whop webhook (on activation and
 * cancellation) and self-healed by `/api/subscription/check`, so this is
 * authoritative for request-path gating without adding vendor latency.
 */
export async function getEntitlement(): Promise<Entitlement> {
    const { userId } = await auth();
    if (!userId) {
        return { userId: null, email: null, isPro: false, plan: "free" };
    }

    const user = await currentUser();
    const email = user?.primaryEmailAddress?.emailAddress ?? null;
    const { isPro, source } = resolvePlan({ email, publicMetadata: user?.publicMetadata });

    return { userId, email, isPro, plan: source };
}

/**
 * Authoritative entitlement check that queries Whop directly and repairs
 * stale Clerk metadata.
 *
 * Slower (up to two outbound API calls), use only where freshness matters more than
 * latency, i.e. the explicit `/api/subscription/check` endpoint and
 * post-checkout confirmation. Request-path gating should use `getEntitlement()`.
 */
export async function getEntitlementWithSync(): Promise<Entitlement> {
    const fast = await getEntitlement();

    // The founder account is Pro in code; also mark it Pro in Clerk so its
    // status is visible there like any paying user's. If a Whop cancellation
    // webhook ever flips it to false, the next visit puts it back.
    if (fast.userId && fast.plan === "lifetime") {
        try {
            const user = await currentUser();
            if (needsLifetimeStamp(fast.plan, user?.publicMetadata)) {
                await clerk.users.updateUserMetadata(fast.userId, {
                    publicMetadata: {
                        ...user?.publicMetadata,
                        isPro: true,
                        proSource: "lifetime",
                    },
                });
                console.log(`[ENTITLEMENT] Marked lifetime account Pro in Clerk: ${fast.userId}`);
            }
        } catch (e) {
            console.error("[ENTITLEMENT] Failed to mark lifetime account Pro in Clerk:", e);
        }
    }

    if (!fast.userId || !fast.email || fast.isPro) {
        return fast;
    }

    const { userId, email } = fast;
    let isPro = false;
    let whopMembershipId: string | null = null;

    if (process.env.WHOP_API_KEY) {
        // Only counts a membership that demonstrably belongs to this email.
        // See lib/whop-membership.ts for why this guard exists.
        const result = await lookupWhopMembership(email, process.env.WHOP_API_KEY);
        if (result.status === "active") {
            isPro = true;
            whopMembershipId = result.membershipId;
        } else if (result.status === "error") {
            console.error("[ENTITLEMENT] Whop check failed:", result.reason);
        }
    }

    // Repair Clerk metadata so the fast path is correct next time.
    if (isPro) {
        try {
            const user = await currentUser();
            await clerk.users.updateUserMetadata(userId, {
                publicMetadata: {
                    ...user?.publicMetadata,
                    isPro: true,
                    whopMembershipId,
                    selfHealedAt: new Date().toISOString(),
                },
            });
            console.log(`[ENTITLEMENT] Self-healed Pro metadata for ${userId} (${email})`);
        } catch (e) {
            console.error("[ENTITLEMENT] Failed to self-heal Clerk metadata:", e);
        }
    }

    return { userId, email, isPro, plan: isPro ? "paid" : "free" };
}

/** Standard 402 body for a free user hitting a Pro-only route. */
export const PRO_REQUIRED_RESPONSE = {
    error: "pro_required",
    message: "This feature requires a Shortlist Pro subscription.",
} as const;
