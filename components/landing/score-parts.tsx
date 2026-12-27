"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SampleScore {
    overall: number;
    categories: { name: string; score: number; maxScore: number }[];
}

/** Same bands as the analysis page: green from 80%, amber from 50%, red below. */
export const scoreColor = (ratio: number) => (ratio >= 0.8 ? "#4ade80" : ratio >= 0.5 ? "#fbbf24" : "#fb7185");

/** Ring and number that follow `value` (0 to 100). */
export function ScoreRing({ value, className }: { value: MotionValue<number>; className?: string }) {
    const text = useTransform(value, (v) => String(Math.round(v)));
    const length = useTransform(value, (v) => v / 100);
    const color = useTransform(value, (v) => scoreColor(v / 100));

    return (
        <div className={cn("relative size-[5.75rem] shrink-0", className)}>
            <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
                <circle cx="50" cy="50" r="44" fill="none" stroke="white" strokeOpacity="0.12" strokeWidth="6" />
                <motion.circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    strokeWidth="6"
                    strokeLinecap="round"
                    style={{ pathLength: length, stroke: color }}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.span className="font-heading text-3xl font-bold leading-none tabular-nums">{text}</motion.span>
                <span className="mt-0.5 text-[0.7rem] text-white/60">out of 100</span>
            </div>
        </div>
    );
}
