"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SETTLE, textIn, textOut } from "@/components/landing/motion";
import { Melt } from "@/components/landing/reveal";
import { cn } from "@/lib/utils";
import { CONTACT, JOBS, LETTER, NAME, PARTS, SCHOOL, type PartId } from "./sample-resume";

const SHEET = "bg-white text-[#1b2030] shadow-[0_24px_50px_-26px_rgba(20,28,70,0.45)] ring-1 ring-black/[0.08] [container-type:inline-size]";

/**
 * Melts one version of a line into the other, and eases to the new height when
 * they wrap differently, so a shorter line never leaves a gap.
 */
function Rewrite({ done, delay, before, after }: { done: boolean; delay: number; before: ReactNode; after: ReactNode }) {
    const first = useRef<HTMLSpanElement>(null);
    const last = useRef<HTMLSpanElement>(null);
    const [heights, setHeights] = useState<[number, number] | null>(null);

    useEffect(() => {
        const measure = () => setHeights([first.current?.offsetHeight ?? 0, last.current?.offsetHeight ?? 0]);
        const observer = new ResizeObserver(measure);
        observer.observe(first.current!);
        observer.observe(last.current!);
        return () => observer.disconnect();
    }, []);

    return (
        <motion.div initial={false} animate={{ height: heights ? heights[done ? 1 : 0] : "auto" }} transition={{ duration: 0.7, ease: SETTLE, delay }}>
            <Melt
                second={done}
                delay={delay}
                className="items-start"
                first={<span ref={first} className="block">{before}</span>}
                last={<span ref={last} className="block">{after}</span>}
            />
        </motion.div>
    );
}

/** The resume, sized from its own width like a real page. */
export function ResumeSheet({ fixed, partRef }: { fixed: PartId[]; partRef: (id: PartId, el: HTMLElement | null) => void }) {
    const part = (id: PartId, children: ReactNode) => (
        <div ref={(el) => partRef(id, el)} data-part={id}>
            {children}
        </div>
    );
    const swap = (id: PartId, before: ReactNode, after: ReactNode, delay = 0) => (
        <Rewrite done={fixed.includes(id)} delay={delay} before={before} after={after} />
    );
    const skills = (groups: { category: string; skills: string[] }[]) =>
        groups.map((g) => (
            <span key={g.category} className="block">
                {groups.length > 1 && <b className="font-semibold">{g.category}: </b>}
                {g.skills.join(", ")}
            </span>
        ));

    return (
        <div className={cn(SHEET, "rounded-md")}>
            <div className="aspect-[8.5/11] min-h-full px-[7cqw] py-[6.5cqw] text-[3.1cqw] leading-[1.45] max-lg:aspect-auto lg:text-[2.3cqw]">
                <p className="text-center font-heading text-[2.2em] font-bold leading-tight">{NAME}</p>
                <p className="mt-[0.4em] text-center text-[0.86em] text-[#525a70]">{CONTACT.join("  |  ")}</p>

                <Heading>Summary</Heading>
                {part("summary", swap("summary", PARTS.summary.before, PARTS.summary.after))}

                <Heading>Experience</Heading>
                {JOBS.map((job) => (
                    <div key={job.id} className="mt-[0.9em] first-of-type:mt-0">
                        <Row left={`${job.title}, ${job.company}`} right={`${job.startDate} to ${job.current ? "now" : job.endDate}`} />
                        {part(
                            job.id,
                            <ul className="mt-[0.2em] list-disc space-y-[0.15em] pl-[1.3em]">
                                {PARTS[job.id].before.map((line, i) => (
                                    <li key={line}>{swap(job.id, line, PARTS[job.id].after[i], i * 0.07)}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                ))}

                <Heading>Skills</Heading>
                {part("skills", swap("skills", skills(PARTS.skills.before), skills(PARTS.skills.after)))}

                <Heading>Education</Heading>
                <Row left={`${SCHOOL.degree} ${SCHOOL.fieldOfStudy}, ${SCHOOL.institution}`} right={SCHOOL.endDate} />
            </div>
        </div>
    );
}

function Row({ left, right }: { left: string; right: string }) {
    return (
        <p className="flex justify-between gap-2">
            <b className="font-semibold">{left}</b>
            <span className="shrink-0 text-[#525a70]">{right}</span>
        </p>
    );
}

function Heading({ children }: { children: ReactNode }) {
    return (
        <p className="mb-[0.45em] mt-[1.15em] border-b border-[#1b2030]/60 pb-[0.1em] font-heading text-[1.1em] font-semibold">{children}</p>
    );
}

/** The cover letter. Each line follows the one above it. */
export function LetterPage({ shown, still }: { shown: boolean; still: boolean }) {
    let next = 0;
    const line = () => {
        const i = next++;
        return {
            initial: false as const,
            animate: { opacity: shown ? 1 : 0, y: shown ? 0 : 14 },
            transition: still ? { duration: 0 } : shown ? { ...textIn, delay: 0.45 + i * 0.13 } : textOut,
        };
    };

    return (
        <div className={cn(SHEET, "rounded-md")}>
            <div className="px-[9cqw] py-[7cqw] font-serif text-[3.1cqw] leading-[1.55] text-slate-800 lg:min-h-[120cqw] lg:text-[2.55cqw]">
                <motion.p {...line()} className="border-b-2 border-slate-800 pb-[0.6em] text-center text-[1.7em] font-bold uppercase tracking-widest text-slate-900">
                    {NAME}
                </motion.p>
                <motion.p {...line()} className="mt-[1.6em] font-bold text-slate-900">
                    RE: {LETTER.jobTitle} Application
                </motion.p>
                <div className="mt-[1em] space-y-[0.9em]">
                    <motion.p {...line()}>Dear {LETTER.company} team,</motion.p>
                    {LETTER.paragraphs.map((text) => (
                        <motion.p key={text} {...line()}>
                            {text}
                        </motion.p>
                    ))}
                    <motion.p {...line()}>
                        Sincerely,
                        <br />
                        {NAME}
                    </motion.p>
                </div>
            </div>
        </div>
    );
}
