import type { Metadata } from "next";
import { FIXES, resumeWith } from "@/components/features/sample-resume";
import { Walkthrough } from "@/components/features/walkthrough";
import "@/components/landing/landing.css";
import { CTASection } from "@/components/landing/cta-section";
import { gradeSample } from "@/components/landing/product-tour";
import { Reveal } from "@/components/landing/reveal";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { Footer } from "@/components/layout/footer";

export const metadata: Metadata = {
    title: "Features | Shortlist",
    description: "See Shortlist's resume score, one-click optimizer and cover letter writer at work on one resume.",
};

export default function FeaturesPage() {
    // The sample graded as drafted, then after each fix, by the real grader.
    const scores = Array.from({ length: FIXES.length + 1 }, (_, n) => gradeSample(resumeWith(FIXES.slice(0, n).map((f) => f.id))));

    return (
        <div className="home-soft flex min-h-screen flex-col font-sans">
            <SmoothScroll />
            <main className="flex-1">
                <Reveal className="mx-auto max-w-3xl px-5 pb-6 pt-14 text-center md:pb-8 md:pt-20">
                    <h1 className="font-heading text-4xl font-bold leading-[1.05] tracking-tight text-balance md:text-6xl">A score, a rewrite and a cover letter</h1>
                    <p className="mx-auto mt-4 max-w-xl text-balance text-base leading-relaxed text-muted-foreground md:mt-6 md:text-xl">
                        Shortlist does all three from one resume. Scroll to see each one at work.
                    </p>
                </Reveal>

                <Walkthrough scores={scores} />

                <CTASection />
            </main>
            <Footer />
        </div>
    );
}
