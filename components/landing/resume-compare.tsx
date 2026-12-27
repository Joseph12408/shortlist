"use client";

import { useMotionValueEvent, useTransform } from "framer-motion";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Paper, ResumePage } from "./resume-paper";
import { strongResume, weakResume } from "./sample-data";
import { ScoreBadge, type SampleScore } from "./score-parts";
import { CardLabel, GlassCard, usePlay, useStep } from "./scroll-stage";
import "./scan-reveal.css";

/** Keep in step with --scan-dur and --scan-ease in scan-reveal.css. */
const SCAN = { duration: 1.3, ease: [0.65, 0, 0.35, 1] as [number, number, number, number] };

/** `at` is how far across the page the line is when each one turns green. */
const FIXES = [
    { at: 0.25, before: "No numbers in any bullet", after: "Results have real numbers" },
    { at: 0.5, before: "“Responsible for…” wording", after: "Bullets open with action" },
    { at: 0.75, before: "Four vague skills", after: "Ten skills, grouped" },
];

/** One sweep at a time: a change of mind mid-sweep waits for the line to finish. */
function useScan(wanted: boolean) {
    const [scan, setScan] = useState<{ on: boolean; run?: "in" | "out" }>({ on: wanted });
    if (!scan.run && scan.on !== wanted) setScan({ on: wanted, run: wanted ? "in" : "out" });
    return { ...scan, finish: () => setScan(({ on }) => ({ on })) };
}

export function ResumeCompare({ weak, strong }: { weak: SampleScore; strong: SampleScore }) {
    const { on } = useStep();
    const scan = useScan(on);
    const line = usePlay({ ...SCAN, rewind: SCAN.duration });
    const score = useTransform(line, [0, 1], [weak.overall, strong.overall]);

    const count = (at: number) => FIXES.filter((f) => at >= f.at).length;
    const [fixed, setFixed] = useState(() => count(line.get()));
    useMotionValueEvent(line, "change", (at) => setFixed(count(at)));

    return (
        <div className="relative flex h-full items-center justify-center">
            <Paper>
                <div className="scan absolute inset-0" data-on={scan.on} data-run={scan.run}>
                    <ResumePage resume={weakResume} className="scan-lo absolute inset-0" />
                    <div
                        className="scan-hi absolute inset-0"
                        onAnimationEnd={(e) => e.animationName.startsWith("scan-clip") && scan.finish()}
                    >
                        <ResumePage resume={strongResume} />
                    </div>
                    <span className="scan-line" aria-hidden />
                </div>
            </Paper>

            <GlassCard className="bottom-[6%] left-2 hidden w-[12.5rem] lg:block">
                <CardLabel>What changed</CardLabel>
                <ul className="mt-2.5 space-y-2 text-xs leading-snug">
                    {FIXES.map((fix, i) => {
                        const done = i < fixed;
                        const Icon = done ? Check : X;
                        return (
                            <li key={fix.at} className="flex gap-2">
                                <span
                                    className={cn(
                                        "flex size-4 shrink-0 items-center justify-center rounded-full text-white transition-colors duration-200",
                                        done ? "bg-green-500" : "bg-red-500"
                                    )}
                                >
                                    <Icon className="size-2.5" strokeWidth={3.5} />
                                </span>
                                {done ? fix.after : fix.before}
                            </li>
                        );
                    })}
                </ul>
            </GlassCard>

            <GlassCard
                delay={0.06}
                className="bottom-3 left-1/2 flex w-[12rem] -translate-x-1/2 items-center gap-3.5 lg:bottom-auto lg:left-auto lg:right-5 lg:top-[16%] lg:w-[9.5rem] lg:translate-x-0 lg:flex-col lg:gap-2.5 lg:text-center"
            >
                <ScoreBadge value={score} target={strong.overall} />
                <div>
                    <CardLabel>Resume score</CardLabel>
                    <p className="mt-0.5 text-xs font-semibold">
                        Up from {weak.overall}
                    </p>
                </div>
            </GlassCard>
        </div>
    );
}
