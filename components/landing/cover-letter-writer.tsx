"use client";

import { useMotionValueEvent } from "framer-motion";
import { useCallback, useEffect, useRef } from "react";
import { Paper } from "./resume-paper";
import { letter } from "./sample-data";
import { CardLabel, GlassCard, useStep } from "./scroll-stage";

/** The pen writes the letter across this span, then signs. */
const WRITE = [0.06, 0.8];
const SIGN = [0.83, 0.95];

const span = (p: number, [a, b]: number[]) => Math.min(1, Math.max(0, (p - a) / (b - a)));

export function CoverLetterWriter() {
    const { progress } = useStep();
    const page = useRef<HTMLDivElement>(null);
    const pen = useRef<HTMLDivElement>(null);
    const signature = useRef<HTMLSpanElement>(null);

    /**
     * Writes straight to the DOM: this runs on every scroll frame, and
     * re-rendering a few hundred words each time would stutter.
     */
    const write = useCallback((p: number) => {
        const root = page.current;
        const nib = pen.current;
        const sig = signature.current;
        if (!root || !nib || !sig) return;

        const words = Array.from(root.querySelectorAll<HTMLElement>("[data-word]"));
        const total = words.reduce((n, w) => n + w.textContent!.length + 1, 0);
        const written = span(p, WRITE) * total;

        let seen = 0;
        let tip: { x: number; y: number } | null = null;
        for (const word of words) {
            const length = word.textContent!.length + 1;
            const part = Math.min(1, Math.max(0, (written - seen) / length));
            word.style.clipPath = part === 1 ? "" : `inset(-20% ${(1 - part) * 100}% -20% 0)`;
            // The pen follows the last word that has any ink on it.
            if (part > 0 || !tip) {
                tip = { x: word.offsetLeft + word.offsetWidth * part, y: word.offsetTop + word.offsetHeight * 0.82 };
            }
            seen += length;
        }

        const signed = span(p, SIGN);
        sig.style.clipPath = `inset(-30% ${(1 - signed) * 100}% -30% 0)`;
        if (signed > 0) {
            tip = {
                x: sig.offsetLeft + sig.offsetWidth * signed,
                y: sig.offsetTop + sig.offsetHeight * (0.62 + Math.sin(signed * 26) * 0.16),
            };
        }
        if (tip) nib.style.transform = `translate(${tip.x}px, ${tip.y}px)`;
        nib.style.opacity = p >= 0.99 ? "0" : "1";
    }, []);

    useMotionValueEvent(progress, "change", write);

    // Word positions move when the sheet resizes or the web font arrives.
    useEffect(() => {
        const redraw = () => write(progress.get());
        redraw();
        const observer = new ResizeObserver(redraw);
        if (page.current) observer.observe(page.current);
        document.fonts?.ready.then(redraw);
        return () => observer.disconnect();
    }, [progress, write]);

    return (
        <div className="relative flex h-full items-center justify-center lg:justify-end">
            <Paper>
                <div
                    ref={page}
                    className="relative h-full px-[9cqw] py-[9cqw] text-[3.5cqw] leading-[1.6] lg:text-[2.75cqw]"
                >
                    <p className="font-heading text-[1.7em] font-bold leading-tight">Nina Kovacs</p>
                    <p className="text-[0.85em] text-[#525a70]">Austin, TX  |  nina.kovacs@example.com</p>
                    <div className="mt-[1.6em] space-y-[1em]">
                        {letter.paragraphs.map((text) => (
                            <p key={text}>
                                {text.split(" ").map((word, i) => (
                                    <span key={i}>
                                        <span data-word className="inline-block">
                                            {word}
                                        </span>{" "}
                                    </span>
                                ))}
                            </p>
                        ))}
                    </div>
                    <span
                        ref={signature}
                        className="mt-[0.35em] inline-block text-[2.5em] leading-none text-[#26339c]"
                        style={{ fontFamily: "'Caveat', cursive" }}
                    >
                        Nina Kovacs
                    </span>
                    <div ref={pen} aria-hidden className="absolute left-0 top-0 transition-opacity duration-300 will-change-transform">
                        <Pen />
                    </div>
                </div>
            </Paper>

            <GlassCard from={0.03} className="left-0 top-[9%] hidden w-60 lg:block">
                <CardLabel>
                    {letter.job.title}, {letter.job.company}
                </CardLabel>
                <p className="mt-2.5 text-[0.8125rem] leading-relaxed text-white/80">
                    {letter.job.text.map((part) =>
                        part.key ? (
                            <mark key={part.text} className="rounded bg-[#7f8cff]/25 px-1 py-0.5 text-[#c3c9ff]">
                                {part.text}
                            </mark>
                        ) : (
                            part.text
                        )
                    )}
                </p>
            </GlassCard>

            <GlassCard from={0.3} className="bottom-[8%] left-0 hidden w-60 lg:block">
                <Facts />
            </GlassCard>
            {/* On phones it clears the page before the letter is signed. */}
            <GlassCard from={0.12} to={0.56} className="inset-x-0 bottom-2 mx-auto w-[min(96%,19rem)] motion-reduce:hidden lg:hidden">
                <Facts />
            </GlassCard>
        </div>
    );
}

function Facts() {
    return (
        <>
            <CardLabel>Taken from the resume</CardLabel>
            <ul className="mt-2.5 space-y-2 text-[0.8125rem] leading-snug">
                {letter.facts.map((fact) => (
                    <li key={fact} className="flex gap-2.5">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#7f8cff]" />
                        {fact}
                    </li>
                ))}
            </ul>
        </>
    );
}

/** Fountain pen with its nib at 0,0. */
function Pen() {
    return (
        <svg
            width="92"
            height="92"
            viewBox="0 0 92 92"
            className="absolute bottom-0 left-0 max-w-none drop-shadow-[0_8px_8px_rgba(20,28,70,0.3)]"
            style={{ transform: "translateY(0)" }}
        >
            <g transform="translate(0 92) rotate(-45)">
                <path d="M0 0 L17 -5.5 L20 0 L17 5.5 Z" fill="#c9a24b" />
                <path d="M2 0 H13" stroke="#6b5220" strokeWidth="0.8" />
                <circle cx="13.5" cy="0" r="1.1" fill="#6b5220" />
                <path d="M17 -5.5 L34 -7 V7 L17 5.5 Z" fill="#1a2040" />
                <rect x="34" y="-7.4" width="3" height="14.8" fill="#c9a24b" />
                <path d="M37 -7.4 H106 Q116 -6 116 0 Q116 6 106 7.4 H37 Z" fill="#2f3db0" />
                <path d="M40 -4 H104" stroke="white" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
            </g>
        </svg>
    );
}
