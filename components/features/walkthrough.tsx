"use client";

import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useRef, useState } from "react";
import { textIn, textOut } from "@/components/landing/motion";
import type { SampleScore } from "@/components/landing/score-parts";
import { usePrefersReducedMotion } from "@/components/landing/scroll-stage";
import { cn } from "@/lib/utils";
import { DemoWindow } from "./demo-window";

const STEPS = [
    {
        id: "score",
        label: "Score",
        title: "Drop in your resume, get a score",
        text: "Shortlist reads it and marks it out of 100 across five areas. Your score and top fixes are free.",
    },
    {
        id: "optimize",
        label: "Optimize",
        title: "Fix it in one click",
        text: "Vague lines become clear ones. It works from what you wrote and is told never to invent numbers or skills. Part of Pro.",
    },
    {
        id: "cover-letter",
        label: "Cover letter",
        title: "Send it with a cover letter",
        text: "Add the job title and company, and the draft comes from your own experience. Change any line you like. Part of Pro.",
    },
];

/** Screens of scrolling each step gets. Long enough for its animation to play. */
const SCREENS_PER_STEP = 1.6;

/** One pinned demo that moves on a step at a time as the reader scrolls. */
export function Walkthrough({ scores }: { scores: SampleScore[] }) {
    return usePrefersReducedMotion() ? <StillWalkthrough scores={scores} /> : <PinnedWalkthrough scores={scores} />;
}

function PinnedWalkthrough({ scores }: { scores: SampleScore[] }) {
    const ref = useRef<HTMLElement>(null);
    const [active, setActive] = useState(0);
    const [entered, setEntered] = useState(false);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
    const { scrollYProgress: arrival } = useScroll({ target: ref, offset: ["start end", "start start"] });

    useMotionValueEvent(arrival, "change", (q) => setEntered(q > 0.72));
    useMotionValueEvent(scrollYProgress, "change", (p) => setActive(Math.min(STEPS.length - 1, Math.max(0, Math.floor(p * STEPS.length)))));

    return (
        <section ref={ref} aria-label="How Shortlist works, step by step" className="relative" style={{ height: `${STEPS.length * SCREENS_PER_STEP * 100 + 100}vh` }}>
            {STEPS.map((step, i) => (
                <span
                    key={step.id}
                    id={step.id}
                    aria-hidden
                    className="absolute"
                    // Steps change at even points along the pinned stretch; land just inside.
                    style={{ top: `${i * SCREENS_PER_STEP * 100 + 8}vh` }}
                />
            ))}
            <div className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col overflow-hidden">
                <div className="mx-auto flex min-h-0 w-full max-w-[1200px] flex-1 flex-col px-4 pb-5 pt-5 sm:px-8 lg:px-10 lg:pb-9 lg:pt-8">
                    <div className="flex flex-col-reverse gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
                        <div className="grid">
                            {STEPS.map((step, i) => (
                                <StepText key={step.id} step={step} offset={i - active} />
                            ))}
                        </div>
                        <StepLinks active={active} />
                    </div>
                    <div className="mt-4 min-h-0 flex-1 lg:mt-7 lg:max-h-[42rem]">
                        <DemoWindow step={entered ? active : -1} still={false} scores={scores} />
                    </div>
                </div>
            </div>
        </section>
    );
}

/** Reduced motion: every step in normal flow, each already finished. */
function StillWalkthrough({ scores }: { scores: SampleScore[] }) {
    return (
        <section aria-label="How Shortlist works, step by step" className="mx-auto max-w-[1200px] space-y-16 px-4 py-10 sm:px-8 lg:space-y-24 lg:px-10">
            {STEPS.map((step, i) => (
                <div key={step.id} id={step.id} className="scroll-mt-24">
                    <Words step={step} />
                    <div className="mt-6 h-[36rem]">
                        <DemoWindow step={i} still scores={scores} />
                    </div>
                </div>
            ))}
        </section>
    );
}

type Step = (typeof STEPS)[number];

function Words({ step }: { step: Step }) {
    return (
        <>
            <h2 className="font-heading text-[1.5625rem] font-semibold leading-[1.12] tracking-tight text-balance md:text-4xl lg:text-[2.625rem]">{step.title}</h2>
            <p className="mt-2 max-w-2xl text-balance text-[0.9375rem] leading-normal text-muted-foreground lg:mt-3 lg:text-[1.0625rem]">{step.text}</p>
        </>
    );
}

/** Waits below, shows, then leaves upwards, the way the reader is scrolling. */
function StepText({ step, offset }: { step: Step; offset: number }) {
    const shown = offset === 0;
    return (
        <motion.div
            className={cn("[grid-area:1/1]", !shown && "pointer-events-none")}
            initial={false}
            animate={{ opacity: shown ? 1 : 0, y: shown ? 0 : offset > 0 ? 28 : -22 }}
            transition={shown ? { ...textIn, delay: 0.16 } : textOut}
        >
            <Words step={step} />
        </motion.div>
    );
}

function StepLinks({ active }: { active: number }) {
    return (
        <nav aria-label="Steps" className="shrink-0">
            <ol className="flex gap-5 lg:gap-6">
                {STEPS.map((step, i) => (
                    <li key={step.id}>
                        <a
                            href={`#${step.id}`}
                            aria-current={i === active ? "step" : undefined}
                            className={cn(
                                "relative flex min-h-11 items-center gap-1.5 rounded text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                                i === active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <span className={cn("tabular-nums transition-colors duration-500", i === active && "text-primary")}>{i + 1}</span>
                            {step.label}
                            {i === active && (
                                <motion.span
                                    layoutId="step-line"
                                    className="absolute inset-x-0 bottom-1.5 h-0.5 rounded-full bg-primary"
                                    transition={{ type: "spring", visualDuration: 0.6, bounce: 0.12 }}
                                />
                            )}
                        </a>
                    </li>
                ))}
            </ol>
        </nav>
    );
}
