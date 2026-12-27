"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";
import { FREE_TEMPLATES, FREE_VISIBLE_ISSUES } from "@/lib/tiers";

/** Privacy and refund answers must stay in step with /privacy and /terms. */
const FAQS = [
    {
        q: "What is an ATS?",
        a: "An applicant tracking system is the software employers use to collect, search and sort job applications.",
    },
    {
        q: "Do ATS automatically reject resumes?",
        a: "Usually not because of formatting. Some employers do set screening questions or match rules. Clear wording and the right keywords help both the software and the person reading.",
    },
    {
        q: "What is a good resume score?",
        a: "On Shortlist, aim for 85 or more. Scores from different checkers aren't comparable, and no score guarantees an interview.",
    },
    {
        q: "Is it really free?",
        a: `Yes. You get your resume score with the top ${FREE_VISIBLE_ISSUES} fixes, the resume builder with ${FREE_TEMPLATES.length} templates, and a monthly allowance of analyses, job description scans and watermarked PDFs. The exact limits are in the pricing section above, and you don't need a card.`,
    },
    {
        q: "Will the AI make things up?",
        a: "It's instructed to work only from what you give it, and never to invent numbers or skills. AI can still make mistakes, so read every line before you send it.",
    },
    {
        q: "Is my resume private?",
        a: "We don't sell your data or use your resume to train our own models. Google or OpenAI processes the text to read and rewrite it. You can delete your resumes and cover letters at any time.",
    },
    {
        q: "Can I get a refund?",
        a: "Pro is billed in advance, and payments are non-refundable except where the law requires it. Try the free plan first to see if Shortlist works for you.",
    },
];

export function Faq() {
    const [open, setOpen] = useState<number | null>(0);
    const id = useId();

    return (
        <section id="faq" className="scroll-mt-16 border-t px-5 py-14 sm:px-8 md:py-28 lg:px-10">
            <div className="mx-auto grid max-w-[1120px] gap-6 md:gap-10 lg:grid-cols-12">
                <Reveal className="lg:col-span-5">
                    <h2 className="font-heading text-[1.625rem] font-semibold leading-[1.06] tracking-tight text-balance md:text-[3.125rem]">
                        Questions, answered
                    </h2>
                    <p className="mt-2.5 max-w-sm text-[0.9375rem] md:mt-5 md:text-lg text-muted-foreground">
                        Still stuck?{" "}
                        <Link href="/contact" className="font-medium text-primary underline-offset-4 hover:underline">
                            Send us a message
                        </Link>
                        .
                    </p>
                </Reveal>
                <Reveal delay={0.12} className="border-t lg:col-span-7">
                    {FAQS.map((faq, i) => {
                        const isOpen = open === i;
                        return (
                            <div key={faq.q} className="border-b">
                                <h3>
                                    <button
                                        type="button"
                                        id={`${id}-q${i}`}
                                        aria-expanded={isOpen}
                                        aria-controls={`${id}-a${i}`}
                                        onClick={() => setOpen(isOpen ? null : i)}
                                        className="flex min-h-13 w-full items-center justify-between gap-5 rounded py-3.5 text-left text-[0.9375rem] md:min-h-16 md:py-4 md:text-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                    >
                                        {faq.q}
                                        <Plus
                                            aria-hidden
                                            className={cn(
                                                "h-4 w-4 shrink-0 text-primary md:h-5 md:w-5 transition-transform duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                                                isOpen && "rotate-45"
                                            )}
                                        />
                                    </button>
                                </h3>
                                {/* Closed answers stay in the page so search engines can read them. */}
                                <div
                                    id={`${id}-a${i}`}
                                    role="region"
                                    aria-labelledby={`${id}-q${i}`}
                                    aria-hidden={!isOpen}
                                    className={cn(
                                        "grid transition-[grid-template-rows,opacity] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                                        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                                    )}
                                >
                                    <p className="overflow-hidden text-sm text-muted-foreground md:text-base">
                                        <span className="block max-w-prose pb-5 leading-relaxed">{faq.a}</span>
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </Reveal>
            </div>
        </section>
    );
}
