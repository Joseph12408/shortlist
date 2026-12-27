"use client";

import { useMotionValueEvent, useTransform } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Paper, ResumePage } from "./resume-paper";
import { weakResume } from "./sample-data";
import { BARS_DURATION, CategoryBar, ScoreGauge, type SampleScore } from "./score-parts";
import { CardLabel, GlassCard, usePlay } from "./scroll-stage";

/** What the grader reports for this sample, and the lines each finding is about. */
const FINDINGS = [
    {
        title: "Weak wording",
        text: "“Responsible for” says what the job was, not what you did.",
        lines: ["Responsible for the payments service"],
    },
    {
        title: "No numbers",
        text: "Say how many, how much or how fast.",
        lines: ["Worked on improving API performance", "Helped the team move to Kubernetes", "Fixed bugs and wrote tests"],
    },
    {
        title: "Skills section is thin",
        text: "Add your real tools and languages.",
        lines: ["Python, JavaScript, SQL, Teamwork"],
    },
];

export function LiveReview({ score }: { score: SampleScore }) {
    // Starts as the card settles, so the fill is seen rather than missed.
    const bars = usePlay({ duration: BARS_DURATION, delay: 0.3, ease: "linear" });
    const overall = useTransform(bars, [0, 0.7 / BARS_DURATION], [0, score.overall], { ease: (t) => 1 - Math.pow(1 - t, 3) });

    const reveal = usePlay({ duration: 0.75, delay: 0.35, ease: "linear" });
    const count = (p: number) => Math.min(FINDINGS.length, Math.ceil(p * FINDINGS.length));
    const [found, setFound] = useState(() => count(reveal.get()));
    useMotionValueEvent(reveal, "change", (p) => setFound(count(p)));

    const mark = (text: string) => {
        const index = FINDINGS.findIndex((f) => f.lines.includes(text));
        if (index === -1) return undefined;
        return (
            <span
                className="box-decoration-clone rounded-[0.2em] bg-no-repeat transition-[background-size] duration-300 ease-out"
                style={{
                    backgroundImage: "linear-gradient(#ffd3d9, #ffd3d9)",
                    backgroundSize: index < found ? "100% 100%" : "0% 100%",
                }}
            >
                {text}
            </span>
        );
    };

    return (
        <div className="relative flex h-full items-center justify-center">
            <Paper>
                <ResumePage resume={weakResume} mark={mark} />
            </Paper>

            <GlassCard delay={0.06} className="bottom-[4%] left-0 hidden w-[12.75rem] lg:block">
                <CardLabel>Fix these first</CardLabel>
                <ul className="mt-2.5 space-y-2.5">
                    {FINDINGS.map((f, i) => (
                        <li
                            key={f.title}
                            className={cn("flex gap-2 transition-opacity duration-300", i < found ? "opacity-100" : "opacity-0")}
                        >
                            <span className="mt-[0.3rem] size-1.5 shrink-0 rounded-full bg-red-500" />
                            <span className="text-[0.6875rem] leading-snug text-white/90">
                                <b className="block text-xs font-semibold text-white">{f.title}</b>
                                {f.text}
                            </span>
                        </li>
                    ))}
                </ul>
            </GlassCard>

            <GlassCard className="inset-x-0 bottom-2 mx-auto w-[min(96%,20rem)] lg:inset-x-auto lg:bottom-auto lg:right-0 lg:top-[8%] lg:w-[13.25rem] lg:p-4">
                <div className="flex items-center gap-4 lg:flex-col lg:gap-2">
                    <ScoreGauge value={overall} className="size-[4.75rem] lg:size-24" />
                    <p className="text-sm font-medium">Room to improve</p>
                </div>
                <div className="mt-3 space-y-2 border-t border-white/20 pt-3 lg:space-y-2.5">
                    {score.categories.map((c, i) => (
                        <CategoryBar key={c.name} category={c} index={i} play={bars} />
                    ))}
                </div>
            </GlassCard>
        </div>
    );
}
