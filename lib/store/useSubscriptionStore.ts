import { create } from 'zustand';
import { resolvePlan, type PlanSource } from '@/lib/tiers';

/** The parts of a Clerk user this store reads. */
type PlanUser = {
    primaryEmailAddress?: { emailAddress?: string | null } | null;
    publicMetadata?: Record<string, unknown> | null;
} | null | undefined;

interface SubscriptionState {
    isPro: boolean;
    /** lifetime (founder), paid, or free. */
    plan: PlanSource;
    isLoading: boolean;
    initialize: (user: PlanUser) => Promise<void>;
}

export const useSubscriptionStore = create<SubscriptionState>((set) => ({
    isPro: false,
    plan: 'free',
    isLoading: false,

    initialize: async (user: PlanUser) => {
        set({ isLoading: true });
        try {
            // Show the plan Clerk already knows about straight away...
            const local = resolvePlan({
                email: user?.primaryEmailAddress?.emailAddress,
                publicMetadata: user?.publicMetadata,
            });
            set({ isPro: local.isPro, plan: local.source });

            // ...then ask the server, which can also find a paid Whop
            // membership the webhook missed.
            const res = await fetch('/api/subscription/check');
            if (res.ok) {
                const data = await res.json();
                const serverPro = data.isPro === true;
                set({
                    isPro: local.isPro || serverPro,
                    plan: local.isPro ? local.source : serverPro ? (data.plan ?? 'paid') : 'free',
                });
            }
            set({ isLoading: false });
        } catch (error) {
            console.error('Failed to initialize subscription:', error);
            set({ isLoading: false });
        }
    },
}));
