"use client";

import { motion, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Paper, ResumePage } from "./resume-paper";
import { weakResume } from "./sample-data";
import { ScoreRing, scoreColor, type SampleScore } from "./score-parts";
import { CardLabel, GlassCard, useStep } from "./scroll-stage";

/**
 * Findings appear one at a time and point at the lines they are about. They
 * match what the grader reports for this sample.
 */
const FINDINGS = [
    {
        at: 0.16,
        title: "Weak wording",
        text: "“Responsible for” says what the job was, not what you did.",
        lines: ["Responsible for the payments service"],
    },
    {
        at: 0.38,
        title: "No numbers",
        text: "Say how many, how much or how fast.",
        lines: ["Worked on improving API performance", "Helped the team move to Kubernetes", "Fixed bugs and wrote tests"],
    },
    {
        at: 0.6,
        title: "Skills section is thin",
        text: "Add your real tools and languages, grouped by type.",
        lines: ["Python, JavaScript, SQL, Teamwork"],
    },
];

/** Bars start one after another, and are all full by the end of this span. */
const FILL = { start: 0.08, step: 0.11, length: 0.24 };
const FILL_END = FILL.start + FILL.step * 4 + FILL.length;

export function LiveReview({ score }: { score: SampleScore }) {
    const { progress } = useStep();
    const count = (p: number) => FINDINGS.filter((f) => p >= f.at).length;
    const [found, setFound] = useState(() => count(progress.get()));
    useMotionValueEvent(progress, "change", (p) => setFound(count(p)));

    const overall = useTransform(progress, [FILL.start, FILL_END], [0, score.overall]);
    const current = FINDINGS[Math.max(0, found - 1)];

    const mark = (text: string) => {
        const index = FINDINGS.findIndex((f) => f.lines.includes(text));
        if (index === -1) return undefined;
        const on = index < found;
        return (
            <span
                className="box-decoration-clone rounded-[0.2em] bg-no-repeat transition-[background-size] duration-500 ease-out"
                style={{
                    backgroundImage: "linear-gradient(#ffd3d9, #ffd3d9)",
                    backgroundSize: on ? "100% 100%" : "0% 100%",
                }}
            >
                {text}
            </span>
        );
    };

    return (
        <div className="relative flex h-full items-center justify-center lg:justify-start lg:pl-[8%]">
            <Paper>
                <ResumePage resume={weakResume} mark={mark} />
            </Paper>

            <GlassCard from={FINDINGS[0].at} className="bottom-[7%] left-0 hidden w-60 lg:block">
                <CardLabel>
                    Finding {Math.max(1, found)} of {FINDINGS.length}
                </CardLabel>
                <motion.div
                    key={current.title}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="mt-2"
                >
                    <p className="text-sm font-semibold">{current.title}</p>
                    <p className="mt-1 min-h-[3.9em] text-[0.8125rem] leading-snug text-white/75">{current.text}</p>
                </motion.div>
                <div className="mt-2 flex gap-1.5" aria-hidden>
                    {FINDINGS.map((f, i) => (
                        <i
                            key={f.title}
                            className={cn("h-1 w-5 rounded-full transition-colors", i < found ? "bg-rose-400" : "bg-white/20")}
                        />
                    ))}
                </div>
            </GlassCard>

            <GlassCard
                from={0.03}
                className="inset-x-0 bottom-2 mx-auto w-[min(96%,20rem)] py-3 lg:inset-x-auto lg:bottom-auto lg:right-0 lg:top-1/2 lg:-mt-[13.5rem] lg:w-64 lg:p-5"
            >
                <div className="flex items-center gap-4 lg:flex-col lg:gap-2">
                    <ScoreRing value={overall} className="size-20 lg:size-[5.75rem]" />
                    <div className="lg:text-center">
                        <CardLabel>Resume score</CardLabel>
                        <p className="mt-0.5 text-sm font-semibold">Room to improve</p>
                    </div>
                </div>
                <div className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2.5 lg:mt-4 lg:space-y-3.5 lg:pt-4">
                    {score.categories.map((c, i) => (
                        <Bar key={c.name} category={c} index={i} progress={progress} />
                    ))}
                </div>
            </GlassCard>
        </div>
    );
}

function Bar({
    category: { name, score, maxScore },
    index,
    progress,
}: {
    category: SampleScore["categories"][number];
    index: number;
    progress: MotionValue<number>;
}) {
    const start = FILL.start + index * FILL.step;
    const filled = useTransform(progress, [start, start + FILL.length], [0, 1]);
    const width = useTransform(filled, (v) => v * (score / maxScore));
    const points = useTransform(filled, (v) => String(Math.round(v * score)));

    return (
        <div>
            <div className="flex justify-between text-[0.8125rem] leading-tight">
                <span className="text-white/85">{name}</span>
                <span className="tabular-nums">
                    <motion.b className="font-semibold">{points}</motion.b>
                    <span className="text-white/50">/{maxScore}</span>
                </span>
            </div>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/15">
                <motion.div
                    className="h-full w-full origin-left rounded-full"
                    style={{ scaleX: width, backgroundColor: scoreColor(score / maxScore) }}
                />
            </div>
        </div>
    );
}
