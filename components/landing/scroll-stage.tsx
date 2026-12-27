"use client";

import { animate, motion, useMotionValue, useMotionValueEvent, useScroll, type MotionValue, type Transition } from "framer-motion";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MELT, PAPER_SETTLE, cardIn, cardOut, glide, paperIn, paperOut, textIn, textOut } from "./motion";
import { Paper } from "./resume-paper";

type Phase = "before" | "active" | "after";

interface Stage {
    /** Which section is showing. */
    active: number;
    /** The section is coming into view: its text and paper ease in. */
    entered: boolean;
    /** The paper has settled and most of the section shows: cards and scores may play. */
    started: boolean;
    /** The reader is about to scroll past the last section. */
    leaving: boolean;
    /** Reduced motion: show everything, finished. */
    still: boolean;
}

const StageContext = createContext<Stage | null>(null);

export function useStage(): Stage {
    const stage = useContext(StageContext);
    if (!stage) throw new Error("useStage must be used inside a ScrollStage");
    return stage;
}

/**
 * Upcoming things wait below and finished ones above, so everything moves the
 * way the reader is scrolling, in both directions.
 */
const place = (phase: Phase, distance: number) => ({
    opacity: phase === "active" ? 1 : 0,
    y: phase === "active" ? 0 : phase === "before" ? distance : -distance * 0.8,
});

/**
 * A number that eases to `target` by itself whenever the target changes, and
 * carries on smoothly if it changes again on the way. Not tied to how far the
 * reader has scrolled, so it never drags.
 */
export function useGlide(target: number, transition: Transition): MotionValue<number> {
    const { still } = useStage();
    const value = useMotionValue(still ? target : 0);
    const spec = JSON.stringify(transition);

    useEffect(() => {
        if (still) {
            value.set(target);
            return;
        }
        const controls = animate(value, target, JSON.parse(spec) as Transition);
        return () => controls.stop();
    }, [still, target, value, spec]);

    return value;
}

/**
 * Passing any onUpdate keeps framer-motion animating from JS. Its browser-run
 * fades can show the wrong opacity for one frame as they hand over at the end,
 * which reads as a blink.
 */
const noBlink = () => {};

const reducedQuery = "(prefers-reduced-motion: reduce)";
function usePrefersReducedMotion() {
    return useSyncExternalStore(
        (notify) => {
            const mq = window.matchMedia(reducedQuery);
            mq.addEventListener("change", notify);
            return () => mq.removeEventListener("change", notify);
        },
        () => window.matchMedia(reducedQuery).matches,
        () => false
    );
}

export interface StageStep {
    /** Anchor for header links. */
    id: string;
    title: string;
    text: string;
    points: string[];
    /** Glass cards that float over the paper during this step. */
    cards: ReactNode;
}

/** Screens of scrolling each step gets before the next one takes over. */
const SCREENS_PER_STEP = 1.4;

/**
 * One pinned screen with one sheet of paper that never moves. As the reader
 * scrolls, the text beside it, the cards over it and what is on it change.
 * `paper` is rendered once and reads the current step from useStage.
 */
export function ScrollStage({ steps, paper }: { steps: StageStep[]; paper: ReactNode }) {
    const reduced = usePrefersReducedMotion();
    return reduced ? <StillStage steps={steps} paper={paper} /> : <PinnedStage steps={steps} paper={paper} />;
}

function PinnedStage({ steps, paper }: { steps: StageStep[]; paper: ReactNode }) {
    const ref = useRef<HTMLElement>(null);
    const [active, setActive] = useState(0);
    const [entered, setEntered] = useState(false);
    const [settled, setSettled] = useState(false);
    const [near, setNear] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
    // 0 when the section's top edge reaches the bottom of the screen, 1 at the top.
    const { scrollYProgress: arrival } = useScroll({ target: ref, offset: ["start end", "start start"] });

    useMotionValueEvent(arrival, "change", (q) => {
        setEntered(q > 0.43);
        setNear(q > 0.68);
    });
    useEffect(() => {
        if (!entered) return;
        const timer = window.setTimeout(() => setSettled(true), PAPER_SETTLE * 1000);
        return () => {
            window.clearTimeout(timer);
            setSettled(false);
        };
    }, [entered]);
    const started = entered && settled && near;

    useMotionValueEvent(scrollYProgress, "change", (p) => {
        setActive(Math.min(steps.length - 1, Math.max(0, Math.floor(p * steps.length))));
        setLeaving(p > 0.99);
    });

    return (
        <section
            ref={ref}
            aria-label="How Shortlist works"
            className="relative border-t bg-background"
            style={{ height: `${steps.length * SCREENS_PER_STEP * 100 + 100}vh` }}
        >
            {steps.map((step, i) => (
                <span
                    key={step.id}
                    id={step.id}
                    aria-hidden
                    className="absolute"
                    // A nudge past the boundary so a header link lands inside its step.
                    style={{ top: `${i * SCREENS_PER_STEP * 100 + 8}vh` }}
                />
            ))}
            <div className="sticky top-16 h-[calc(100dvh-4rem)] overflow-hidden">
                <StageContext.Provider value={{ active, entered, started, leaving, still: false }}>
                    <StageLayout steps={steps} paper={paper} />
                </StageContext.Provider>
            </div>
        </section>
    );
}

/** Reduced motion: every step in normal flow, each already finished. */
function StillStage({ steps, paper }: { steps: StageStep[]; paper: ReactNode }) {
    return (
        <section aria-label="How Shortlist works" className="border-t bg-background">
            {steps.map((step, i) => (
                <div key={step.id} id={step.id} className="h-[44rem] scroll-mt-16 lg:h-[40rem]">
                    <StageContext.Provider value={{ active: i, entered: true, started: true, leaving: false, still: true }}>
                        <StageLayout steps={steps} paper={paper} only={i} />
                    </StageContext.Provider>
                </div>
            ))}
        </section>
    );
}

function StageLayout({ steps, paper, only }: { steps: StageStep[]; paper: ReactNode; only?: number }) {
    const { active, entered, still } = useStage();
    return (
        <div className="mx-auto flex h-full max-w-[1280px] flex-col justify-center gap-6 px-5 pb-10 pt-4 sm:gap-8 sm:px-8 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-20 lg:py-8">
            {/* All the texts share one cell, so the tallest sets the height and the
                paper below it on phones stays put. */}
            <div className="grid lg:col-span-5 lg:items-center">
                {steps.map((step, i) => (
                    <StepText
                        key={step.id}
                        step={step}
                        phase={!entered ? "before" : i === active ? "active" : i > active ? "before" : "after"}
                        gone={only !== undefined && only !== i}
                    />
                ))}
            </div>
            {/* A size container, so the paper can fit both the width and the height. */}
            <div className="relative h-[min(48svh,25rem)] shrink-0 [container-type:size] sm:h-[min(60svh,38rem)] lg:col-span-7 lg:h-full lg:max-h-[33rem]">
                <div className="relative flex h-full items-center justify-center">
                    <motion.div
                        className="flex h-full w-full items-center justify-center"
                        initial={false}
                        onUpdate={noBlink}
                        animate={place(entered ? "active" : "before", 56)}
                        transition={still ? { duration: 0 } : entered ? paperIn : paperOut}
                    >
                        <Paper>{paper}</Paper>
                    </motion.div>
                    {steps.map((step, i) => (only === undefined || only === i) && <CardStep key={step.id} index={i}>{step.cards}</CardStep>)}
                </div>
            </div>
        </div>
    );
}

function StepText({ step, phase, gone }: { step: StageStep; phase: Phase; gone: boolean }) {
    const { still } = useStage();
    // Each line follows the one above it. The next step's text starts arriving
    // while the last one is still on its way out.
    const line = (i: number) => ({
        initial: false as const,
        onUpdate: noBlink,
        animate: place(phase, 26),
        transition: still ? { duration: 0 } : phase === "active" ? { ...textIn, delay: 0.13 + i * 0.07 } : { ...textOut, delay: i * 0.02 },
    });

    return (
        <div className={cn("[grid-area:1/1]", phase !== "active" && "pointer-events-none", gone && "invisible")}>
            <motion.h2
                {...line(0)}
                className="font-heading text-[1.5625rem] font-semibold leading-[1.12] tracking-tight text-balance sm:text-4xl lg:text-[clamp(2.375rem,3.5vw,3.125rem)] lg:leading-[1.06]"
            >
                {step.title}
            </motion.h2>
            <motion.p
                {...line(1)}
                className="mt-2.5 max-w-md text-[0.9375rem] leading-normal sm:leading-relaxed text-muted-foreground lg:mt-6 lg:text-[1.0625rem] lg:leading-[1.55]"
            >
                {step.text}
            </motion.p>
            <ul className="mt-8 hidden space-y-2.5 text-sm lg:block">
                {step.points.map((point, i) => (
                    <motion.li key={point} {...line(i + 2)} className="flex gap-3">
                        <span className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                        {point}
                    </motion.li>
                ))}
            </ul>
        </div>
    );
}

const CardStepContext = createContext(0);
function CardStep({ index, children }: { index: number; children: ReactNode }) {
    return <CardStepContext.Provider value={index}>{children}</CardStepContext.Provider>;
}

/**
 * See-through white glass floating over the paper: what is behind it shows
 * through softly blurred. The outline and shadow keep its edge on a white page. Settles in with its step and drifts out after it.
 */
export function GlassCard({
    delay = 0,
    glideAfter,
    glideTo,
    className,
    children,
}: {
    /** Seconds to wait behind the first card. */
    delay?: number;
    /** Start in the middle and, after this many seconds, glide until its middle is at `glideTo` from the top. */
    glideAfter?: number;
    glideTo?: string;
    className?: string;
    children: ReactNode;
}) {
    const index = useContext(CardStepContext);
    const { active, started, leaving, still } = useStage();
    const phase: Phase =
        !started || index > active ? "before" : index < active || (leaving && !still) ? "after" : "active";

    const entering = phase === "active";

    const [moved, setMoved] = useState(false);
    useEffect(() => {
        if (glideAfter === undefined || phase === "after") return;
        if (phase === "before") {
            // Back to the middle once it has faded out, ready for next time.
            const timer = window.setTimeout(() => setMoved(false), 600);
            return () => window.clearTimeout(timer);
        }
        const timer = window.setTimeout(() => setMoved(true), glideAfter * 1000);
        return () => window.clearTimeout(timer);
    }, [glideAfter, phase]);
    const top = glideTo && { top: moved || still ? glideTo : "50%" };

    return (
        <motion.div
            className={cn(
                "absolute z-20 rounded-[10px] border border-white/80 bg-white/[0.5] bg-[linear-gradient(155deg,rgba(255,255,255,0.5),rgba(255,255,255,0)_50%)] p-3 text-slate-900 lg:p-3.5",
                "shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgba(40,52,110,0.12),0_2px_6px_rgba(40,52,110,0.08),0_20px_44px_-14px_rgba(40,52,110,0.34)] backdrop-blur-[4px] backdrop-saturate-150",
                !entering && "pointer-events-none",
                className
            )}
            initial={false}
            onUpdate={noBlink}
            animate={{ ...place(phase, 36), scale: entering ? 1 : 0.97, ...top }}
            transition={still ? { duration: 0 } : entering ? { ...cardIn(0.25 + delay), top: glide } : { ...cardOut, delay: delay / 2 }}
        >
            {children}
        </motion.div>
    );
}

export function CardLabel({ children }: { children: ReactNode }) {
    return <p className="text-[0.625rem] font-medium text-slate-600 sm:text-[0.6875rem]">{children}</p>;
}

/** Something on the paper that fades with the step instead of being swapped. */
export function PaperLayer({ shown, className, children }: { shown: boolean; className?: string; children: ReactNode }) {
    const { still } = useStage();
    return (
        <motion.div
            className={cn("absolute inset-0", className)}
            initial={false}
            onUpdate={noBlink}
            animate={{ opacity: shown ? 1 : 0 }}
            transition={{ duration: still ? 0 : 0.8, ease: MELT }}
            aria-hidden={!shown}
        >
            {children}
        </motion.div>
    );
}
