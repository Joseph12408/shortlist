"use client";

import { animate, motion, useMotionValue, useMotionValueEvent, useScroll, type Easing, type MotionValue } from "framer-motion";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Settles softly without bouncing. Used for everything that eases in or out. */
const EASE = [0.16, 1, 0.3, 1] as const;

export type Phase = "before" | "active" | "after";

/**
 * Where something waits when it is not on screen. Upcoming things sit below and
 * finished ones above, so everything moves the way the reader is scrolling, in
 * both directions.
 */
const phaseStyle = (phase: Phase, distance = 24) => ({
    opacity: phase === "active" ? 1 : 0,
    y: phase === "active" ? 0 : phase === "before" ? distance : -distance * 0.85,
});

interface StepState {
    /** Off below this step, on while it shows and after it has passed. Drives everything that plays. */
    on: boolean;
    /** Where this step's floating cards belong. */
    cards: Phase;
    /** Reduced motion: show everything, finished. */
    still?: boolean;
}

const StepContext = createContext<StepState | null>(null);

export function useStep(): StepState {
    const step = useContext(StepContext);
    if (!step) throw new Error("useStep must be used inside a ScrollStage step");
    return step;
}

/**
 * A 0 to 1 value that plays once at a fixed speed when the step arrives, and
 * rewinds when the reader scrolls back above it. Nothing here is tied to how
 * far they scroll, so effects never drag.
 */
export function usePlay({
    duration,
    delay = 0,
    ease = "easeOut",
    rewind = 0.2,
}: {
    duration: number;
    delay?: number;
    ease?: Easing;
    rewind?: number;
}): MotionValue<number> {
    const { on, still } = useStep();
    const value = useMotionValue(still ? 1 : 0);
    const curve = JSON.stringify(ease);

    useEffect(() => {
        if (still) return;
        const controls = animate(value, on ? 1 : 0, {
            duration: on ? duration : rewind,
            delay: on ? delay : 0,
            ease: JSON.parse(curve) as Easing,
        });
        return () => controls.stop();
    }, [on, still, value, duration, delay, rewind, curve]);

    return value;
}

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
    display: ReactNode;
}

/** Screens of scrolling each step gets before the next one takes over. */
const SCREENS_PER_STEP = 1;

/**
 * One pinned screen that swaps between steps as the reader scrolls. Text on the
 * left, the step's display on the right (stacked on phones).
 */
export function ScrollStage({ steps }: { steps: StageStep[] }) {
    const reduced = usePrefersReducedMotion();
    return reduced ? <StaticSteps steps={steps} /> : <PinnedSteps steps={steps} />;
}

function PinnedSteps({ steps }: { steps: StageStep[] }) {
    const ref = useRef<HTMLElement>(null);
    const [active, setActive] = useState(0);
    // The first step waits until the section has pinned; the last one lets its
    // cards go just before the section scrolls away.
    const [started, setStarted] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

    useMotionValueEvent(scrollYProgress, "change", (p) => {
        setActive(Math.min(steps.length - 1, Math.max(0, Math.floor(p * steps.length))));
        setStarted(p > 0.008);
        setLeaving(p > 0.985);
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
                    style={{ top: `${i * SCREENS_PER_STEP * 100 + 6}vh` }}
                />
            ))}
            <div className="sticky top-16 h-[calc(100dvh-4rem)] overflow-hidden">
                {steps.map((step, i) => {
                    const phase: Phase = i === active ? "active" : i > active ? "before" : "after";
                    const on = started && phase !== "before";
                    const last = i === steps.length - 1;
                    const cards: Phase = !on ? "before" : phase === "active" && last && leaving ? "after" : phase;
                    return (
                        <StepContext.Provider key={step.id} value={{ on, cards }}>
                            <motion.div
                                className={cn("absolute inset-0", phase !== "active" && "pointer-events-none")}
                                initial={false}
                                animate={phaseStyle(phase)}
                                transition={{
                                    duration: phase === "active" ? 0.4 : 0.18,
                                    // Let the outgoing step clear before the next arrives.
                                    delay: phase === "active" ? 0.12 : 0,
                                    ease: EASE,
                                }}
                            >
                                <StepLayout step={step} />
                            </motion.div>
                        </StepContext.Provider>
                    );
                })}
            </div>
        </section>
    );
}

/** Reduced motion: every step in normal flow, already finished. */
function StaticSteps({ steps }: { steps: StageStep[] }) {
    return (
        <section aria-label="How Shortlist works" className="border-t bg-background">
            {steps.map((step) => (
                <div key={step.id} id={step.id} className="h-[44rem] scroll-mt-16 lg:h-[40rem]">
                    <StepContext.Provider value={{ on: true, cards: "active", still: true }}>
                        <StepLayout step={step} />
                    </StepContext.Provider>
                </div>
            ))}
        </section>
    );
}

function StepLayout({ step }: { step: StageStep }) {
    return (
        <div className="mx-auto flex h-full max-w-[1280px] flex-col gap-5 px-5 pb-6 pt-8 sm:px-8 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-20 lg:py-8">
            <div className="lg:col-span-5">
                <h2 className="font-heading text-[1.75rem] font-semibold leading-[1.08] tracking-tight text-balance sm:text-4xl lg:text-[clamp(2.375rem,3.5vw,3.125rem)] lg:leading-[1.06]">
                    {step.title}
                </h2>
                <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-muted-foreground lg:mt-6 lg:text-[1.0625rem] lg:leading-[1.55]">
                    {step.text}
                </p>
                <ul className="mt-8 hidden space-y-2.5 text-sm lg:block">
                    {step.points.map((point) => (
                        <li key={point} className="flex gap-3">
                            <span className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                            {point}
                        </li>
                    ))}
                </ul>
            </div>
            {/* A size container, so the paper can fit both the width and the height. */}
            <div className="relative min-h-0 flex-1 [container-type:size] lg:col-span-7 lg:h-full lg:max-h-[33rem]">
                {step.display}
            </div>
        </div>
    );
}

/**
 * See-through dark glass floating over the paper: what is behind it shows
 * through softly blurred. Eases in with its step and out ahead of it.
 */
export function GlassCard({
    delay = 0,
    className,
    children,
}: {
    /** Seconds to wait after the step arrives. */
    delay?: number;
    className?: string;
    children: ReactNode;
}) {
    const { cards } = useStep();
    const entering = cards === "active";

    return (
        <motion.div
            className={cn(
                "absolute z-20 rounded-[10px] border border-white/20 bg-[#0a0f22]/[0.72] bg-[linear-gradient(160deg,rgba(255,255,255,0.12),rgba(255,255,255,0)_32%)] p-3.5 text-white",
                "shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_18px_40px_-16px_rgba(10,14,35,0.5)] backdrop-blur-[3px] backdrop-saturate-150",
                className
            )}
            initial={false}
            animate={phaseStyle(cards, 28)}
            transition={{ duration: entering ? 0.5 : 0.25, delay: entering ? 0.15 + delay : 0, ease: EASE }}
        >
            {children}
        </motion.div>
    );
}

export function CardLabel({ children }: { children: ReactNode }) {
    return <p className="text-[0.6875rem] font-medium text-white/85">{children}</p>;
}
