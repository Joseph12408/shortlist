"use client";

import { motion, motionValue, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import { SCRIPT } from "@/components/landing/cover-letter-writer";
import { MELT } from "@/components/landing/motion";
import type { Take } from "./director";
import "./laser.css";
import { LETTER, NAME } from "./sample-resume";

/** Seconds the laser takes from the name to the end of the signature. */
const WRITE_SECONDS = 6.5;

export interface LaserLetterHandle {
    /** Burns the letter in, word by word. */
    write: (take: Take) => Promise<void>;
    clear: () => void;
}

/** One straight run of the beam: a line of words, the rule, or the signature. */
interface Run {
    from: number;
    to: number;
    y: number;
    height: number;
    /** How long it takes next to the others, in pixels of ordinary text. */
    weight: number;
    words: { el: HTMLElement; middle: number }[];
    kind: "words" | "rule" | "signature";
}

/** Time to hop to the next line, in the same pixels. */
const HOP = 46;

/** The cover letter, laid out like the builder's own and signed on the right. */
export function LaserLetter({ ref, still }: { ref: Ref<LaserLetterHandle>; still: boolean }) {
    const view = useRef<HTMLDivElement>(null);
    const page = useRef<HTMLDivElement>(null);
    const rule = useRef<HTMLDivElement>(null);
    const signature = useRef<HTMLParagraphElement>(null);
    const pan = useMotionValue(0);
    const beam = { x: useMotionValue(0), y: useMotionValue(0), height: useMotionValue(16), opacity: useMotionValue(0) };

    const drawRule = (q: number) => rule.current!.style.setProperty("transform", `scaleX(${q})`);
    const sign = (q: number) => signature.current!.style.setProperty("clip-path", `inset(-40% ${(1 - q) * 110 - 10}% -40% -10%)`);

    useImperativeHandle(ref, () => ({
        clear() {
            beam.opacity.jump(0);
            pan.jump(0);
            page.current!.querySelectorAll("[data-lit]").forEach((el) => el.removeAttribute("data-lit"));
            drawRule(0);
            sign(0);
        },

        async write(take) {
            const runs = findRuns(page.current!, rule.current!, signature.current!);
            const total = runs.reduce((sum, r) => sum + r.weight + HOP, 0);
            const progress = motionValue(0);
            let at = 0;
            let start = 0;

            const stop = take.loop(() => {
                const distance = progress.get() * total;
                // Finish every line the beam has already left.
                while (at < runs.length - 1 && distance >= start + runs[at].weight + HOP) {
                    finish(runs[at]);
                    start += runs[at].weight + HOP;
                    at++;
                }
                const run = runs[at];
                const q = Math.min(1, (distance - start) / run.weight);
                const next = runs[at + 1];
                const hop = next ? Math.max(0, (distance - start - run.weight) / HOP) : 0;
                const x = run.from + (run.to - run.from) * q;

                if (run.kind === "rule") drawRule(q);
                else if (run.kind === "signature") sign(q);
                else run.words.forEach((w) => w.middle <= x && w.el.setAttribute("data-lit", ""));

                // Gliding to the start of the next line, or tracing the signature's loops.
                const swing = run.kind === "signature" ? Math.sin(q * Math.PI * 9) * run.height * 0.2 : 0;
                const y = run.y + swing;
                beam.x.set(x + (next ? (next.from - x) * hop : 0));
                beam.y.set(y + (next ? (next.y - y) * hop : 0));
                beam.height.set(run.kind === "words" ? run.height : 12);

                // Keeps the line being written in view on screens too short for the letter.
                const lowest = Math.min(0, view.current!.clientHeight - page.current!.offsetHeight);
                const target = Math.max(lowest, Math.min(0, view.current!.clientHeight * 0.6 - y));
                pan.set(pan.get() + (target - pan.get()) * 0.08);
            });

            take.to(beam.opacity, 1, { duration: 0.35, ease: MELT });
            await take.to(progress, 1, { duration: WRITE_SECONDS, ease: [0.3, 0.12, 0.6, 0.9] });
            runs.forEach(finish);
            await take.to(beam.opacity, 0, { duration: 0.5, ease: MELT });
            stop();
        },
    }));

    const finish = (run: Run) => {
        if (run.kind === "rule") drawRule(1);
        else if (run.kind === "signature") sign(1);
        else run.words.forEach((w) => w.el.setAttribute("data-lit", ""));
    };

    const words = (text: string): ReactNode =>
        text.split(" ").map((word, i) => (
            <span key={i}>
                <span data-word data-lit={still ? "" : undefined} className="inline-block">
                    {word}
                </span>{" "}
            </span>
        ));

    return (
        <div ref={view} className="laser-letter relative h-full overflow-hidden">
            <motion.div ref={page} style={{ y: pan }} className="relative px-[9cqw] py-[7.5cqw] font-serif text-[3.2cqw] leading-[1.55] text-slate-800 lg:text-[3cqw]">
                <p className="text-center text-[1.75em] font-bold uppercase leading-tight tracking-widest text-slate-900">{words(NAME)}</p>
                <div ref={rule} className="mt-[1em] h-0.5 origin-left bg-slate-800" style={{ transform: still ? undefined : "scaleX(0)" }} />
                <p className="mt-[1.7em] font-bold text-slate-900">{words(`RE: ${LETTER.jobTitle} Application`)}</p>
                <div className="mt-[1.1em] space-y-[0.95em]">
                    <p>{words(`Dear ${LETTER.company} team,`)}</p>
                    {LETTER.paragraphs.map((text) => (
                        <p key={text}>{words(text)}</p>
                    ))}
                </div>
                <div className="ml-auto mt-[1.5em] w-fit">
                    <p>{words("Sincerely,")}</p>
                    <p
                        ref={signature}
                        className="mt-[0.1em] text-[2.3em] leading-tight text-slate-900"
                        style={{ fontFamily: SCRIPT, clipPath: still ? undefined : "inset(-40% 100% -40% -10%)" }}
                    >
                        {NAME}
                    </p>
                </div>
                <Beam {...beam} />
            </motion.div>
        </div>
    );
}

/** A thin ray from above the page down to a bright spot on the current word. */
function Beam({ x, y, height, opacity }: { x: MotionValue<number>; y: MotionValue<number>; height: MotionValue<number>; opacity: MotionValue<number> }) {
    const top = useTransform([y, height], ([y, h]: number[]) => y - h / 2);
    // The ray leans, as if the laser sat above the top right of the page.
    const length = useTransform(y, (y) => (y + 40) * 1.06);
    const lift = useTransform(length, (l) => -l);

    return (
        <motion.div style={{ opacity }} className="pointer-events-none absolute inset-0" aria-hidden>
            <motion.div style={{ x, y }} className="absolute left-0 top-0">
                <motion.div
                    style={{ height: length, y: lift, rotate: 19, transformOrigin: "50% 100%" }}
                    className="absolute -left-px top-0 w-[1.5px] bg-gradient-to-b from-primary/0 via-primary/25 to-primary/80"
                />
                <div className="absolute -left-7 -top-7 size-14 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--primary)_38%,transparent),transparent_68%)]" />
            </motion.div>
            <motion.div
                style={{ x, y: top, height }}
                className="absolute -left-px top-0 w-[3px] rounded-full bg-white shadow-[0_0_0_1px_var(--primary),0_0_10px_2px_var(--primary)]"
            />
        </motion.div>
    );
}

/** Every line on the page in reading order, with where its words sit. */
function findRuns(page: HTMLElement, rule: HTMLElement, signature: HTMLElement): Run[] {
    const origin = page.getBoundingClientRect();
    const runs: Run[] = [];
    let line: Run | undefined;

    page.querySelectorAll<HTMLElement>("[data-word]").forEach((el) => {
        const box = el.getBoundingClientRect();
        const left = box.left - origin.left;
        const right = box.right - origin.left;
        const y = (box.top + box.bottom) / 2 - origin.top;
        if (!line || Math.abs(line.y - y) > box.height / 2) {
            line = { from: left, to: right, y, height: box.height, weight: 0, words: [], kind: "words" };
            runs.push(line);
        }
        line.to = right;
        line.words.push({ el, middle: (left + right) / 2 });
    });
    runs.forEach((r) => (r.weight = r.to - r.from));

    const straight = (el: HTMLElement, kind: Run["kind"], pace: number): Run => ({
        from: el.offsetLeft,
        to: el.offsetLeft + el.offsetWidth,
        y: el.offsetTop + el.offsetHeight / 2,
        height: el.offsetHeight,
        weight: el.offsetWidth * pace,
        words: [],
        kind,
    });
    // The rule sits right under the name; the signature closes the letter.
    runs.splice(1, 0, straight(rule, "rule", 0.5));
    runs.push(straight(signature, "signature", 3.2));
    return runs;
}
