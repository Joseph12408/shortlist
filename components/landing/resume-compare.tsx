"use client";

import { motion, useMotionTemplate, useMotionValueEvent, useTransform } from "framer-motion";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Paper, ResumePage } from "./resume-paper";
import { strongResume, weakResume } from "./sample-data";
import { ScoreRing, type SampleScore } from "./score-parts";
import { CardLabel, GlassCard, useStep } from "./scroll-stage";

/** The line rests in the middle, then sweeps left until only the optimized side is left. */
const SWEEP = [0.12, 0.8];

const FIXES = [
    { at: 0.3, before: "No numbers in any bullet", after: "Results have real numbers" },
    { at: 0.46, before: "“Responsible for…” wording", after: "Bullets open with action" },
    { at: 0.62, before: "Four vague skills", after: "Ten skills, grouped" },
];

export function ResumeCompare({ weak, strong }: { weak: SampleScore; strong: SampleScore }) {
    const { progress } = useStep();
    const line = useTransform(progress, SWEEP, [50, 0]);
    const clip = useMotionTemplate`inset(0 0 0 ${line}%)`;
    const left = useMotionTemplate`${line}%`;
    const lineOpacity = useTransform(progress, [SWEEP[1] - 0.04, SWEEP[1] + 0.04], [1, 0]);
    const beforeOpacity = useTransform(line, [30, 14], [1, 0]);
    const score = useTransform(progress, SWEEP, [weak.overall, strong.overall]);

    const [fixed, setFixed] = useState(() => FIXES.filter((f) => progress.get() >= f.at).length);
    useMotionValueEvent(progress, "change", (p) => setFixed(FIXES.filter((f) => p >= f.at).length));

    return (
        <div className="relative flex h-full items-center justify-center">
            <Paper>
                <ResumePage resume={weakResume} className="absolute inset-0 text-[#6a7083]" />
                <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
                    <ResumePage resume={strongResume} />
                </motion.div>
                <motion.div
                    aria-hidden
                    className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-primary shadow-[0_0_18px_2px_rgba(70,80,220,0.55)]"
                    style={{ left, opacity: lineOpacity }}
                >
                    <span className="absolute left-1/2 top-1/2 flex h-9 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-0.5 rounded-full bg-primary">
                        <i className="h-3 w-0.5 rounded bg-white/80" />
                        <i className="h-3 w-0.5 rounded bg-white/80" />
                    </span>
                </motion.div>
                <motion.span
                    className="absolute left-3 top-3 rounded-full bg-[#e9ebf1] px-2.5 py-1 text-xs font-semibold text-[#4a5166]"
                    style={{ opacity: beforeOpacity }}
                >
                    Before
                </motion.span>
                <span className="absolute right-3 top-3 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-white">
                    Optimized
                </span>
            </Paper>

            <GlassCard from={0.02} className="bottom-[9%] left-0 hidden w-60 lg:block">
                <CardLabel>What changed</CardLabel>
                <ul className="mt-3 space-y-2.5 text-[0.8125rem] leading-snug">
                    {FIXES.map((fix, i) => {
                        const done = i < fixed;
                        const Icon = done ? Check : X;
                        return (
                            <li key={fix.at} className="flex gap-2.5">
                                <span
                                    className={cn(
                                        "mt-px flex size-4 shrink-0 items-center justify-center rounded-full transition-colors duration-300",
                                        done ? "bg-emerald-400 text-[#10131f]" : "bg-rose-400/25 text-rose-300"
                                    )}
                                >
                                    <Icon className="size-3" strokeWidth={3} />
                                </span>
                                <span className={cn("transition-colors duration-300", done ? "text-white" : "text-white/70")}>
                                    {done ? fix.after : fix.before}
                                </span>
                            </li>
                        );
                    })}
                </ul>
            </GlassCard>

            <GlassCard
                from={0.05}
                className="bottom-3 left-1/2 flex w-[15.5rem] -translate-x-1/2 items-center gap-4 lg:bottom-auto lg:left-auto lg:right-0 lg:top-[24%] lg:block lg:w-40 lg:translate-x-0 lg:text-center"
            >
                <div className="lg:flex lg:justify-center">
                    <ScoreRing value={score} />
                </div>
                <div className="lg:mt-3">
                    <CardLabel>Resume score</CardLabel>
                    <p className="mt-1 text-sm font-semibold">
                        {weak.overall} to {strong.overall}
                    </p>
                </div>
            </GlassCard>
        </div>
    );
}
