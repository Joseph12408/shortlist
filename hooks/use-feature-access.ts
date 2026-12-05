import { useUser } from "@clerk/nextjs";

import { useSubscriptionStore } from "@/lib/store/useSubscriptionStore";
import {
    FREE_TEMPLATES,
    PRO_TEMPLATES,
    isTemplateFree,
    resolvePlan,
    canUseFeature,
    type Feature,
} from "@/lib/tiers";

export { FREE_TEMPLATES, PRO_TEMPLATES, isTemplateFree };
export type { Feature };

/**
 * What the current user can do, for the UI. The server enforces the same rules
 * (lib/tiers.ts) on every paid route; this only decides what is shown.
 */
export function useFeatureAccess() {
    const { user, isLoaded } = useUser();
    const { isPro: storeIsPro, plan: storePlan } = useSubscriptionStore();

    // Clerk metadata and the founder email, kept current by the Whop webhook
    // and /api/subscription/check.
    const local = resolvePlan({
        email: user?.primaryEmailAddress?.emailAddress,
        publicMetadata: user?.publicMetadata,
    });

    const isPro = local.isPro || storeIsPro;
    const plan = local.isPro ? local.source : storeIsPro ? storePlan : "free";

    const checkFeatureAccess = (feature: Feature) => canUseFeature(feature, isPro);

    return {
        checkFeatureAccess,
        isPro,
        plan,
        isLoaded,
    };
}
