import type { Metadata } from "next";
import Link from "next/link";
import { FIXES, resumeWith } from "@/components/features/sample-resume";
import { Walkthrough } from "@/components/features/walkthrough";
import "@/components/landing/landing.css";
import { gradeSample } from "@/components/landing/product-tour";
import { Reveal } from "@/components/landing/reveal";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
    title: "Features | Shortlist",
    description: "Watch one resume go from upload to score to ready to send, with a cover letter to match.",
};

export default function FeaturesPage() {
    // The sample graded as drafted, then after each fix, by the real grader.
    const scores = Array.from({ length: FIXES.length + 1 }, (_, n) => gradeSample(resumeWith(FIXES.slice(0, n).map((f) => f.id))));

    return (
        <div className="home-soft flex min-h-screen flex-col font-sans">
            <SmoothScroll />
            <main className="flex-1">
                <Reveal className="mx-auto max-w-3xl px-5 pb-8 pt-16 text-center md:pb-14 md:pt-28">
                    <h1 className="font-heading text-4xl font-bold leading-[1.05] tracking-tight text-balance md:text-6xl">See how Shortlist works</h1>
                    <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground md:mt-6 md:text-xl">
                        Follow one resume from upload to ready to send.
                    </p>
                </Reveal>

                <Walkthrough scores={scores} />

                <section className="border-t px-5 py-16 text-center md:py-28">
                    <Reveal>
                        <h2 className="font-heading text-[1.625rem] font-semibold leading-[1.06] tracking-tight text-balance md:text-[3.125rem]">
                            Now try it with yours
                        </h2>
                        <p className="mt-3 text-[0.9375rem] text-muted-foreground md:mt-5 md:text-lg">Your first score is free, and you don&apos;t need a card.</p>
                        <div className="mt-7 flex flex-wrap justify-center gap-3 md:mt-9">
                            <Button size="lg" className="h-12 px-6 text-base" asChild>
                                <Link href="/analysis">Score my resume</Link>
                            </Button>
                            <Button size="lg" variant="outline" className="h-12 px-6 text-base" asChild>
                                <Link href="/pricing">Compare plans</Link>
                            </Button>
                        </div>
                    </Reveal>
                </section>
            </main>
            <Footer />
        </div>
    );
}
