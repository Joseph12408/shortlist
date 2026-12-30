"use client";

import { motion, motionValue, useMotionValue, type Transition } from "framer-motion";
import { Check, UploadCloud, Wand2 } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FILL_SECONDS, MELT, SETTLE, cardIn, cardOut } from "@/components/landing/motion";
import { Melt } from "@/components/landing/reveal";
import { ACCENT, ScoreGauge, type SampleScore } from "@/components/landing/score-parts";
import { GLASS } from "@/components/landing/scroll-stage";
import { cn } from "@/lib/utils";
import { Take } from "./director";
import { LaserLetter, type LaserLetterHandle } from "./laser-letter";
import { ResumeText } from "./resume-text";
import { FIXES, LETTER, type PartId } from "./sample-resume";

type Stage = "drop" | "reading" | "scored" | "optimizing" | "optimized" | "letter";
/** Where each step comes to rest. */
const RESTING = ["scored", "optimized", "letter"] as const;

/** The most space the resume takes while it is still a file being dragged. */
const FILE = { width: 92, height: 122 };
/** How long the file is read for. */
const READ_SECONDS = 1.9;

/** A hand moving a mouse: quick to leave, slow to arrive. */
const move = (duration: number): Transition => ({ duration, ease: [0.4, 0, 0.12, 1] });
const fade = (duration: number): Transition => ({ duration, ease: MELT });
const ALL = FIXES.map((f) => f.id);

const useCursor = () => ({ x: useMotionValue(0), y: useMotionValue(0), opacity: useMotionValue(0) });
type Cursor = ReturnType<typeof useCursor>;

/** A cursor that can draw a frame around part of the page. */
const useHelper = () => {
    const cursor = useCursor();
    const frame = { x: useMotionValue(0), y: useMotionValue(0), width: useMotionValue(0), height: useMotionValue(0), opacity: useMotionValue(0) };
    const label = useMotionValue(0);
    const [part, setPart] = useState<PartId | null>(null);
    return { cursor, frame, label, part, setPart };
};
type Helper = ReturnType<typeof useHelper>;

/**
 * One page in the middle that everything happens to, with cards beside it.
 *
 * `step` is the feature on show: -1 before the reader arrives, then score,
 * optimizer, cover letter. `further` turns true partway through the optimizer,
 * and holds its second half back until the reader scrolls on. Moving on early
 * eases to the finished step; coming back shows the step already finished.
 */
export function DemoStage({ step, further, still, scores }: { step: number; further: boolean; still: boolean; scores: SampleScore[] }) {
    const last = scores.length - 1;
    const [stage, setStage] = useState<Stage>(still ? RESTING[step] : "drop");
    const [fixed, setFixed] = useState<PartId[]>(still && step > 0 ? ALL : []);
    const [over, setOver] = useState(false);
    const [pressed, setPressed] = useState(false);

    const root = useRef<HTMLDivElement>(null);
    const zone = useRef<HTMLDivElement>(null);
    const slot = useRef<HTMLDivElement>(null);
    const text = useRef<HTMLDivElement>(null);
    const phoneCard = useRef<HTMLDivElement>(null);
    const letter = useRef<LaserLetterHandle>(null);
    const parts = useRef<Partial<Record<PartId, HTMLElement | null>>>({});

    const sheet = { x: useMotionValue(0), y: useMotionValue(0), scale: useMotionValue(1), opacity: useMotionValue(still ? 1 : 0) };
    const pan = useMotionValue(0);
    const score = useMotionValue(still ? scores[step > 0 ? last : 0].overall : 0);
    const you = useCursor();
    const one = useHelper();
    const two = useHelper();

    const readerIsFurther = useRef(further);
    useEffect(() => {
        readerIsFurther.current = further;
    }, [further]);

    const previous = useRef(-1);
    // The script reads refs and motion values, which never change identity.
    useEffect(() => {
        if (still) return;
        const from = previous.current;
        const take = new Take();
        const helpers = [one, two];

        /** An element's box, measured from the stage's corner. */
        const boxOf = (el: Element) => {
            const box = root.current!.getBoundingClientRect();
            const { left, top, width, height } = el.getBoundingClientRect();
            return { left: left - box.left, top: top - box.top, width, height };
        };

        /** Where the page's text has to slide to for these parts to be in view. */
        const panFor = (ids: PartId[]) => {
            const page = boxOf(slot.current!);
            const card = boxOf(phoneCard.current!);
            // On phones a card can cover the bottom of the page.
            const view = card.height ? Math.min(page.height, card.top - page.top) : page.height;
            const boxes = ids.map((id) => boxOf(parts.current[id]!));
            const start = Math.min(...boxes.map((b) => b.top)) - page.top - pan.get();
            const end = Math.max(...boxes.map((b) => b.top + b.height)) - page.top - pan.get();
            const lowest = Math.min(0, view - text.current!.offsetHeight);
            return { y: Math.max(lowest, Math.min(0, view / 2 - (start + end) / 2)), fits: end - start < view - 24 };
        };

        const hideHands = (seconds: number) => {
            take.to(you.opacity, 0, fade(seconds));
            helpers.forEach((h) => {
                take.to(h.cursor.opacity, 0, fade(seconds));
                take.to(h.frame.opacity, 0, fade(seconds));
            });
        };

        const openPage = (seconds: number) => {
            take.to(sheet.opacity, 1, fade(0.3));
            return Promise.all([sheet.x, sheet.y, sheet.scale].map((v, i) => take.to(v, i === 2 ? 1 : 0, { duration: seconds, ease: SETTLE })));
        };

        /** Goes straight to a finished step, easing from wherever things are. */
        const settle = (to: (typeof RESTING)[number]) => {
            const done = to !== "scored";
            setStage(to);
            setOver(false);
            setPressed(false);
            setFixed(done ? ALL : []);
            hideHands(0.3);
            take.to(pan, 0, { duration: 0.9, ease: SETTLE });
            take.to(score, scores[done ? last : 0].overall, { duration: 0.9, ease: SETTLE });
            return openPage(0.8);
        };

        const upload = async () => {
            await take.wait(0.3);
            const page = boxOf(slot.current!);
            const box = boxOf(zone.current!);
            const scale = Math.min(FILE.width / page.width, FILE.height / page.height);
            const fileAt = (x: number, y: number) => ({
                x: x - (page.left + page.width / 2),
                y: y - page.top - (page.height * scale) / 2,
            });
            const end = { x: box.left + box.width / 2, y: box.top + box.height * 0.36 };
            const begin = { x: end.x - Math.min(330, box.width * 0.62), y: root.current!.clientHeight + 90 };
            const a = fileAt(begin.x, begin.y);
            const b = fileAt(end.x, end.y);

            sheet.scale.jump(scale);
            sheet.x.jump(a.x);
            sheet.y.jump(a.y);
            sheet.opacity.jump(1);
            you.x.jump(begin.x + 22);
            you.y.jump(begin.y + 26);
            you.opacity.jump(1);

            // Different curves across and up give the drag a slight arc.
            const across = move(1.7);
            const up: Transition = { duration: 1.7, ease: [0.3, 0.1, 0.1, 1] };
            take.to(sheet.x, b.x, across);
            take.to(you.x, end.x + 22, across);
            take.to(you.y, end.y + 26, up);
            const arrived = take.to(sheet.y, b.y, up);
            await take.wait(0.6);
            take.cue(() => setOver(true));
            await arrived;
            await take.wait(0.12);

            take.cue(() => setStage("reading"));
            take.to(sheet.scale, scale * 1.08, { type: "spring", visualDuration: 0.4, bounce: 0.4 });
            take.to(you.x, end.x + 130, move(1));
            take.to(you.y, end.y + 120, move(1));
            take.to(you.opacity, 0, { ...fade(0.5), delay: 0.35 });
            await take.wait(READ_SECONDS);

            take.cue(() => {
                setStage("scored");
                setOver(false);
            });
            openPage(1.25);
            await take.wait(0.65);
            take.to(score, scores[0].overall, { duration: FILL_SECONDS + 0.3, ease: SETTLE });
        };

        const fix = async (helper: Helper, id: PartId) => {
            const { cursor, frame, label } = helper;
            const from = { x: cursor.x.get(), y: cursor.y.get() };
            const travel = motionValue(0);
            const draw = motionValue(0);
            let holding = true;

            // Read where the part is on every frame: the page slides under the
            // cursors, and parts move when one above them changes height.
            const stop = take.loop(() => {
                const box = root.current!.getBoundingClientRect();
                const part = parts.current[id]!.getBoundingClientRect();
                const left = part.left - box.left - 9;
                const top = part.top - box.top - 6;
                const width = (part.width + 16) * draw.get();
                const height = (part.height + 11) * draw.get();
                if (holding) {
                    cursor.x.set(from.x + (left - from.x) * travel.get() + width);
                    cursor.y.set(from.y + (top - from.y) * travel.get() + height);
                }
                if (draw.get() > 0) {
                    frame.x.set(left);
                    frame.y.set(top);
                    frame.width.set(width);
                    frame.height.set(height);
                }
            });

            await take.to(travel, 1, move(0.85));
            take.cue(() => {
                helper.setPart(id);
                frame.width.jump(0);
                frame.height.jump(0);
                frame.opacity.jump(1);
                label.jump(0);
            });
            await take.to(draw, 1, move(0.75));
            await take.to(label, 1, fade(0.25));
            await take.wait(0.2);

            take.cue(() => setFixed((ids) => FIXES.map((f) => f.id).filter((f) => f === id || ids.includes(f))));
            const count = FIXES.findIndex((f) => f.id === id) + 1;
            take.to(score, scores[count].overall, { duration: 0.9, ease: SETTLE });
            await take.wait(1.1);
            holding = false;
            take.to(frame.opacity, 0, fade(0.35)).then(stop);
        };

        const optimize = async () => {
            // Arriving mid-upload: let the page finish opening first.
            await Promise.all([settle("scored"), take.wait(0.5)]);
            // Phones and wider screens each have their own button; use the one on show.
            const target = [...root.current!.querySelectorAll("[data-optimize]")].map(boxOf).find((b) => b.width > 0)!;
            const press = { x: target.left + target.width * 0.62, y: target.top + target.height * 0.55 };

            you.x.jump(Math.min(root.current!.clientWidth - 24, press.x + 150));
            you.y.jump(root.current!.clientHeight + 20);
            take.to(you.opacity, 1, fade(0.3));
            take.to(you.x, press.x, move(1));
            await take.to(you.y, press.y, move(1));
            take.cue(() => setPressed(true));
            await take.wait(0.18);
            take.cue(() => {
                setPressed(false);
                setStage("optimizing");
            });
            take.to(you.opacity, 0, { ...fade(0.4), delay: 0.25 });

            // The click splits into two helpers.
            helpers.forEach((h) => {
                h.cursor.x.jump(press.x);
                h.cursor.y.jump(press.y);
                take.to(h.cursor.opacity, 1, fade(0.25));
            });

            const slide = (y: number) => take.to(pan, y, { duration: 1, ease: MELT });
            const fixPair = async (ids: PartId[]) => {
                const both = panFor(ids);
                if (both.fits) {
                    slide(both.y);
                    await Promise.all([fix(one, ids[0]), take.wait(0.5).then(() => fix(two, ids[1]))]);
                } else {
                    // Small screens: one part at a time, taking turns.
                    for (const [i, id] of ids.entries()) {
                        slide(panFor([id]).y);
                        await fix(helpers[i], id);
                    }
                }
            };

            await fixPair(ALL.slice(0, 2));
            await take.until(() => readerIsFurther.current);
            await fixPair(ALL.slice(2));

            take.cue(() => setStage("optimized"));
            helpers.forEach((h, i) => {
                take.to(h.cursor.x, h.cursor.x.get() + (i ? 60 : -50), move(0.9));
                take.to(h.cursor.y, h.cursor.y.get() + 50, move(0.9));
            });
            hideHands(0.5);
            await take.wait(0.35);
            take.to(pan, 0, { duration: 1.4, ease: MELT });
        };

        const writeLetter = async () => {
            letter.current!.clear();
            settle("letter");
            // Let the page land, then a beat to read what it was given.
            await take.wait(1.35);
            await letter.current!.write(take);
        };

        const play = async () => {
            if (step === 0) await (from < 0 ? upload() : settle("scored"));
            else if (step === 1) await (from < 1 ? optimize() : settle("optimized"));
            else if (step === 2) await writeLetter();
            else {
                setStage("drop");
                setFixed([]);
                setOver(false);
                hideHands(0.2);
                pan.jump(0);
                score.jump(0);
                take.to(sheet.opacity, 0, fade(0.3));
            }
        };
        play();
        previous.current = step;

        return () => take.cancel();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step, still]);

    const open = stage !== "drop" && stage !== "reading";
    const scoring = open && stage !== "letter";
    const lettering = stage === "letter";
    const current = open ? scores[fixed.length] : null;
    const instant: Transition = { duration: 0 };

    return (
        <div ref={root} aria-hidden className="relative h-full text-slate-900 [container-type:size]">
            <div
                className="absolute inset-0 [--page-h:min(100cqh-5.5rem,114cqw)] [--page-w:min(88cqw,30rem)] lg:[--page-h:calc(var(--page-w)*1.294)] lg:[--page-w:min(31rem,77cqh)]"
                style={{ "--beside": "calc(50% + var(--page-w) * 0.445)" } as CSSProperties}
            >
                <Dropzone ref={zone} stage={stage} over={over} still={still} />

                <div ref={slot} className={PAGE_SPOT}>
                    <motion.div
                        className="size-full"
                        initial={false}
                        animate={{ scale: lettering ? 0.97 : 1 }}
                        transition={still ? instant : { duration: 1.2, ease: SETTLE }}
                    >
                        <motion.div style={{ ...sheet, transformOrigin: "50% 0%" }} className={PAGE}>
                            <motion.div ref={text} style={{ y: pan }}>
                                <ResumeText fixed={fixed} partRef={(id, el) => { parts.current[id] = el; }} />
                            </motion.div>
                        </motion.div>
                    </motion.div>
                </div>

                {[one, two].map((helper, i) => (
                    <Frame key={i} helper={helper} fixed={fixed} accent={i === 0} />
                ))}

                {/* The letter comes up over the resume and lands exactly on top of it. */}
                <div className={cn(PAGE_SPOT, "z-10")}>
                    <motion.div
                        className={PAGE}
                        initial={false}
                        animate={{ y: lettering ? "0%" : "170%", visibility: lettering ? "visible" : "hidden" }}
                        transition={
                            still
                                ? instant
                                : lettering
                                  ? { y: { duration: 1.25, ease: SETTLE, delay: 0.1 }, visibility: instant }
                                  : { y: { duration: 0.85, ease: MELT }, visibility: { duration: 0, delay: 0.85 } }
                        }
                    >
                        <LaserLetter ref={letter} still={still} />
                    </motion.div>
                </div>

                {/* Wide screens: cards on both sides of the page. */}
                <Glass shown={scoring} still={still} delay={0.35} className="left-[var(--beside)] top-[6%] hidden w-[14.5rem] lg:block lg:p-4 [@media(max-height:46rem)]:top-0">
                    <div className="flex flex-col items-center gap-2">
                        <ScoreGauge value={score} className="size-24 [@media(max-height:46rem)]:size-[4.5rem]" />
                        <Verdict overall={current?.overall} className="justify-items-center" />
                    </div>
                    <div className="mt-3 space-y-2.5 border-t border-slate-900/10 pt-3 [@media(max-height:46rem)]:mt-2 [@media(max-height:46rem)]:space-y-1.5 [@media(max-height:46rem)]:pt-2">
                        {(current?.categories ?? scores[0].categories).map((category, i) => (
                            <Bar key={category.name} category={category} filled={open} still={still} delay={fixed.length ? 0 : 0.7 + i * 0.09} />
                        ))}
                    </div>
                </Glass>
                <Glass shown={scoring} still={still} delay={0.55} className="bottom-[9%] right-[var(--beside)] hidden w-[12.5rem] lg:block lg:p-4">
                    <Label>
                        <Melt second={fixed.length === ALL.length} first="Fix these first" last="All fixed" />
                    </Label>
                    <Fixes fixed={fixed} className="mt-3 space-y-2.5 text-[0.8125rem]" />
                </Glass>
                <motion.div
                    className="absolute bottom-[5%] left-1/2 z-20 hidden lg:block"
                    initial={false}
                    animate={{ x: "-50%", y: stage === "scored" ? 0 : 18, opacity: stage === "scored" ? 1 : 0 }}
                    transition={still ? instant : stage === "scored" ? cardIn(0.9) : cardOut}
                >
                    <OptimizeButton pressed={pressed} className="h-12 px-7 text-[0.9375rem] shadow-[0_14px_30px_-10px_rgba(40,52,160,0.6)]" />
                </motion.div>

                <Glass shown={lettering} still={still} delay={0.35} className="right-[var(--beside)] top-[12%] hidden w-[13rem] lg:block lg:p-4">
                    <Fields className="space-y-3" />
                </Glass>
                <Glass shown={lettering} still={still} delay={0.55} className="left-[var(--beside)] top-[34%] hidden w-[13.5rem] lg:block lg:p-4">
                    <Label>Taken from the resume</Label>
                    <ul className="mt-2.5 space-y-2 text-[0.8125rem] leading-snug">
                        {LETTER.facts.map((fact) => (
                            <li key={fact} className="flex gap-2">
                                <span className="mt-[0.45rem] size-1 shrink-0 rounded-full bg-primary" />
                                {fact}
                            </li>
                        ))}
                    </ul>
                </Glass>

                {/* Phones and tablets: one card at the foot of the page. */}
                <div ref={phoneCard} className="absolute inset-x-0 bottom-0 z-20 mx-auto h-[6.25rem] w-[min(100%,24rem)] lg:hidden">
                    <Glass shown={scoring} still={still} delay={0.35} className="inset-0 flex items-center gap-4 px-4">
                        <ScoreGauge value={score} className="size-16" />
                        <div className="min-w-0 flex-1">
                            <Verdict overall={current?.overall} />
                            <div className="mt-2 grid">
                                <Swap shown={stage === "scored"} still={still}>
                                    <OptimizeButton pressed={pressed} className="h-9 w-full text-sm" />
                                </Swap>
                                <Swap shown={stage !== "scored"} still={still}>
                                    <Fixes fixed={fixed} className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[0.6875rem] sm:text-xs" />
                                </Swap>
                            </div>
                        </div>
                    </Glass>
                    <Glass shown={lettering} still={still} delay={0.35} className="inset-0 flex items-center px-4">
                        <Fields className="grid flex-1 grid-cols-2 gap-3" />
                    </Glass>
                </div>

                <Pointer cursor={one.cursor} className="text-primary" />
                <Pointer cursor={two.cursor} className="text-slate-900" />
                <Pointer cursor={you} className="text-slate-900" pressed={pressed} />
            </div>
        </div>
    );
}

/** Where the resume and the letter both sit. */
const PAGE_SPOT = "absolute left-1/2 top-0 h-[var(--page-h)] w-[var(--page-w)] -translate-x-1/2 lg:top-[calc(50%-var(--page-h)/2)]";
const PAGE = "size-full overflow-hidden rounded-md bg-white text-[#1b2030] shadow-[0_30px_60px_-28px_rgba(20,28,70,0.45)] ring-1 ring-black/[0.08] [container-type:inline-size]";

/** Same wording as the upload box on the analysis page. */
function Dropzone({ ref, stage, over, still }: { ref: React.Ref<HTMLDivElement>; stage: Stage; over: boolean; still: boolean }) {
    const reading = stage === "reading";
    const waiting = stage === "drop";
    const shown = waiting || reading;

    return (
        <div ref={ref} className="absolute left-1/2 top-[clamp(9rem,38%,17rem)] h-[17rem] w-[min(100%,29rem)] -translate-x-1/2 -translate-y-1/2">
            <motion.div
                className={cn(
                    "relative h-full rounded-2xl border-2 border-dashed bg-white shadow-[0_24px_50px_-34px_rgba(20,28,70,0.5)] transition-[border-color,background-color] duration-500",
                    over ? "border-primary bg-[color-mix(in_oklab,var(--primary)_5%,white)]" : "border-slate-300"
                )}
                initial={false}
                animate={{ opacity: shown ? 1 : 0, scale: shown ? (over ? 1.02 : 1) : 1.08 }}
                transition={still ? { duration: 0 } : { duration: 0.7, ease: SETTLE }}
            >
                <div
                    className={cn(
                        "flex h-full flex-col items-center justify-center px-6 text-center transition-opacity duration-500",
                        !waiting ? "opacity-0" : over ? "opacity-15" : "opacity-100"
                    )}
                >
                    <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-primary shadow-md">
                        <UploadCloud className="size-7" />
                    </span>
                    <p className="mt-4 font-heading text-lg font-semibold">Drag and drop your resume, or browse files</p>
                    <span className="mt-4 inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
                        <UploadCloud className="size-4" />
                        Select file from device
                    </span>
                </div>

                <div className={cn("absolute inset-x-0 top-[calc(36%+4.75rem)] flex flex-col items-center transition-opacity duration-500", reading ? "opacity-100" : "opacity-0")}>
                    <p className="text-sm font-medium">nina-kovacs-resume.pdf</p>
                    <div className="mt-2.5 h-1 w-44 overflow-hidden rounded-full" style={{ backgroundColor: ACCENT.track }}>
                        <motion.div
                            className="h-full origin-left rounded-full bg-primary"
                            initial={false}
                            animate={{ scaleX: waiting ? 0 : 1 }}
                            transition={reading ? { duration: READ_SECONDS, ease: MELT } : { duration: 0, delay: 0.5 }}
                        />
                    </div>
                    <p className="mt-2.5 text-sm text-muted-foreground">
                        <Melt second={!waiting} delay={0.8} first="Extracting text..." last="Analyzing content..." className="justify-items-center" />
                    </p>
                </div>
            </motion.div>
        </div>
    );
}

/** A glass card like the home page's, that settles in and drifts out. */
function Glass({ shown, still, delay, className, children }: { shown: boolean; still: boolean; delay: number; className: string; children: ReactNode }) {
    return (
        <motion.div
            className={cn(GLASS, className)}
            initial={false}
            animate={{ y: shown ? 0 : 36, scale: shown ? 1 : 0.97, opacity: shown ? 1 : 0 }}
            transition={still ? { duration: 0 } : shown ? cardIn(delay) : cardOut}
        >
            {children}
        </motion.div>
    );
}

/** Two things taking turns in one spot. */
function Swap({ shown, still, children }: { shown: boolean; still: boolean; children: ReactNode }) {
    return (
        <motion.div
            className="self-center [grid-area:1/1]"
            initial={false}
            animate={{ opacity: shown ? 1 : 0, y: shown ? 0 : 8 }}
            transition={still ? { duration: 0 } : { duration: 0.5, ease: MELT, delay: shown ? 0.2 : 0 }}
        >
            {children}
        </motion.div>
    );
}

function Label({ children }: { children: ReactNode }) {
    return <div className="text-xs font-medium text-slate-600">{children}</div>;
}

/** The analysis page's words for a score. */
function Verdict({ overall = 0, className }: { overall?: number; className?: string }) {
    return (
        <div className="text-sm font-medium">
            <Melt second={overall >= 80} first="Room to improve" last="Interview-ready profile" className={className} />
        </div>
    );
}

function Bar({ category, filled, still, delay }: { category: SampleScore["categories"][number]; filled: boolean; still: boolean; delay: number }) {
    const { name, score, maxScore } = category;
    return (
        <div>
            <div className="mb-1 flex justify-between gap-2 text-xs leading-tight">
                <span className="font-medium">{name}</span>
                <span className="tabular-nums text-slate-600">
                    {score}/{maxScore}
                </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: ACCENT.track }}>
                <motion.div
                    className="h-full origin-left rounded-full bg-primary"
                    initial={false}
                    animate={{ scaleX: filled ? score / maxScore : 0 }}
                    transition={still ? { duration: 0 } : { duration: FILL_SECONDS, ease: SETTLE, delay: filled ? delay : 0 }}
                />
            </div>
        </div>
    );
}

function Fixes({ fixed, className }: { fixed: PartId[]; className: string }) {
    return (
        <ul className={className}>
            {FIXES.map(({ id, problem, fixed: done }) => (
                <li key={id} className="flex items-center gap-2 whitespace-nowrap">
                    <Tick on={fixed.includes(id)} />
                    <Melt second={fixed.includes(id)} first={problem} last={done} />
                </li>
            ))}
        </ul>
    );
}

function OptimizeButton({ pressed, className }: { pressed: boolean; className: string }) {
    return (
        <motion.span
            data-optimize
            animate={{ scale: pressed ? 0.95 : 1 }}
            transition={{ duration: 0.18 }}
            className={cn("flex items-center justify-center gap-2 rounded-md bg-primary font-semibold text-primary-foreground", className)}
        >
            <Wand2 className="size-4" />
            Optimize
        </motion.span>
    );
}

/** The two things the cover letter form asks for before it writes. */
function Fields({ className }: { className: string }) {
    return (
        <div className={className}>
            {[
                ["Job Title", LETTER.jobTitle],
                ["Company Name", LETTER.company],
            ].map(([label, value]) => (
                <div key={label}>
                    <Label>{label}</Label>
                    <p className="mt-1 flex h-9 items-center truncate rounded-md border border-slate-900/10 bg-white/80 px-2.5 text-[0.8125rem] font-medium">{value}</p>
                </div>
            ))}
        </div>
    );
}

function Tick({ on }: { on: boolean }) {
    return (
        <span className={cn("flex size-4 shrink-0 items-center justify-center rounded-full text-white transition-colors duration-500", on ? "bg-primary" : "bg-slate-300")}>
            <Check className={cn("size-2.5 transition-[opacity,scale] duration-500", on ? "scale-100 opacity-100" : "scale-50 opacity-0")} strokeWidth={3.5} />
        </span>
    );
}

function Frame({ helper, fixed, accent }: { helper: Helper; fixed: PartId[]; accent: boolean }) {
    const { frame, label, part } = helper;
    const fix = FIXES.find((f) => f.id === part);
    const line = accent ? "border-primary" : "border-slate-900";

    return (
        <motion.div style={frame} className={cn("pointer-events-none absolute left-0 top-0 border-[1.5px]", line, accent ? "bg-primary/[0.04]" : "bg-slate-900/[0.03]")}>
            {["-left-1 -top-1", "-right-1 -top-1", "-bottom-1 -left-1", "-bottom-1 -right-1"].map((corner) => (
                <span key={corner} className={cn("absolute size-[7px] border-[1.5px] bg-white", corner, line)} />
            ))}
            {fix && (
                <motion.span style={{ opacity: label }} className={cn("absolute bottom-full right-0 mb-1.5 whitespace-nowrap rounded px-1.5 py-0.5 text-[0.6875rem] font-medium text-white", accent ? "bg-primary" : "bg-slate-900")}>
                    <Melt second={fixed.includes(fix.id)} first={fix.problem} last={fix.fixed} className="justify-items-center" />
                </motion.span>
            )}
        </motion.div>
    );
}

function Pointer({ cursor, className, pressed = false }: { cursor: Cursor; className?: string; pressed?: boolean }) {
    return (
        <motion.div style={cursor} className={cn("pointer-events-none absolute left-0 top-0 z-40", className)}>
            <svg
                viewBox="0 0 20 22"
                className={cn("h-[22px] w-5 origin-top-left drop-shadow-[0_2px_3px_rgba(20,28,70,0.35)] transition-transform duration-200", pressed && "scale-90")}
            >
                <path d="M1.5 1.5 L1.5 17 L5.8 13.2 L8.6 19.8 L11.6 18.5 L8.8 12.1 L14.8 12.1 Z" fill="currentColor" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
        </motion.div>
    );
}
