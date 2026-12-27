"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PixelBackground } from "./pixel-background";

export function Hero() {
    const text = useRef<HTMLParagraphElement>(null);

    return (
        <section className="relative flex min-h-[72svh] items-center justify-center overflow-hidden bg-background px-5 py-16 sm:px-8 lg:min-h-[calc(100svh-4rem)]">
            <PixelBackground quiet={text} />
            {/* Eased in with CSS, so the words never wait for JavaScript. */}
            <div className="hero-in relative z-10 mx-auto flex max-w-5xl flex-col items-center text-center">
                <h1 className="font-heading text-[2.125rem] font-bold leading-[1.1] tracking-tight text-balance text-foreground sm:text-5xl md:text-6xl lg:text-7xl lg:leading-[1.05]">
                    Build resumes that actually{" "}
                    <span className="bg-gradient-to-r from-primary to-indigo-500 bg-clip-text text-transparent">get shortlisted</span>.
                </h1>
                <p ref={text} className="mt-4 max-w-2xl text-base leading-relaxed text-pretty text-foreground/75 md:mt-7 md:text-xl md:leading-relaxed">
                    Stop getting rejected by ATS bots. Create modern, optimized resumes tailored to specific job descriptions in minutes.
                </p>
                <div className="mt-7 md:mt-10">
                    <Button size="lg" className="h-11 px-6 text-[0.9375rem] has-[>svg]:px-6 md:h-12 md:px-8 md:text-base md:has-[>svg]:px-8" asChild>
                        <Link href="/dashboard">
                            Get Started
                            <ArrowRight className="ml-1 h-4 w-4 md:ml-2" />
                        </Link>
                    </Button>
                </div>
            </div>
        </section>
    );
}
