"use client";

import { motion, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { FILL_SECONDS, SETTLE } from "./motion";
import { useGlide } from "./scroll-stage";

export interface SampleScore {
    overall: number;
    categories: { name: string; score: number; maxScore: number }[];
}

/**
 * The home page's one accent, for scores, bars, dots and highlights. The app's
 * analysis page keeps its red, amber and green, where they tell people what to fix.
 */
export const ACCENT = {
    solid: "var(--primary)",
    /** Unfilled part of a ring or bar. */
    track: "color-mix(in oklab, var(--primary) 16%, transparent)",
    /** Behind highlighted words. */
    wash: "color-mix(in oklab, var(--primary) 15%, white)",
};

/** Follows a motion value as a whole number. Re-renders only when it changes. */
export function useWhole(value: MotionValue<number>) {
    const [whole, setWhole] = useState(() => Math.round(value.get()));
    useMotionValueEvent(value, "change", (v) => setWhole(Math.round(v)));
    return whole;
}

/** The analysis page's gauge, in the home page's accent. */
export function ScoreGauge({ value, className }: { value: MotionValue<number>; className?: string }) {
    const score = useWhole(value);
    const length = useTransform(value, (v) => Math.max(0.001, v / 100));
    const ring = "M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831";

    return (
        <div className={cn("relative flex size-24 shrink-0 items-center justify-center", className)}>
            <svg className="size-full" viewBox="0 0 36 36" aria-hidden>
                <path d={ring} fill="none" stroke={ACCENT.track} strokeWidth="3" />
                <motion.path d={ring} fill="none" stroke={ACCENT.solid} strokeLinecap="round" strokeWidth="3" style={{ pathLength: length }} />
            </svg>
            <div className="absolute flex flex-col items-center">
                <span className="font-heading text-[1.0625rem] font-bold leading-none lg:text-2xl tabular-nums">{score}</span>
                <span className="text-[0.5625rem] text-slate-600 lg:mt-0.5 lg:text-[0.6875rem]">/100</span>
            </div>
        </div>
    );
}

export function CategoryBar({ category, index, on }: { category: SampleScore["categories"][number]; index: number; on: boolean }) {
    const { name, score, maxScore } = category;
    const filled = useGlide(on ? 1 : 0, { duration: FILL_SECONDS, ease: SETTLE, delay: on ? 0.5 + index * 0.09 : 0 });
    const width = useTransform(filled, (v) => v * (score / maxScore));
    const points = useWhole(useTransform(filled, (v) => v * score));

    return (
        <div>
            <div className="mb-0.5 flex justify-between gap-2 text-[0.6875rem] leading-tight lg:mb-1 lg:text-xs">
                <span className="font-medium">{name}</span>
                <span className="tabular-nums text-slate-600">
                    {points}/{maxScore}
                </span>
            </div>
            <div className="h-1 lg:h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: ACCENT.track }}>
                <motion.div
                    className="h-full w-full origin-left rounded-full"
                    style={{ scaleX: width, backgroundColor: ACCENT.solid }}
                />
            </div>
        </div>
    );
}
