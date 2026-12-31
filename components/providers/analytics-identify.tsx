'use client';

import { useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import posthog from "posthog-js";

/**
 * Ties PostHog activity to the signed-in account, so funnels follow one person
 * from upload to checkout instead of counting anonymous page views.
 *
 * Only the Clerk user ID is sent: no email, name or other profile details.
 * On sign-out the PostHog identity is reset, so the next person on a shared
 * computer isn't counted as the previous one.
 */
export function AnalyticsIdentify() {
    const { isLoaded, user } = useUser();
    const identified = useRef<string | null>(null);

    useEffect(() => {
        if (!isLoaded) return;
        try {
            if (user && identified.current !== user.id) {
                posthog.identify(user.id);
                identified.current = user.id;
            } else if (!user && identified.current) {
                posthog.reset();
                identified.current = null;
            }
        } catch {
            // Analytics must never break the page (e.g. PostHog blocked).
        }
    }, [isLoaded, user]);

    return null;
}
