import type { Resume } from "@/types/resume";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/**
 * A sheet of paper that fits its display. Text is sized from the sheet's width,
 * so it scales like a real page. On phones the page is cropped at the bottom
 * instead of shrunk, to keep the text readable.
 */
export function Paper({ className, children }: { className?: string; children: ReactNode }) {
    return (
        <div
            className={cn(
                "relative h-full w-[min(100cqw,30rem)] overflow-hidden rounded-md bg-white text-[#1b2030] shadow-[0_30px_60px_-28px_rgba(20,28,70,0.45)] ring-1 ring-black/[0.08] [container-type:inline-size]",
                "lg:h-auto lg:w-[min(25rem,63cqw,77cqh)] lg:aspect-[8.5/11]",
                className
            )}
        >
            {children}
        </div>
    );
}

const lines = (description: string) =>
    description
        .split("\n")
        .map((l) => l.replace(/^•\s*/, "").trim())
        .filter(Boolean);

/** `mark` returns a highlight for a piece of text, or nothing. */
export function ResumePage({
    resume,
    mark,
    className,
}: {
    resume: Resume;
    mark?: (text: string) => ReactNode;
    className?: string;
}) {
    const { profile } = resume;
    const contact = [profile.location, profile.phone, profile.email, profile.linkedin].filter(Boolean);
    const show = (text: string) => mark?.(text) ?? text;

    return (
        <div className={cn("h-full bg-white px-[7cqw] py-[6.5cqw] text-[3.05cqw] leading-[1.42] lg:text-[2.32cqw]", className)}>
            <p className="text-center font-heading text-[2.3em] font-bold leading-tight">{profile.fullName}</p>
            <p className="mt-[0.4em] text-center text-[0.86em] text-[#525a70]">{contact.join("  |  ")}</p>
            <Heading>Summary</Heading>
            <p>{show(profile.summary)}</p>
            <Heading>Experience</Heading>
            {resume.experience.map((job) => (
                <div key={job.id} className="mt-[0.7em] first-of-type:mt-0">
                    <p className="flex justify-between gap-2">
                        <b className="font-semibold">
                            {job.title}, {job.company}
                        </b>
                        <span className="shrink-0 text-[#525a70]">
                            {job.startDate} to {job.current ? "now" : job.endDate}
                        </span>
                    </p>
                    <ul className="mt-[0.2em] list-disc space-y-[0.15em] pl-[1.3em]">
                        {lines(job.description).map((line) => (
                            <li key={line}>{show(line)}</li>
                        ))}
                    </ul>
                </div>
            ))}
            <Heading>Skills</Heading>
            {resume.skills.map((group) => (
                <p key={group.id}>
                    {resume.skills.length > 1 && <b className="font-semibold">{group.category}: </b>}
                    {show(group.skills.join(", "))}
                </p>
            ))}
            <Heading>Education</Heading>
            {resume.education.map((e) => (
                <p key={e.id} className="flex justify-between gap-2">
                    <span>
                        <b className="font-semibold">
                            {e.degree} {e.fieldOfStudy}
                        </b>
                        , {e.institution}
                    </span>
                    <span className="shrink-0 text-[#525a70]">{e.endDate}</span>
                </p>
            ))}
        </div>
    );
}

function Heading({ children }: { children: ReactNode }) {
    return (
        <p className="mb-[0.4em] mt-[1.05em] border-b border-[#1b2030]/60 pb-[0.1em] font-heading text-[1.1em] font-semibold">
            {children}
        </p>
    );
}
