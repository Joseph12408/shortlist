"use client";

import { Check, X } from "lucide-react";
import { MELT } from "./motion";
import { Melt } from "./reveal";
import { ScoreGauge, type SampleScore } from "./score-parts";
import { CardLabel, GlassCard, useGlide, useStage } from "./scroll-stage";

const FIXES = [
    { before: "No numbers in any bullet", after: "Results have real numbers" },
    { before: "“Responsible for” wording", after: "Bullets open with action" },
    { before: "Four vague skills", after: "Ten skills, grouped" },
];

export function OptimizeCards({ weak, strong }: { weak: SampleScore; strong: SampleScore }) {
    const { active } = useStage();
    const on = active >= 1;
    const score = useGlide(on ? strong.overall : weak.overall, { duration: 1.5, ease: MELT, delay: on ? 0.5 : 0 });

    return (
        <>
            <GlassCard delay={0.12} className="bottom-[6%] left-0 hidden w-[13.5rem] lg:block">
                <CardLabel>What changed</CardLabel>
                <ul className="mt-2.5 space-y-2.5 text-xs leading-snug">
                    {FIXES.map((fix, i) => {
                        // Rows follow the line across, one after another.
                        const delay = on ? 0.75 + i * 0.28 : 0;
                        return (
                            <li key={fix.before} className="flex items-center gap-2">
                                <Melt
                                    second={on}
                                    delay={delay}
                                    className="shrink-0"
                                    first={<Dot className="bg-slate-400" icon={X} />}
                                    last={<Dot className="bg-primary" icon={Check} />}
                                />
                                <Melt second={on} delay={delay + 0.05} first={fix.before} last={fix.after} />
                            </li>
                        );
                    })}
                </ul>
            </GlassCard>

            <GlassCard className="left-1/2 top-1/2 flex w-[11.25rem] -translate-x-1/2 -translate-y-1/2 items-center gap-3 lg:left-auto lg:right-2 lg:top-[12%] lg:w-[10.5rem] lg:translate-x-0 lg:translate-y-0 lg:flex-col lg:gap-2.5 lg:p-4 lg:text-center">
                <ScoreGauge value={score} className="size-14 lg:size-24" />
                <div>
                    <p className="whitespace-nowrap text-[0.8125rem] font-medium lg:text-sm">Resume score</p>
                    <p className="mt-0.5 text-[0.6875rem] text-slate-600 lg:text-xs">Up from {weak.overall}</p>
                </div>
            </GlassCard>
        </>
    );
}

function Dot({ className, icon: Icon }: { className: string; icon: typeof Check }) {
    return (
        <span className={`flex size-4 items-center justify-center rounded-full text-white ${className}`}>
            <Icon className="size-2.5" strokeWidth={3.5} />
        </span>
    );
}
