"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PileBackground } from "./pile-background";

export function Hero() {
    const content = useRef<HTMLDivElement>(null);

    return (
        <section className="relative flex min-h-[calc(100svh-4rem)] items-center justify-center overflow-hidden bg-background px-5 py-20 sm:px-8">
            <PileBackground content={content} />
            {/* Eased in with CSS, so the words never wait for JavaScript. */}
            <div ref={content} className="hero-in relative z-10 flex w-fit max-w-[58rem] flex-col items-center text-center">
                <h1 className="font-heading text-[2.75rem] font-semibold leading-[1.04] tracking-tight text-balance text-foreground sm:text-6xl lg:text-[5.25rem]">
                    Build resumes that actually{" "}
                    <span className="bg-gradient-to-r from-primary to-indigo-500 bg-clip-text text-transparent">get shortlisted</span>.
                </h1>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground text-pretty md:mt-8 md:text-xl md:leading-relaxed">
                    See what&apos;s costing you points, fix it, and tailor your resume to the job in minutes.
                </p>
                <div className="mt-9 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row md:mt-11">
                    <Button size="lg" className="group h-14 w-full px-8 has-[>svg]:px-8 text-base font-semibold shadow-[0_14px_30px_-12px_var(--primary)] sm:w-auto" asChild>
                        <Link href="/analysis">
                            Check my resume free
                            <ArrowRight className="ml-1 h-4 w-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
                        </Link>
                    </Button>
                    <Button size="lg" variant="outline" className="h-14 w-full bg-white px-8 text-base font-semibold sm:w-auto" asChild>
                        <Link href="/builder">Build a resume</Link>
                    </Button>
                </div>
                <p className="mt-5 text-sm text-muted-foreground">Free account. No card needed.</p>
            </div>
        </section>
    );
}
