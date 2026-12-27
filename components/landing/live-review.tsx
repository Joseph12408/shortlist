"use client";

import { FILL_SECONDS, MELT, SETTLE, cssCurve } from "./motion";
import { CategoryBar, ScoreGauge, type SampleScore } from "./score-parts";
import { CardLabel, GlassCard, useGlide, useStage } from "./scroll-stage";

/** What the grader reports for the weak sample, and the lines each finding is about. */
export const FINDINGS = [
    {
        title: "Weak wording",
        text: "“Responsible for” says what the job was, not what you did.",
        lines: ["Responsible for the payments service"],
    },
    {
        title: "No numbers",
        text: "Say how many, how much or how fast.",
        lines: ["Worked on improving API performance", "Helped the team move to Kubernetes", "Fixed bugs and wrote tests"],
    },
    {
        title: "Skills section is thin",
        text: "Add your real tools and languages.",
        lines: ["Python, JavaScript, SQL, Teamwork"],
    },
];

export function ReviewCards({ score }: { score: SampleScore }) {
    const { started: on, still } = useStage();
    const overall = useGlide(on ? score.overall : 0, { duration: FILL_SECONDS, ease: SETTLE, delay: on ? 0.45 : 0 });

    return (
        <>
            <GlassCard delay={0.12} className="bottom-[4%] left-0 hidden w-[12.75rem] lg:block">
                <CardLabel>Fix these first</CardLabel>
                <ul className="mt-2.5 space-y-2.5">
                    {FINDINGS.map((f, i) => {
                        const delay = on ? 0.6 + i * 0.28 : 0;
                        return (
                            <li
                                key={f.title}
                                className="flex gap-2"
                                style={{
                                    opacity: on ? 1 : 0,
                                    transform: on ? "none" : "translateY(10px)",
                                    transition: still ? "none" : `opacity 0.7s ${cssCurve(MELT)} ${delay}s, transform 0.9s ${cssCurve(SETTLE)} ${delay}s`,
                                }}
                            >
                                <span className="mt-[0.3rem] size-1.5 shrink-0 rounded-full bg-primary" />
                                <span className="text-[0.6875rem] leading-snug text-slate-600">
                                    <b className="block text-xs font-semibold text-slate-900">{f.title}</b>
                                    {f.text}
                                </span>
                            </li>
                        );
                    })}
                </ul>
            </GlassCard>

            <GlassCard className="inset-x-0 -bottom-6 mx-auto w-[15rem] sm:w-[18rem] lg:inset-x-auto lg:bottom-auto lg:right-0 lg:top-[8%] lg:w-[13.25rem] lg:p-4">
                <div className="flex items-center gap-3 lg:flex-col lg:gap-2">
                    <ScoreGauge value={overall} className="size-14 lg:size-24" />
                    <p className="text-[0.8125rem] font-medium lg:text-sm">Room to improve</p>
                </div>
                <div className="mt-2.5 space-y-1.5 border-t border-slate-900/10 pt-2.5 lg:mt-3 lg:space-y-2.5 lg:pt-3">
                    {score.categories.map((c, i) => (
                        <CategoryBar key={c.name} category={c} index={i} on={on} />
                    ))}
                </div>
            </GlassCard>
        </>
    );
}
