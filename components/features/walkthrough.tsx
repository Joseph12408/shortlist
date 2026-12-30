"use client";

import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { useRef, useState } from "react";
import { textIn, textOut } from "@/components/landing/motion";
import type { SampleScore } from "@/components/landing/score-parts";
import { usePrefersReducedMotion } from "@/components/landing/scroll-stage";
import { cn } from "@/lib/utils";
import { DemoStage, type Camera } from "./demo-stage";

const FEATURES = [
    {
        id: "resume-score",
        label: "Resume score",
        title: "A resume score that shows its work",
        text: "Every upload is marked out of 100 across five areas, so you can see what's strong and what's holding you back. Free.",
    },
    {
        id: "optimizer",
        label: "Optimizer",
        title: "An optimizer that rewrites the weak parts",
        text: "One click sharpens your summary, bullets and skills. It's told to stick to your facts, and every line stays editable. Pro.",
    },
    {
        id: "cover-letters",
        label: "Cover letters",
        title: "A cover letter writer that knows your resume",
        text: "Give it the job title and company, and it drafts a letter from your real experience, ready to edit and download. Pro.",
    },
];

/** Screens of scrolling each feature gets. Long enough for its demo to play. */
const SCREENS = [1.5, 1.9, 1.6];
const TOTAL = SCREENS.reduce((sum, n) => sum + n, 0);
/** Where each feature starts, in screens. */
const STARTS = SCREENS.map((_, i) => SCREENS.slice(0, i).reduce((sum, n) => sum + n, 0));

/** How far the camera zooms before the point it watches sits dead centre. */
const CENTRED_AT = 1.5;

/** A camera, and the styles that make the element it films move under it. */
function useCamera() {
    const frame = useRef<HTMLDivElement>(null);
    const zoom = useMotionValue(1);
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    // Slides the watched point towards the middle as the camera closes in, and
    // leaves everything exactly where it was at a zoom of 1.
    const shift = (point: number, z: number, size: number) => {
        const centring = Math.min(1, (z - 1) / (CENTRED_AT - 1));
        return point + (size / 2 - point) * centring - point * z;
    };
    const left = useTransform([x, zoom], ([p, z]: number[]) => shift(p, z, frame.current?.offsetWidth ?? 0));
    const top = useTransform([y, zoom], ([p, z]: number[]) => shift(p, z, frame.current?.offsetHeight ?? 0));
    const [camera] = useState<Camera>(() => ({ frame, zoom, x, y }));
    return { camera, frame, film: { x: left, y: top, scale: zoom, transformOrigin: "0 0" } };
}

/** One pinned demo that shows a feature at a time as the reader scrolls. */
export function Walkthrough({ scores }: { scores: SampleScore[] }) {
    return usePrefersReducedMotion() ? <StillWalkthrough scores={scores} /> : <PinnedWalkthrough scores={scores} />;
}

function PinnedWalkthrough({ scores }: { scores: SampleScore[] }) {
    const ref = useRef<HTMLElement>(null);
    const [active, setActive] = useState(0);
    const [entered, setEntered] = useState(false);
    const { camera, frame, film } = useCamera();
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
    const { scrollYProgress: arrival } = useScroll({ target: ref, offset: ["start end", "start start"] });
    // The stage rises into place with the scroll as the section arrives.
    const rise = useTransform(arrival, [0.35, 1], [70, 0]);
    const grow = useTransform(arrival, [0.35, 1], [0.94, 1]);

    useMotionValueEvent(arrival, "change", (q) => setEntered(q > 0.8));
    useMotionValueEvent(scrollYProgress, "change", (p) => {
        const at = p * TOTAL;
        setActive(Math.max(0, STARTS.findLastIndex((start) => at >= start)));
    });

    return (
        <section ref={ref} aria-label="Shortlist's features" className="relative" style={{ height: `${TOTAL * 100 + 100}vh` }}>
            {FEATURES.map((feature, i) => (
                <span
                    key={feature.id}
                    id={feature.id}
                    aria-hidden
                    className="absolute"
                    // A nudge past the boundary so a link lands inside its feature.
                    style={{ top: `${STARTS[i] * 100 + 8}vh` }}
                />
            ))}
            <div className="sticky top-16 h-[calc(100dvh-4rem)] overflow-hidden">
                <motion.div ref={frame} style={film} className="h-full">
                    <div className="mx-auto flex h-full w-full max-w-[1200px] flex-col px-4 pb-5 pt-3 sm:px-8 lg:px-10 lg:pb-8 lg:pt-5">
                        <FeatureLinks active={active} />
                        <div className="mt-2 grid text-center lg:mt-3">
                            {FEATURES.map((feature, i) => (
                                <FeatureText key={feature.id} feature={feature} offset={i - active} />
                            ))}
                        </div>
                        <motion.div style={{ y: rise, scale: grow }} className="mt-5 min-h-0 flex-1 lg:mt-7">
                            <DemoStage step={entered ? active : -1} camera={camera} still={false} scores={scores} />
                        </motion.div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}

/** Reduced motion: every feature in normal flow, each already finished. */
function StillWalkthrough({ scores }: { scores: SampleScore[] }) {
    const { camera } = useCamera();
    return (
        <section aria-label="Shortlist's features" className="mx-auto max-w-[1200px] space-y-16 px-4 py-10 sm:px-8 lg:space-y-24 lg:px-10">
            {FEATURES.map((feature, i) => (
                <div key={feature.id} id={feature.id} className="scroll-mt-24 text-center">
                    <Words feature={feature} />
                    <div className="mt-8 h-[38rem] text-left">
                        <DemoStage step={i} camera={camera} still scores={scores} />
                    </div>
                </div>
            ))}
        </section>
    );
}

type Feature = (typeof FEATURES)[number];

function Words({ feature }: { feature: Feature }) {
    return (
        <>
            <h2 className="font-heading text-[1.5625rem] font-semibold leading-[1.12] tracking-tight text-balance md:text-4xl lg:text-[2.5rem]">{feature.title}</h2>
            <p className="mx-auto mt-2 max-w-2xl text-balance text-[0.9375rem] leading-normal text-muted-foreground lg:mt-3 lg:text-[1.0625rem]">{feature.text}</p>
        </>
    );
}

/** Waits below, shows, then leaves upwards, the way the reader is scrolling. */
function FeatureText({ feature, offset }: { feature: Feature; offset: number }) {
    const shown = offset === 0;
    return (
        <motion.div
            className={cn("[grid-area:1/1]", !shown && "pointer-events-none")}
            initial={false}
            animate={{ opacity: shown ? 1 : 0, y: shown ? 0 : offset > 0 ? 28 : -22 }}
            transition={shown ? { ...textIn, delay: 0.16 } : textOut}
        >
            <Words feature={feature} />
        </motion.div>
    );
}

function FeatureLinks({ active }: { active: number }) {
    return (
        <nav aria-label="Features" className="shrink-0">
            <ul className="flex justify-center gap-6 lg:gap-8">
                {FEATURES.map((feature, i) => (
                    <li key={feature.id}>
                        <a
                            href={`#${feature.id}`}
                            aria-current={i === active ? "true" : undefined}
                            className={cn(
                                "relative flex min-h-11 items-center rounded text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                                i === active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            {feature.label}
                            {i === active && (
                                <motion.span
                                    layoutId="feature-line"
                                    className="absolute inset-x-0 bottom-1.5 h-0.5 rounded-full bg-primary"
                                    transition={{ type: "spring", visualDuration: 0.6, bounce: 0.12 }}
                                />
                            )}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
