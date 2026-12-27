"use client";

import type { CSSProperties, ReactNode } from "react";
import { JOB_POST_STAY, WORD_GAP } from "./motion";
import { letter, strongResume } from "./sample-data";
import { CardLabel, GlassCard, PaperLayer, useStage } from "./scroll-stage";

/**
 * Same script stack as the builder's letter template. Those fonts only exist
 * on some computers, so Damion, the nearest web font, covers the rest.
 */
const SCRIPT = '"Brush Script MT", "Segoe Script", "Damion", cursive';

/**
 * The letter, starting from a blank page. Layout follows
 * components/builder/cover-letter/cover-letter-preview.tsx, signed on the right.
 */
export function LetterSheet() {
    const { active } = useStage();
    const writing = active === 2;
    const { profile } = strongResume;

    // Number every word in reading order, so each can wait its turn.
    let next = 0;
    const at = (i: number) => ({ "--i": i }) as CSSProperties;
    const words = (text: string): ReactNode =>
        text.split(" ").map((word, i) => (
            <span key={i}>
                <span data-word style={at(next++)}>
                    {word}
                </span>{" "}
            </span>
        ));

    return (
        <PaperLayer shown={writing}>
            <div
                data-writing={writing}
                className="letter h-full px-[9cqw] py-[8cqw] font-serif text-[2.75cqw] leading-[1.55] text-slate-800 lg:text-[2.6cqw]"
                style={{ "--word-gap": `${WORD_GAP}s` } as CSSProperties}
            >
                <div className="text-center">
                    <p className="text-[2.1em] font-bold uppercase leading-tight tracking-widest text-slate-900">{words(profile.fullName)}</p>
                    <p className="mt-[0.45em] text-[0.86em] text-slate-600">
                        {words([profile.email, profile.phone, profile.location].join("  •  ").replace(/ +/g, " "))}
                    </p>
                </div>
                <div data-rule className="mt-[1.1em] h-0.5 bg-slate-800" style={at(next)} />
                <p className="mt-[1.4em] font-medium text-slate-700">{words(letter.date)}</p>
                <p className="mt-[1em] font-bold text-slate-900">{words(`RE: ${letter.job.title} Application`)}</p>
                <div className="mt-[1em] space-y-[0.85em] text-justify">
                    {letter.paragraphs.map((text) => (
                        <p key={text}>{words(text)}</p>
                    ))}
                </div>
                <div className="ml-auto mt-[1.5em] w-fit">
                    <p>{words("Sincerely,")}</p>
                    <p data-signature className="mt-[0.15em] text-[2.3em] leading-tight text-slate-900" style={{ fontFamily: SCRIPT, ...at(next + 6) }}>
                        {profile.fullName}
                    </p>
                </div>
            </div>
        </PaperLayer>
    );
}

export function LetterCards() {
    return (
        <>
            <GlassCard delay={0.12} className="bottom-[5%] left-0 hidden w-[12.25rem] lg:block">
                <JobPost />
            </GlassCard>
            {/* On phones it takes the middle of the blank page, then makes way for the letter. */}
            <GlassCard
                delay={0.35}
                stay={JOB_POST_STAY}
                className="left-1/2 top-1/2 w-[14.5rem] -translate-x-1/2 -translate-y-1/2 motion-reduce:hidden lg:hidden"
            >
                <JobPost />
            </GlassCard>

            <GlassCard className="right-0 top-[21%] hidden w-[11.25rem] lg:block">
                <CardLabel>Taken from the resume</CardLabel>
                <ul className="mt-2 space-y-1.5 text-xs leading-snug">
                    {letter.facts.map((fact) => (
                        <li key={fact} className="flex gap-2">
                            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary" />
                            {fact}
                        </li>
                    ))}
                </ul>
            </GlassCard>
        </>
    );
}

function JobPost() {
    return (
        <>
            <CardLabel>
                {letter.job.title}, {letter.job.company}
            </CardLabel>
            <p className="mt-1.5 text-[0.6875rem] leading-[1.7] text-slate-700 lg:mt-2 lg:text-xs">
                {letter.job.text.map((part) =>
                    part.key ? (
                        <mark key={part.text} className="rounded bg-primary/15 box-decoration-clone px-1 py-px font-medium text-primary">
                            {part.text}
                        </mark>
                    ) : (
                        part.text
                    )
                )}
            </p>
        </>
    );
}
