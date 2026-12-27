"use client";

import { useMotionValueEvent } from "framer-motion";
import { useCallback, useEffect, useRef } from "react";
import { Paper } from "./resume-paper";
import { letter, strongResume } from "./sample-data";
import { CardLabel, GlassCard, usePlay } from "./scroll-stage";

const WRITE_SECONDS = 2.2;
const SIGN_SECONDS = 0.5;

/** Same script stack as the builder's letter template, with a web font for devices that lack those. */
const SCRIPT = '"Brush Script MT", "Segoe Script", "Caveat", cursive';

/** Splits text so it can be written word by word. */
function Words({ children }: { children: string }) {
    return children.split(" ").map((word, i) => (
        <span key={i}>
            <span data-word className="inline-block">
                {word}
            </span>{" "}
        </span>
    ));
}

export function CoverLetterWriter() {
    const page = useRef<HTMLDivElement>(null);
    const signature = useRef<HTMLParagraphElement>(null);
    const signedName = useRef<HTMLParagraphElement>(null);

    const writing = usePlay({ duration: WRITE_SECONDS, delay: 0.3, ease: "linear" });
    const signing = usePlay({ duration: SIGN_SECONDS, delay: 0.3 + WRITE_SECONDS + 0.1, ease: "easeInOut" });

    /**
     * Writes straight to the DOM: this runs every frame, and re-rendering a
     * couple of hundred words each time would stutter.
     */
    const write = useCallback((p: number) => {
        const words = Array.from(page.current?.querySelectorAll<HTMLElement>("[data-word]") ?? []);
        const total = words.reduce((n, w) => n + w.textContent!.length, 0);
        let left = p * total;
        for (const word of words) {
            const length = word.textContent!.length;
            const part = Math.min(1, Math.max(0, left / length));
            word.style.clipPath = part === 1 ? "" : `inset(-20% ${(1 - part) * 100}% -20% 0)`;
            left -= length;
        }
    }, []);

    const sign = useCallback((p: number) => {
        if (signature.current) signature.current.style.clipPath = p === 1 ? "" : `inset(-30% ${(1 - p) * 100}% -30% 0)`;
        if (signedName.current) signedName.current.style.opacity = p === 1 ? "1" : "0";
    }, []);

    useMotionValueEvent(writing, "change", write);
    useMotionValueEvent(signing, "change", sign);
    useEffect(() => {
        write(writing.get());
        sign(signing.get());
    }, [write, sign, writing, signing]);

    const { profile } = strongResume;

    return (
        <div className="relative flex h-full items-center justify-center">
            <Paper>
                {/* Follows components/builder/cover-letter/cover-letter-preview.tsx,
                    with the signature moved to the right. */}
                <div
                    ref={page}
                    className="h-full px-[9cqw] py-[8cqw] font-serif text-[3.05cqw] leading-[1.55] text-slate-800 lg:text-[2.6cqw]"
                >
                    <div className="border-b-2 border-slate-800 pb-[1.1em] text-center">
                        <p className="text-[2.1em] font-bold uppercase leading-tight tracking-widest text-slate-900">
                            {profile.fullName}
                        </p>
                        <p className="mt-[0.45em] text-[0.86em] text-slate-600">
                            {[profile.email, profile.phone, profile.location].join("  •  ")}
                        </p>
                    </div>
                    <p className="mt-[1.4em] font-medium text-slate-700">
                        <Words>{letter.date}</Words>
                    </p>
                    <p className="mt-[1em] font-bold text-slate-900">
                        <Words>{`RE: ${letter.job.title} Application`}</Words>
                    </p>
                    <div className="mt-[1em] space-y-[0.85em] text-justify">
                        {letter.paragraphs.map((text) => (
                            <p key={text}>
                                <Words>{text}</Words>
                            </p>
                        ))}
                    </div>
                    <div className="ml-auto mt-[1.5em] w-fit">
                        <p>
                            <Words>Sincerely,</Words>
                        </p>
                        <p ref={signature} className="mt-[0.15em] text-[2.1em] leading-tight text-slate-900" style={{ fontFamily: SCRIPT }}>
                            {profile.fullName}
                        </p>
                        <p ref={signedName} className="font-bold text-slate-900 transition-opacity duration-200">
                            {profile.fullName}
                        </p>
                    </div>
                </div>
            </Paper>

            <GlassCard className="inset-x-0 bottom-3 mx-auto w-[min(94%,19rem)] lg:inset-x-auto lg:bottom-[5%] lg:left-0 lg:w-[12.25rem]">
                <CardLabel>
                    {letter.job.title}, {letter.job.company}
                </CardLabel>
                <p className="mt-2 text-xs leading-[1.7] text-white/90">
                    {letter.job.text.map((part) =>
                        part.key ? (
                            <mark key={part.text} className="rounded bg-[#5b7cff]/45 box-decoration-clone px-1 py-px text-white">
                                {part.text}
                            </mark>
                        ) : (
                            part.text
                        )
                    )}
                </p>
            </GlassCard>

            <GlassCard delay={0.06} className="right-0 top-[21%] hidden w-[11.25rem] lg:block">
                <CardLabel>Taken from the resume</CardLabel>
                <ul className="mt-2 space-y-1.5 text-xs leading-snug">
                    {letter.facts.map((fact) => (
                        <li key={fact} className="flex gap-2">
                            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[#8fa5ff]" />
                            {fact}
                        </li>
                    ))}
                </ul>
            </GlassCard>
        </div>
    );
}
