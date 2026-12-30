"use client";

import { motion, motionValue, useMotionValue, type MotionValue, type Transition } from "framer-motion";
import { Check, UploadCloud, Wand2 } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { FILL_SECONDS, MELT, SETTLE, cardIn, cardOut } from "@/components/landing/motion";
import { Melt } from "@/components/landing/reveal";
import { ACCENT, ScoreGauge, type SampleScore } from "@/components/landing/score-parts";
import { GLASS } from "@/components/landing/scroll-stage";
import { cn } from "@/lib/utils";
import { Take } from "./director";
import { LetterText } from "./letter-text";
import { FRAME_GAP, ResumeText, createFrames } from "./resume-text";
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

/** What the reader sees of the section: how close, and which point it is watching. */
export interface Camera {
    zoom: MotionValue<number>;
    x: MotionValue<number>;
    y: MotionValue<number>;
    /** The part of the page the camera moves over. */
    frame: RefObject<HTMLDivElement | null>;
}

/**
 * One page in the middle that everything happens to, with cards beside it.
 *
 * `step` is the feature on show: -1 before the reader arrives, then score,
 * optimizer, cover letter. Moving on early eases to the finished step; coming
 * back shows the step already finished.
 */
export function DemoStage({ step, camera, still, scores }: { step: number; camera: Camera; still: boolean; scores: SampleScore[] }) {
    const last = scores.length - 1;
    const [stage, setStage] = useState<Stage>(still ? RESTING[step] : "drop");
    const [fixed, setFixed] = useState<PartId[]>(still && step > 0 ? ALL : []);
    const [over, setOver] = useState(false);
    const [pressed, setPressed] = useState(false);
    const [writing, setWriting] = useState(still);
    const [frames] = useState(createFrames);

    const root = useRef<HTMLDivElement>(null);
    const zone = useRef<HTMLDivElement>(null);
    const slot = useRef<HTMLDivElement>(null);
    const text = useRef<HTMLDivElement>(null);
    const phoneCard = useRef<HTMLDivElement>(null);
    const letter = useRef<HTMLDivElement>(null);
    /** Parts fixed so far, for the script. */
    const done = useRef(0);
    const parts = useRef<Partial<Record<PartId, HTMLElement | null>>>({});

    const sheet = { x: useMotionValue(0), y: useMotionValue(0), scale: useMotionValue(1), opacity: useMotionValue(still ? 1 : 0) };
    const pan = useMotionValue(0);
    const letterPan = useMotionValue(0);
    const score = useMotionValue(still ? scores[step > 0 ? last : 0].overall : 0);
    const you = useCursor();
    const one = useCursor();
    const two = useCursor();

    const previous = useRef(-1);
    // The script reads refs and motion values, which never change identity.
    useEffect(() => {
        if (still) return;
        const from = previous.current;
        const take = new Take();
        const helpers = [one, two];

        /** An element's box from the stage's corner, whatever the camera is doing. */
        const boxOf = (el: Element) => {
            const box = root.current!.getBoundingClientRect();
            const zoom = box.width / root.current!.offsetWidth;
            const { left, top, width, height } = el.getBoundingClientRect();
            return { left: (left - box.left) / zoom, top: (top - box.top) / zoom, width: width / zoom, height: height / zoom };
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
            return Math.max(lowest, Math.min(0, view / 2 - (start + end) / 2));
        };

        const hideHands = (seconds: number) => {
            take.to(you.opacity, 0, fade(seconds));
            helpers.forEach((h) => take.to(h.opacity, 0, fade(seconds)));
            ALL.forEach((id) => take.to(frames[id].opacity, 0, fade(seconds)));
        };

        const openPage = (seconds: number) => {
            take.to(sheet.opacity, 1, fade(0.3));
            return Promise.all([sheet.x, sheet.y, sheet.scale].map((v, i) => take.to(v, i === 2 ? 1 : 0, { duration: seconds, ease: SETTLE })));
        };

        /** Goes straight to a finished step, easing from wherever things are. */
        const settle = (to: (typeof RESTING)[number]) => {
            const isFixed = to !== "scored";
            setStage(to);
            setOver(false);
            setPressed(false);
            setWriting(false);
            setFixed(isFixed ? ALL : []);
            hideHands(0.3);
            take.to(camera.zoom, 1, { duration: 0.7, ease: SETTLE });
            take.to(letterPan, 0, { duration: 0, delay: 0.8 });
            take.to(pan, 0, { duration: 0.9, ease: SETTLE });
            take.to(score, scores[isFixed ? last : 0].overall, { duration: 0.9, ease: SETTLE });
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

        /** Eases the camera back until the whole section shows. */
        const zoomOut = (seconds: number) => take.to(camera.zoom, 1, { duration: seconds, ease: [0.5, 0, 0.1, 1] });

        /** One helper frames a part, which rewrites itself, and moves straight on. */
        const fix = async (helper: Cursor, id: PartId) => {
            const from = { x: helper.x.get(), y: helper.y.get() };
            const travel = motionValue(0);
            const { drawn, opacity } = frames[id];

            // Read where the part is on every frame: the page can slide under
            // the cursors, and parts move when one above them changes height.
            const stop = take.loop(() => {
                const part = boxOf(parts.current[id]!);
                const left = part.left - FRAME_GAP.x;
                const top = part.top - FRAME_GAP.y;
                helper.x.set(from.x + (left - from.x) * travel.get() + (part.width + FRAME_GAP.x * 2) * drawn.get());
                helper.y.set(from.y + (top - from.y) * travel.get() + (part.height + FRAME_GAP.y * 2) * drawn.get());
            });

            drawn.jump(0);
            opacity.jump(0);
            await take.to(travel, 1, move(0.5));
            take.cue(() => opacity.jump(1));
            await take.to(drawn, 1, move(0.45));
            take.cue(() => {
                done.current += 1;
                setFixed((ids) => ALL.filter((f) => f === id || ids.includes(f)));
                take.to(score, scores[done.current].overall, { duration: 0.6, ease: SETTLE });
            });
            await take.wait(0.18);
            stop();
            // The frame lingers over the new text while its cursor is already off.
            take.to(opacity, 0, { ...fade(0.4), delay: 0.5 });
        };

        const optimize = async () => {
            done.current = 0;
            // Arriving mid-upload: let the page finish opening first.
            await Promise.all([settle("scored"), take.wait(0.4)]);
            // Phones and wider screens each have their own button; use the one on show.
            const button = [...root.current!.querySelectorAll("[data-optimize]")].map(boxOf).find((b) => b.width > 0)!;
            const page = boxOf(slot.current!);
            const press = { x: button.left + button.width * 0.6, y: button.top + button.height * 0.55 };
            const start = { x: page.left + page.width * 0.3, y: page.top + page.height * 0.52 };

            // The camera closes in on the cursor and follows it to the button.
            const seen = camera.frame.current!.getBoundingClientRect();
            const stageBox = root.current!.getBoundingClientRect();
            const offset = { x: stageBox.left - seen.left, y: stageBox.top - seen.top };
            you.x.jump(start.x);
            you.y.jump(start.y);
            camera.x.jump(start.x + offset.x);
            camera.y.jump(start.y + offset.y);
            const stopFollowing = take.loop(() => {
                // Trails slightly behind, like someone filming it.
                camera.x.set(camera.x.get() + (you.x.get() + offset.x - camera.x.get()) * 0.14);
                camera.y.set(camera.y.get() + (you.y.get() + offset.y - camera.y.get()) * 0.14);
            });
            take.to(you.opacity, 1, fade(0.25));
            take.to(camera.zoom, window.innerWidth < 1024 ? 1.55 : 2.1, { duration: 1.2, ease: [0.45, 0, 0.2, 1] });
            await take.wait(0.35);
            take.to(you.x, press.x, { duration: 1.25, ease: [0.45, 0, 0.15, 1] });
            await take.to(you.y, press.y, { duration: 1.25, ease: [0.6, 0, 0.2, 1] });
            await take.wait(0.1);
            take.cue(() => setPressed(true));
            await take.wait(0.2);
            take.cue(() => {
                setPressed(false);
                setStage("optimizing");
            });
            stopFollowing();
            zoomOut(1.1);
            take.to(you.opacity, 0, { ...fade(0.35), delay: 0.15 });

            // The click splits into two helpers, each with its own parts to fix.
            helpers.forEach((h) => {
                h.x.jump(press.x);
                h.y.jump(press.y);
                take.to(h.opacity, 1, fade(0.2));
            });
            const slide = (ids: PartId[]) => take.to(pan, panFor(ids), { duration: 0.8, ease: MELT });
            slide(ALL.slice(0, 2));
            const work = async (helper: Cursor, [first, second]: PartId[], leads: boolean) => {
                await fix(helper, first);
                if (leads) slide(ALL.slice(2));
                await fix(helper, second);
                take.to(helper.x, helper.x.get() + (leads ? -50 : 60), move(0.8));
                take.to(helper.y, helper.y.get() + 50, move(0.8));
                take.to(helper.opacity, 0, fade(0.4));
            };
            await Promise.all([work(one, [ALL[0], ALL[2]], true), take.wait(0.22).then(() => work(two, [ALL[1], ALL[3]], false))]);

            take.cue(() => setStage("optimized"));
            await take.wait(0.7);
            take.to(pan, 0, { duration: 1.2, ease: MELT });
        };

        const writeLetter = async () => {
            settle("letter");
            // Let the page land before the first word.
            await take.wait(1.05);
            take.cue(() => setWriting(true));
            // On screens too short for the letter, follow it down to the signature.
            const lowest = Math.min(0, slot.current!.offsetHeight - letter.current!.offsetHeight);
            take.to(letterPan, lowest, { duration: 2.6, ease: MELT, delay: 1.2 });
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
                camera.zoom.jump(1);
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
                                <ResumeText fixed={fixed} frames={frames} partRef={(id, el) => { parts.current[id] = el; }} />
                            </motion.div>
                        </motion.div>
                    </motion.div>
                </div>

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
                        <motion.div ref={letter} style={{ y: letterPan }}>
                            <LetterText writing={writing} />
                        </motion.div>
                    </motion.div>
                </div>

                {/* Wide screens: cards on both sides of the page. */}
                <Glass shown={scoring} still={still} delay={0.35} className="left-[var(--beside)] top-[6%] hidden w-[14.5rem] lg:block lg:p-4 [@media(max-height:46rem)]:top-0">
                    <div className="flex flex-col items-center gap-2 [@media(max-height:46rem)]:flex-row [@media(max-height:46rem)]:gap-3">
                        <ScoreGauge value={score} className="size-24 [@media(max-height:46rem)]:size-16" />
                        <Verdict overall={current?.overall} className="justify-items-center" />
                    </div>
                    <div className="mt-3 space-y-2.5 border-t border-slate-900/10 pt-3 [@media(max-height:46rem)]:mt-2 [@media(max-height:46rem)]:space-y-1.5 [@media(max-height:46rem)]:pt-2">
                        {(current?.categories ?? scores[0].categories).map((category, i) => (
                            <Bar key={category.name} category={category} filled={open} still={still} delay={fixed.length ? 0 : 0.7 + i * 0.09} />
                        ))}
                    </div>
                    <OptimizeButton stage={stage} pressed={pressed} className="mt-4 h-10 w-full text-sm [@media(max-height:46rem)]:mt-2.5 [@media(max-height:46rem)]:h-8" />
                </Glass>
                <Glass shown={scoring} still={still} delay={0.55} className="bottom-[9%] right-[var(--beside)] hidden w-[12.5rem] lg:block lg:p-4">
                    <Label>
                        <Melt second={fixed.length === ALL.length} first="Fix these first" last="All fixed" />
                    </Label>
                    <Fixes fixed={fixed} className="mt-3 space-y-2.5 text-[0.8125rem]" />
                </Glass>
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
                                    <OptimizeButton stage={stage} pressed={pressed} className="h-9 w-full text-sm" />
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

                <Pointer cursor={one} className="text-primary" />
                <Pointer cursor={two} className="text-slate-900" />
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

function OptimizeButton({ stage, pressed, className }: { stage: Stage; pressed: boolean; className: string }) {
    const finished = stage === "optimized" || stage === "letter";
    const started = finished || stage === "optimizing";
    return (
        <motion.span
            data-optimize
            animate={{ scale: pressed ? 0.94 : 1 }}
            transition={{ duration: 0.16 }}
            className={cn(
                "flex items-center justify-center gap-2 rounded-md font-semibold transition-colors duration-500",
                started ? "bg-primary/10 text-primary" : "bg-primary text-primary-foreground",
                className
            )}
        >
            {finished ? <Check className="size-4" /> : <Wand2 className="size-4" />}
            {finished ? "Optimized" : started ? "Optimizing..." : "Optimize"}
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
