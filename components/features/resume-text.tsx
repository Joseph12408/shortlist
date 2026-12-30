"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SETTLE } from "@/components/landing/motion";
import { Melt } from "@/components/landing/reveal";
import { CONTACT, JOBS, NAME, PARTS, SCHOOL, type PartId } from "./sample-resume";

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

/** The resume's text, sized from the width of the page it is on. */
export function ResumeText({ fixed, partRef }: { fixed: PartId[]; partRef: (id: PartId, el: HTMLElement | null) => void }) {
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
            <div className="px-[7cqw] py-[6cqw] text-[3.2cqw] leading-[1.45] lg:text-[2.6cqw]">
                <p className="text-center font-heading text-[2.2em] font-bold leading-tight">{NAME}</p>
                <p className="mt-[0.4em] text-center text-[0.86em] text-[#525a70] lg:whitespace-nowrap lg:text-[0.76em]">{CONTACT.join("  |  ")}</p>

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

