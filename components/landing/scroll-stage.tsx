"use client";

import {
    motion,
    useMotionValue,
    useMotionValueEvent,
    useScroll,
    useSpring,
    useTransform,
    type MotionValue,
} from "framer-motion";
import { createContext, useContext, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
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
    phase: Phase;
    /** 0 to 1 across this step, lightly smoothed. */
    progress: MotionValue<number>;
    /** Reduced motion: show everything, finished. */
    still?: boolean;
}

const StepContext = createContext<StepState | null>(null);

export function useStep(): StepState {
    const step = useContext(StepContext);
    if (!step) throw new Error("useStep must be used inside a ScrollStage step");
    return step;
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
    id?: string;
    label: string;
    title: string;
    text: string;
    points: string[];
    pro?: boolean;
    display: ReactNode;
}

/** Screens of scrolling each step gets before the next one takes over. */
const SCREENS_PER_STEP = 2;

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
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

    useMotionValueEvent(scrollYProgress, "change", (p) => {
        setActive(Math.min(steps.length - 1, Math.max(0, Math.floor(p * steps.length))));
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
                    key={step.label}
                    id={step.id}
                    aria-hidden
                    className="absolute"
                    // A nudge past the boundary so a header link lands inside its step.
                    style={{ top: i === 0 ? 0 : `${i * SCREENS_PER_STEP * 100 + 6}vh` }}
                />
            ))}
            <div className="sticky top-16 h-[calc(100dvh-4rem)] overflow-hidden">
                {steps.map((step, i) => (
                    <Step
                        key={step.label}
                        step={step}
                        index={i}
                        count={steps.length}
                        phase={i === active ? "active" : i > active ? "before" : "after"}
                        scroll={scrollYProgress}
                    />
                ))}
            </div>
        </section>
    );
}

function Step({
    step,
    index,
    count,
    phase,
    scroll,
}: {
    step: StageStep;
    index: number;
    count: number;
    phase: Phase;
    scroll: MotionValue<number>;
}) {
    const raw = useTransform(scroll, [index / count, (index + 1) / count], [0, 1], { clamp: true });
    const progress = useSpring(raw, { stiffness: 140, damping: 30, mass: 0.4 });

    return (
        <StepContext.Provider value={{ phase, progress }}>
            <motion.div
                className={cn("absolute inset-0", phase !== "active" && "pointer-events-none")}
                initial={false}
                animate={phaseStyle(phase)}
                transition={{
                    duration: phase === "active" ? 0.7 : 0.3,
                    // Let the outgoing step clear before the next arrives.
                    delay: phase === "active" ? 0.22 : 0,
                    ease: EASE,
                }}
            >
                <StepLayout step={step} index={index} count={count} progress={progress} />
            </motion.div>
        </StepContext.Provider>
    );
}

/** Reduced motion: every step in normal flow, already finished. */
function StaticSteps({ steps }: { steps: StageStep[] }) {
    const done = useMotionValue(1);
    return (
        <section aria-label="How Shortlist works" className="border-t bg-background">
            {steps.map((step, i) => (
                <div key={step.label} id={step.id} className="h-[44rem] scroll-mt-16 lg:h-[46rem]">
                    <StepContext.Provider value={{ phase: "active", progress: done, still: true }}>
                        <StepLayout step={step} index={i} count={steps.length} progress={done} />
                    </StepContext.Provider>
                </div>
            ))}
        </section>
    );
}

function StepLayout({
    step,
    index,
    count,
    progress,
}: {
    step: StageStep;
    index: number;
    count: number;
    progress: MotionValue<number>;
}) {
    return (
        <div className="mx-auto flex h-full max-w-[1280px] flex-col gap-5 px-5 pb-6 pt-7 sm:px-8 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-10 lg:py-8">
            <div className="lg:col-span-5">
                <div className="flex max-w-md items-center gap-3 text-xs font-medium text-muted-foreground">
                    <span className="tabular-nums">
                        0{index + 1} / 0{count}
                    </span>
                    <span className="h-px flex-1 bg-border">
                        <motion.span className="block h-px origin-left bg-primary" style={{ scaleX: progress }} />
                    </span>
                    <span>{step.label}</span>
                </div>
                <h2 className="mt-4 font-heading text-[1.75rem] font-bold leading-[1.08] tracking-tight text-balance sm:text-4xl lg:mt-7 lg:text-[clamp(2.5rem,4vw,3.5rem)] lg:leading-[1.04]">
                    {step.title}
                </h2>
                <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-muted-foreground lg:mt-6 lg:text-[1.0625rem]">
                    {step.text}
                    {step.pro && (
                        <span className="ml-2 inline-block rounded-full bg-primary/10 px-2 py-0.5 align-middle text-xs font-semibold text-primary">
                            Pro
                        </span>
                    )}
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
            <div className="relative min-h-0 flex-1 [container-type:size] lg:col-span-7 lg:h-full">{step.display}</div>
        </div>
    );
}

/**
 * Dark glass card floating over the paper. Eases in once the step reaches
 * `from`, and leaves just ahead of the step itself.
 */
export function GlassCard({
    from = 0,
    to = 0.96,
    className,
    children,
}: {
    from?: number;
    to?: number;
    className?: string;
    children: ReactNode;
}) {
    const { phase: stepPhase, progress, still } = useStep();
    const place = (p: number): Phase => (still ? "active" : p < from ? "before" : p > to ? "after" : "active");
    const [local, setLocal] = useState<Phase>(() => place(progress.get()));
    useMotionValueEvent(progress, "change", (p) => setLocal(place(p)));
    const phase = stepPhase === "active" ? local : stepPhase;

    return (
        <motion.div
            className={cn(
                "absolute z-20 rounded-xl border border-white/10 bg-[#10131f]/[0.86] p-4 text-white shadow-[0_24px_50px_-18px_rgba(10,14,35,0.55)] backdrop-blur-md backdrop-saturate-150",
                className
            )}
            initial={false}
            animate={phaseStyle(phase, 32)}
            transition={{ duration: phase === "active" ? 0.85 : 0.4, ease: EASE }}
        >
            {children}
        </motion.div>
    );
}

export function CardLabel({ children }: { children: ReactNode }) {
    return <p className="text-xs font-medium text-white/60">{children}</p>;
}
