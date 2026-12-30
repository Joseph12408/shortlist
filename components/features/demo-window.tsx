"use client";

import { motion, motionValue, useMotionValue, type MotionValue, type Transition } from "framer-motion";
import { Check, UploadCloud, Wand2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FILL_SECONDS, MELT, SETTLE, textIn, textOut } from "@/components/landing/motion";
import { Melt } from "@/components/landing/reveal";
import { ACCENT, ScoreGauge, type SampleScore } from "@/components/landing/score-parts";
import { cn } from "@/lib/utils";
import { Take } from "./director";
import { FIXES, LETTER, type PartId } from "./sample-resume";
import { LetterPage, ResumeSheet } from "./sheets";

type Stage = "drop" | "reading" | "scored" | "optimizing" | "optimized" | "letter";

/** The most space the resume takes while it is still a file being dragged. */
const FILE = { width: 92, height: 122 };
/** Gap above and below the page on the desk. */
const DESK_GAP = 24;

/** A hand moving a mouse: quick to leave, slow to arrive. */
const move = (duration: number): Transition => ({ duration, ease: [0.4, 0, 0.12, 1] });
const fade = (duration: number): Transition => ({ duration, ease: MELT });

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
 * A small Shortlist that plays itself. `step` says which part of the
 * walkthrough is showing: -1 before it starts, then upload and score, optimize,
 * cover letter. Moving on early finishes whatever was playing; coming back
 * shows the step already finished.
 *
 * The resume is one element all the way through: the dragged file grows into
 * the page that gets scored, fixed and set aside for the letter.
 */
export function DemoWindow({ step, still, scores }: { step: number; still: boolean; scores: SampleScore[] }) {
    const last = scores.length - 1;
    const [stage, setStage] = useState<Stage>(still ? (["scored", "optimized", "letter"] as const)[step] : "drop");
    const [fixed, setFixed] = useState<PartId[]>(still && step > 0 ? FIXES.map((f) => f.id) : []);
    const [over, setOver] = useState(false);
    const [pressed, setPressed] = useState(false);

    const desk = useRef<HTMLDivElement>(null);
    const slot = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLSpanElement>(null);
    const parts = useRef<Partial<Record<PartId, HTMLElement | null>>>({});
    const root = useRef<HTMLDivElement>(null);

    const sheet = { x: useMotionValue(0), y: useMotionValue(0), scale: useMotionValue(1), opacity: useMotionValue(still ? 1 : 0) };
    const pan = useMotionValue(0);
    const score = useMotionValue(still ? scores[step > 0 ? last : 0].overall : 0);
    const you = useCursor();
    const one = useHelper();
    const two = useHelper();

    const previous = useRef(-1);
    // The script reads the latest refs and motion values, which never change identity.
    useEffect(() => {
        if (still) return;
        const from = previous.current;
        const take = new Take();
        const helpers = [one, two];

        const size = () => {
            const box = root.current!;
            return { width: box.clientWidth, height: box.clientHeight };
        };

        /** Where the page has to slide to for these parts to sit mid-desk. */
        const panFor = (ids: PartId[]) => {
            const view = desk.current!.clientHeight;
            const page = slot.current!;
            const top = page.getBoundingClientRect().top;
            const boxes = ids.map((id) => parts.current[id]!.getBoundingClientRect());
            const start = Math.min(...boxes.map((b) => b.top)) - top + DESK_GAP;
            const end = Math.max(...boxes.map((b) => b.bottom)) - top + DESK_GAP;
            const lowest = Math.min(0, view - page.offsetHeight - DESK_GAP * 2);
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
        const settle = (to: "scored" | "optimized" | "letter") => {
            const done = to !== "scored";
            setStage(to);
            setOver(false);
            setPressed(false);
            setFixed(done ? FIXES.map((f) => f.id) : []);
            hideHands(0.3);
            take.to(pan, 0, { duration: 0.9, ease: SETTLE });
            take.to(score, scores[done ? last : 0].overall, { duration: 0.9, ease: SETTLE });
            return openPage(0.8);
        };

        const upload = async () => {
            await take.wait(0.3);
            const { width, height } = size();
            const page = slot.current!;
            const scale = Math.min(FILE.width / page.offsetWidth, FILE.height / page.offsetHeight);
            const fileAt = (x: number, y: number) => ({
                x: x - (page.offsetLeft + page.offsetWidth / 2),
                y: y - DESK_GAP - (page.offsetHeight * scale) / 2,
            });
            const begin = { x: width * 0.24, y: height + 110 };
            const end = { x: width / 2, y: height * 0.4 };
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
            await take.wait(0.7);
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
            const { width, height } = size();
            const box = root.current!.getBoundingClientRect();
            const target = button.current!.getBoundingClientRect();
            const press = { x: target.left - box.left + target.width * 0.62, y: target.top - box.top + target.height * 0.55 };

            you.x.jump(Math.min(width - 24, press.x + 90));
            you.y.jump(height + 10);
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
            for (const pair of [FIXES.slice(0, 2), FIXES.slice(2)]) {
                const ids = pair.map((f) => f.id);
                await take.wait(0.15);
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
            }

            take.cue(() => setStage("optimized"));
            helpers.forEach((h, i) => {
                take.to(h.cursor.x, h.cursor.x.get() + (i ? 60 : -50), move(0.9));
                take.to(h.cursor.y, h.cursor.y.get() + 50, move(0.9));
            });
            hideHands(0.5);
            await take.wait(0.35);
            take.to(pan, 0, { duration: 1.4, ease: MELT });
        };

        const play = async () => {
            if (step === 0) {
                if (from < 0) await upload();
                else await settle("scored");
            } else if (step === 1) {
                if (from < 1) await optimize();
                else await settle("optimized");
            } else if (step === 2) {
                await settle("letter");
            } else {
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

        // Positions are measured in pixels, so a resize goes to the finished step.
        let width = root.current!.clientWidth;
        const observer = new ResizeObserver(() => {
            const now = root.current?.clientWidth ?? width;
            if (now === width || step < 0) return;
            width = now;
            settle((["scored", "optimized", "letter"] as const)[step]);
        });
        observer.observe(root.current!);

        return () => {
            observer.disconnect();
            take.cancel();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step, still]);

    const open = stage !== "drop" && stage !== "reading";
    const letter = stage === "letter";
    const current = scores[fixed.length];

    return (
        <div
            ref={root}
            aria-hidden
            className="relative flex h-full flex-col overflow-hidden rounded-2xl border bg-white text-slate-900 shadow-[0_30px_70px_-40px_rgba(20,28,70,0.45)] lg:flex-row"
        >
            <Ease shown={open} still={still} distance={0} className="absolute inset-0 bg-slate-100/80" />
            <Dropzone stage={stage} over={over} still={still} />

            <div ref={desk} className="relative min-h-0 flex-1 overflow-hidden">
                <motion.div style={{ y: pan }} className="absolute inset-x-0 top-0">
                    <div ref={slot} className="mx-auto w-[calc(100%-2rem)] max-w-[35rem] lg:w-[78%]" style={{ marginTop: DESK_GAP }}>
                        <motion.div
                            initial={false}
                            animate={letter ? { x: "-9%", y: 10, rotate: -3, scale: 0.95, opacity: 0.55 } : { x: "0%", y: 0, rotate: 0, scale: 1, opacity: 1 }}
                            transition={still ? { duration: 0 } : { duration: 1.1, ease: SETTLE }}
                        >
                            <motion.div style={{ ...sheet, transformOrigin: "50% 0%" }}>
                                <ResumeSheet fixed={fixed} partRef={(id, el) => { parts.current[id] = el; }} />
                            </motion.div>
                        </motion.div>
                    </div>
                </motion.div>

                {[one, two].map((helper, i) => (
                    <Frame key={i} helper={helper} fixed={fixed} accent={i === 0} />
                ))}

                <motion.div
                    className="absolute inset-x-0 top-0"
                    initial={false}
                    animate={{ y: letter ? 0 : 130, opacity: letter ? 1 : 0 }}
                    transition={still ? { duration: 0 } : letter ? { duration: 1.15, ease: SETTLE, delay: 0.12 } : textOut}
                >
                    <div className="mx-auto w-[calc(100%-2rem)] max-w-[35rem] lg:w-[78%] lg:translate-x-[6%]" style={{ marginTop: DESK_GAP + 10 }}>
                        <LetterPage shown={letter} still={still} />
                    </div>
                </motion.div>
            </div>

            <motion.div
                className="relative grid shrink-0 border-t bg-white p-4 sm:p-5 lg:w-[19.5rem] lg:border-l lg:border-t-0 lg:p-6"
                initial={false}
                animate={{ opacity: open ? 1 : 0, x: open ? 0 : 36 }}
                transition={still ? { duration: 0 } : open ? { duration: 1.1, ease: SETTLE, delay: 0.4 } : fade(0.4)}
            >
                <Ease shown={!letter} still={still} className="[grid-area:1/1]">
                    <ScorePanel score={score} current={open ? current : null} stage={stage} fixed={fixed} pressed={pressed} still={still} buttonRef={button} />
                </Ease>
                <Ease shown={letter} still={still} className="self-center [grid-area:1/1] lg:self-start">
                    <LetterPanel />
                </Ease>
            </motion.div>

            <Pointer cursor={one.cursor} className="text-primary" />
            <Pointer cursor={two.cursor} className="text-slate-900" />
            <Pointer cursor={you} className="text-slate-900" pressed={pressed} />
        </div>
    );
}

/** Eases its contents in and out without removing them. */
function Ease({ shown, still, distance = 14, className, children }: { shown: boolean; still: boolean; distance?: number; className?: string; children?: ReactNode }) {
    return (
        <motion.div
            className={className}
            initial={false}
            animate={{ opacity: shown ? 1 : 0, y: shown ? 0 : distance }}
            transition={still ? { duration: 0 } : shown ? { ...textIn, delay: 0.2 } : textOut}
        >
            {children}
        </motion.div>
    );
}

/** How long the file is read for. */
const READ_SECONDS = 1.9;

/** Same wording as the upload box on the analysis page. */
function Dropzone({ stage, over, still }: { stage: Stage; over: boolean; still: boolean }) {
    const reading = stage === "reading";
    const waiting = stage === "drop";

    return (
        <Ease shown={waiting || reading} still={still} distance={0} className="absolute inset-0 p-3 sm:p-4">
            <div
                className={cn(
                    "relative h-full rounded-xl border-2 border-dashed transition-colors duration-500",
                    over ? "border-primary bg-primary/5" : "border-slate-300"
                )}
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
                    <p className="mt-4 font-heading text-lg font-semibold sm:text-xl">Drag and drop your resume, or browse files</p>
                    <span className="mt-5 inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
                        <UploadCloud className="size-4" />
                        Select file from device
                    </span>
                </div>

                <div className={cn("absolute inset-x-0 top-[calc(40%+4.75rem)] flex flex-col items-center transition-opacity duration-500", reading ? "opacity-100" : "opacity-0")}>
                    <p className="text-sm font-medium">nina-kovacs-resume.pdf</p>
                    <div className="mt-3 h-1 w-44 overflow-hidden rounded-full" style={{ backgroundColor: ACCENT.track }}>
                        <motion.div
                            className="h-full origin-left rounded-full bg-primary"
                            initial={false}
                            animate={{ scaleX: waiting ? 0 : 1 }}
                            transition={reading ? { duration: READ_SECONDS, ease: MELT } : { duration: 0, delay: 0.5 }}
                        />
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">
                        <Melt second={!waiting} delay={0.8} first="Extracting text..." last="Analyzing content..." className="justify-items-center" />
                    </p>
                </div>
            </div>
        </Ease>
    );
}

function ScorePanel({
    score,
    current,
    stage,
    fixed,
    pressed,
    still,
    buttonRef,
}: {
    score: MotionValue<number>;
    /** Null until the resume has been read. */
    current: SampleScore | null;
    stage: Stage;
    fixed: PartId[];
    pressed: boolean;
    still: boolean;
    buttonRef: React.Ref<HTMLSpanElement>;
}) {
    const working = stage === "optimizing" || stage === "optimized" || stage === "letter";

    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center gap-4 lg:flex-col lg:gap-2.5">
                <ScoreGauge value={score} className="size-16 lg:size-24" />
                <p className="text-sm font-medium">
                    <Melt second={(current?.overall ?? 0) >= 80} first="Room to improve" last="Interview-ready profile" className="lg:justify-items-center" />
                </p>
            </div>

            <div className="mt-5 hidden space-y-3 border-t pt-5 lg:block [@media(max-height:46rem)]:lg:hidden">
                {(current?.categories ?? []).map(({ name, score: points, maxScore }, i) => (
                    <div key={name}>
                        <div className="mb-1 flex justify-between gap-2 text-xs">
                            <span className="font-medium">{name}</span>
                            <span className="tabular-nums text-slate-600">
                                {points}/{maxScore}
                            </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: ACCENT.track }}>
                            <motion.div
                                className="h-full origin-left rounded-full bg-primary"
                                initial={still ? false : { scaleX: 0 }}
                                animate={{ scaleX: points / maxScore }}
                                transition={still ? { duration: 0 } : { duration: FILL_SECONDS, ease: SETTLE, delay: working ? 0 : 0.6 + i * 0.09 }}
                            />
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-4 grid lg:mt-auto lg:pt-5">
                <Ease shown={!working} still={still} className="self-center [grid-area:1/1]">
                    <motion.span
                        ref={buttonRef}
                        animate={{ scale: pressed ? 0.95 : 1 }}
                        transition={{ duration: 0.18 }}
                        className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground"
                    >
                        <Wand2 className="size-4" />
                        Optimize
                    </motion.span>
                </Ease>
                <Ease shown={working} still={still} className="[grid-area:1/1]">
                    <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs sm:text-[0.8125rem] lg:grid-cols-1">
                        {FIXES.map(({ id, problem, fixed: done }) => (
                            <li key={id} className="flex items-center gap-2">
                                <Tick on={fixed.includes(id)} />
                                <Melt second={fixed.includes(id)} first={problem} last={done} />
                            </li>
                        ))}
                    </ul>
                </Ease>
            </div>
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

/** The two things the cover letter form asks for before it writes. */
function LetterPanel() {
    return (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-5">
            {[
                ["Job Title", LETTER.jobTitle],
                ["Company Name", LETTER.company],
            ].map(([label, value]) => (
                <div key={label}>
                    <p className="text-xs font-medium lg:text-sm">{label}</p>
                    <p className="mt-1.5 flex h-10 items-center truncate rounded-md border px-3 text-sm">{value}</p>
                </div>
            ))}
            <div className="hidden border-t pt-5 lg:block">
                <p className="text-sm font-medium">From the resume</p>
                <ul className="mt-3 space-y-2 text-[0.8125rem] text-slate-600">
                    {LETTER.facts.map((fact) => (
                        <li key={fact} className="flex gap-2.5">
                            <span className="mt-[0.45rem] size-1 shrink-0 rounded-full bg-primary" />
                            {fact}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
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
        <motion.div style={cursor} className={cn("pointer-events-none absolute left-0 top-0 z-10", className)}>
            <svg
                viewBox="0 0 20 22"
                className={cn("h-[22px] w-5 origin-top-left drop-shadow-[0_2px_3px_rgba(20,28,70,0.35)] transition-transform duration-200", pressed && "scale-90")}
            >
                <path d="M1.5 1.5 L1.5 17 L5.8 13.2 L8.6 19.8 L11.6 18.5 L8.8 12.1 L14.8 12.1 Z" fill="currentColor" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
        </motion.div>
    );
}
