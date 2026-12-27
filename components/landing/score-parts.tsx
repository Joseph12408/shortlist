"use client";

import { motion, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface SampleScore {
    overall: number;
    categories: { name: string; score: number; maxScore: number }[];
}

/** Same bands as the analysis page: green from 80%, amber from 50%, red below. */
export const scoreColor = (ratio: number) => (ratio >= 0.8 ? "#10b981" : ratio >= 0.5 ? "#f59e0b" : "#ef4444");

/** Follows a motion value as a whole number. Re-renders only when it changes. */
function useWhole(value: MotionValue<number>) {
    const [whole, setWhole] = useState(() => Math.round(value.get()));
    useMotionValueEvent(value, "change", (v) => setWhole(Math.round(v)));
    return whole;
}

/** Round badge from the original home page: yellow, turning green at 80, with a small pulse once it lands. */
export function ScoreBadge({ value, target }: { value: MotionValue<number>; target: number }) {
    const score = useWhole(value);
    const landed = score === target;
    return (
        <motion.div
            className={cn(
                "flex size-16 shrink-0 items-center justify-center rounded-full border-4 text-xl font-bold tabular-nums transition-colors duration-300",
                score >= 80 ? "border-green-500 bg-green-50 text-green-600" : "border-yellow-500 bg-yellow-50 text-yellow-600"
            )}
            animate={{ scale: landed ? [1, 1.1, 1] : 1 }}
            transition={{ duration: 0.4 }}
        >
            {score}
        </motion.div>
    );
}

/** The analysis page's gauge, filling as `value` runs from 0 to its score. */
export function ScoreGauge({ value, className }: { value: MotionValue<number>; className?: string }) {
    const score = useWhole(value);
    const length = useTransform(value, (v) => Math.max(0.001, v / 100));
    const color = scoreColor(score / 100);
    const ring = "M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831";

    return (
        <div className={cn("relative flex size-24 shrink-0 items-center justify-center", className)}>
            <svg className="size-full" viewBox="0 0 36 36" aria-hidden>
                <path d={ring} fill="none" stroke="white" strokeOpacity="0.22" strokeWidth="3" />
                <motion.path d={ring} fill="none" stroke={color} strokeLinecap="round" strokeWidth="3" style={{ pathLength: length }} />
            </svg>
            <div className="absolute flex flex-col items-center">
                <span className="font-heading text-2xl font-bold leading-none tabular-nums">{score}</span>
                <span className="mt-0.5 text-[0.6875rem] text-white/85">/100</span>
            </div>
        </div>
    );
}

export function CategoryBar({ category, index, play }: { category: SampleScore["categories"][number]; index: number; play: MotionValue<number> }) {
    const { name, score, maxScore } = category;
    // `play` covers every bar: each takes 0.7s and starts 0.05s after the one above.
    const start = (index * 0.05) / BARS_DURATION;
    const filled = useTransform(play, [start, start + 0.7 / BARS_DURATION], [0, 1], { ease: (t) => 1 - Math.pow(1 - t, 3) });
    const width = useTransform(filled, (v) => v * (score / maxScore));
    const points = useWhole(useTransform(filled, (v) => v * score));

    return (
        <div>
            <div className="mb-1 flex justify-between gap-2 text-xs leading-tight">
                <span className="font-medium">{name}</span>
                <span className="tabular-nums text-white/85">
                    {points}/{maxScore}
                </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <motion.div
                    className="h-full w-full origin-left rounded-full"
                    style={{ scaleX: width, backgroundColor: scoreColor(score / maxScore) }}
                />
            </div>
        </div>
    );
}

export const BARS_DURATION = 0.7 + 4 * 0.05;
