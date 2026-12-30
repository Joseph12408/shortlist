import type { CSSProperties, ReactNode } from "react";
import { SCRIPT } from "@/components/landing/cover-letter-writer";
import { LETTER, NAME } from "./sample-resume";

/**
 * The cover letter, laid out like the builder's own and signed on the right.
 * Words surface one after another with the home page's reveal: the `letter`
 * styles in landing.css, which --i puts in reading order.
 */
export function LetterText({ writing }: { writing: boolean }) {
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
        <div
            data-writing={writing}
            className="letter px-[9cqw] py-[7.5cqw] font-serif text-[3.2cqw] leading-[1.55] text-slate-800 lg:text-[3cqw]"
            // The script waits for the page to land, so the first word needn't.
            style={{ "--letter-delay": "0s" } as CSSProperties}
        >
            <p className="text-center text-[1.75em] font-bold uppercase leading-tight tracking-widest text-slate-900">{words(NAME)}</p>
            <div data-rule className="mt-[1em] h-0.5 origin-left bg-slate-800" style={at(next)} />
            <p className="mt-[1.7em] font-bold text-slate-900">{words(`RE: ${LETTER.jobTitle} Application`)}</p>
            <div className="mt-[1.1em] space-y-[0.95em]">
                <p>{words(`Dear ${LETTER.company} team,`)}</p>
                {LETTER.paragraphs.map((text) => (
                    <p key={text}>{words(text)}</p>
                ))}
            </div>
            <div className="ml-auto mt-[1.5em] w-fit">
                <p>{words("Sincerely,")}</p>
                <p data-signature className="mt-[0.1em] text-[2.3em] leading-tight text-slate-900" style={{ fontFamily: SCRIPT, ...at(next + 6) }}>
                    {NAME}
                </p>
            </div>
        </div>
    );
}
