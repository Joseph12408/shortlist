import { NextResponse } from "next/server";
import { getEntitlementWithSync } from "@/lib/subscription-server";
import { getUploadQuota } from "@/lib/upload-quota";

/**
 * Authoritative subscription check.
 *
 * Queries the payment providers and repairs stale Clerk metadata, so the
 * cheap `getEntitlement()` fast path used by the paid routes stays correct.
 * Also reports the plan source and this month's free upload usage so the UI
 * can show the user which plan they are on.
 */
export async function GET() {
    try {
        const { userId, isPro, plan } = await getEntitlementWithSync();

        let uploads: { used: number; limit: number | null } | null = null;
        if (userId) {
            try {
                const q = await getUploadQuota(userId, isPro);
                uploads = { used: q.used, limit: q.limit };
            } catch (e) {
                console.error("[SUBSCRIPTION CHECK] Could not read upload quota:", e);
            }
        }

        return NextResponse.json({ isPro, plan, uploads });
    } catch (err) {
        console.error("[SUBSCRIPTION CHECK] Error checking subscription:", err);
        return NextResponse.json({ isPro: false, plan: "free", uploads: null, error: "Internal error" });
    }
}
