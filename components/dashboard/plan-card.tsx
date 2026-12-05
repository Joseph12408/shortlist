"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { Crown } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { useFeatureAccess } from "@/hooks/use-feature-access";
import { useSubscriptionStore } from "@/lib/store/useSubscriptionStore";
import {
    planLabel,
    FREE_MONTHLY_UPLOADS,
    FREE_MONTHLY_JOB_SCANS,
    FREE_MONTHLY_EXPORTS,
} from "@/lib/tiers";

/** One "used / limit" row with a bar. `used` is undefined while loading. */
function UsageRow({ label, used, limit }: { label: string; used: number | undefined; limit: number }) {
    const pct = used === undefined ? 0 : Math.min(100, Math.round((used / limit) * 100));
    const full = used !== undefined && used >= limit;
    return (
        <div>
            <div className="flex justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-300">{label}</span>
                <span className={`font-semibold ${full ? "text-amber-600" : "text-slate-900 dark:text-white"}`}>
                    {used === undefined ? "–" : used} / {limit}
                </span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                    className={`h-full rounded-full ${full ? "bg-amber-500" : "bg-blue-600"}`}
                    style={{ width: `${pct}%` }}
                />
            </div>
        </div>
    );
}

/**
 * "Your plan" card on the dashboard. Pro users see their plan; free users also
 * see this month's usage against each free limit, and an upgrade button.
 */
export function PlanCard() {
    const { isPro, plan, isLoaded } = useFeatureAccess();
    const uploads = useSubscriptionStore((s) => s.uploads);
    // Free-tier counters. Skipped for Pro, who have no limits.
    const scans = useQuery(api.usage.jobScansThisPeriod, isPro ? "skip" : {});
    const exports = useQuery(api.usage.exportsThisPeriod, isPro ? "skip" : {});

    if (!isLoaded) return null;

    return (
        <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-6 rounded-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-xl ${isPro ? "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}>
                        <Crown className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-slate-400 dark:text-slate-500 text-xs font-semibold uppercase tracking-wider">Your plan</p>
                        <p className="text-xl font-bold font-heading text-slate-900 dark:text-white">{planLabel(plan)}</p>
                    </div>
                </div>
                {isPro ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {plan === "lifetime"
                            ? "Every feature, no limits, for life."
                            : "Every feature, no monthly limits."}
                    </p>
                ) : (
                    <Button asChild className="bg-amber-500 hover:bg-amber-600 text-white gap-2">
                        <Link href="/pricing">
                            <Crown className="w-4 h-4" />
                            Upgrade to Pro
                        </Link>
                    </Button>
                )}
            </div>

            {!isPro && (
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <UsageRow label="Resume uploads this month" used={uploads?.used} limit={FREE_MONTHLY_UPLOADS} />
                    <UsageRow label="Job scans this month" used={scans} limit={FREE_MONTHLY_JOB_SCANS} />
                    <UsageRow label="PDF exports this month" used={exports} limit={FREE_MONTHLY_EXPORTS} />
                </div>
            )}
        </section>
    );
}
