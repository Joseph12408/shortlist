"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { animate, motion, useMotionValue } from "framer-motion";
import { Check, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { WhopCheckoutEmbed } from '@whop/checkout/react';
import { useUser } from '@clerk/nextjs';
import {
    WHOP_PLAN_MONTHLY,
    WHOP_PLAN_YEARLY,
    FREE_MONTHLY_UPLOADS,
    FREE_MONTHLY_JOB_SCANS,
    FREE_MONTHLY_EXPORTS,
    FREE_TEMPLATES,
    FREE_VISIBLE_ISSUES,
    PRO_TEMPLATES,
    PRO_PRICE_MONTHLY,
    PRO_PRICE_YEARLY,
    YEARLY_SAVING_PERCENT,
} from '@/lib/tiers';
import { SETTLE } from "./motion";
import { Melt, Reveal } from "./reveal";
import { useWhole } from "./score-parts";
import "./landing.css";

type Billing = "monthly" | "annual";

const FREE_LIST = [
    `Resume score with your top ${FREE_VISIBLE_ISSUES} fixes`,
    `${FREE_MONTHLY_UPLOADS} resume analyses per month`,
    `${FREE_MONTHLY_JOB_SCANS} job description scans per month`,
    `Resume builder with ${FREE_TEMPLATES.length} templates`,
    `${FREE_MONTHLY_EXPORTS} watermarked PDF exports per month`,
];

const PRO_LIST = [
    "Every issue, with how to fix it",
    "AI resume rewrites",
    "AI cover letters",
    "Unlimited analyses and job description scans",
    `All ${FREE_TEMPLATES.length + PRO_TEMPLATES.length} templates`,
    "Unlimited PDF and DOCX exports, no watermark",
];

function PlanList({ items }: { items: string[] }) {
    return (
        <ul className="mt-7 flex-1 space-y-3 text-[0.9375rem]">
            {items.map((item) => (
                <li key={item} className="flex gap-3">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-primary" />
                    <span>{item}</span>
                </li>
            ))}
        </ul>
    );
}

/** Rolls to the new price instead of swapping it. */
function RollingPrice({ price }: { price: number }) {
    const value = useMotionValue(price);
    useEffect(() => {
        const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const controls = animate(value, price, { duration: instant ? 0 : 0.8, ease: SETTLE });
        return () => controls.stop();
    }, [value, price]);
    return <span aria-hidden>${useWhole(value)}</span>;
}

export function Pricing() {
    const { user } = useUser();
    const [billing, setBilling] = useState<Billing>("monthly");
    const [checkoutPlan, setCheckoutPlan] = useState<string | null>(null);
    const annual = billing === "annual";

    // Prevent scrolling when checkout is open
    useEffect(() => {
        if (checkoutPlan) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [checkoutPlan]);
    return (
        <section id="pricing" className="home-soft scroll-mt-16 border-t px-5 py-20 sm:px-6 md:py-28">
            <div className="mx-auto max-w-4xl">
                <Reveal className="mx-auto max-w-2xl text-center">
                    <h2 className="font-heading text-4xl font-semibold leading-[1.06] tracking-tight text-balance md:text-[3.125rem]">
                        Simple, honest pricing
                    </h2>
                    <p className="mt-5 text-lg text-muted-foreground">
                        Start for free, upgrade when you&apos;re ready to get serious.
                    </p>
                </Reveal>

                <Reveal delay={0.1}>
                <div
                    role="group"
                    aria-label="Billing period"
                    className="mx-auto mt-10 flex w-fit rounded-full border bg-white p-1 shadow-sm"
                >
                    {(["monthly", "annual"] as const).map((option) => {
                        const selected = billing === option;
                        return (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => setBilling(option)}
                                className={cn(
                                    "relative flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors duration-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                                    selected ? "text-white" : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                {selected && (
                                    <motion.span
                                        layoutId="billing-pill"
                                        className="absolute inset-0 rounded-full bg-primary"
                                        transition={{ type: "spring", visualDuration: 0.5, bounce: 0.18 }}
                                    />
                                )}
                                <span className="relative">{option === "monthly" ? "Monthly" : "Annual"}</span>
                                {option === "annual" && (
                                    <span
                                        className={cn(
                                            "relative rounded-full px-2 py-0.5 text-xs font-semibold transition-colors duration-500",
                                            selected ? "bg-white/20 text-white" : "bg-primary/10 text-primary"
                                        )}
                                    >
                                        Save {YEARLY_SAVING_PERCENT}%
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                </Reveal>

                <Reveal delay={0.2} className="mt-12 grid gap-6 md:grid-cols-2">
                    <div className="flex flex-col rounded-2xl border bg-white p-7 md:p-8">
                        <h3 className="font-heading text-2xl font-bold">Free</h3>
                        <p className="mt-1 text-muted-foreground">Check where your resume stands.</p>
                        <p className="mt-6 flex items-baseline gap-1.5">
                            <span className="font-heading text-5xl font-bold tracking-tight">$0</span>
                            <span className="text-muted-foreground">/mo</span>
                        </p>
                        <p className="mt-2 text-sm text-muted-foreground">No card required</p>
                        <PlanList items={FREE_LIST} />
                        <Button className="mt-8 h-12 w-full text-base" variant="outline" asChild>
                            <Link href="/builder">Get Started</Link>
                        </Button>
                    </div>

                    <div className="flex flex-col rounded-2xl border border-primary bg-primary/5 p-7 shadow-lg md:p-8">
                        <h3 className="font-heading text-2xl font-bold text-primary">Pro</h3>
                        <p className="mt-1 text-muted-foreground">Everything you need while you&apos;re applying.</p>
                        <p className="mt-6 flex items-baseline gap-1.5" aria-live="polite">
                            <span className="font-heading text-5xl font-bold tracking-tight tabular-nums">
                                <RollingPrice price={annual ? PRO_PRICE_YEARLY / 12 : PRO_PRICE_MONTHLY} />
                                <span className="sr-only">${annual ? PRO_PRICE_YEARLY / 12 : PRO_PRICE_MONTHLY}</span>
                            </span>
                            <span className="text-muted-foreground">/mo</span>
                        </p>
                        <p className="mt-2 text-sm text-muted-foreground">
                            <Melt
                                second={annual}
                                first={`Billed monthly, or $${PRO_PRICE_YEARLY / 12}/mo billed yearly`}
                                last={`Billed $${PRO_PRICE_YEARLY} a year`}
                            />
                        </p>
                        <PlanList items={PRO_LIST} />
                        <Button
                            className="mt-8 h-12 w-full text-base"
                            onClick={() => setCheckoutPlan(annual ? WHOP_PLAN_YEARLY : WHOP_PLAN_MONTHLY)}
                        >
                            <Melt second={annual} first="Get Pro Monthly" last="Get Pro Annual" className="justify-items-center" />
                        </Button>
                    </div>
                </Reveal>
            </div>

            {/* Full-Screen Checkout Overlay — centered layout */}
            {checkoutPlan && (
                <div className="fixed inset-0 z-[99999] w-screen h-screen overflow-y-auto" style={{ backgroundColor: '#F4F4F5' }}>
                    {/* Top bar with back button */}
                    <div className="sticky top-0 z-10 flex items-center h-14 px-4 md:px-8" style={{ backgroundColor: '#F4F4F5', borderBottom: '1px solid #E4E4E7' }}>
                        <button 
                            onClick={() => setCheckoutPlan(null)} 
                            className="flex items-center gap-2 text-sm font-medium rounded-lg px-3 py-2 transition-colors"
                            style={{ color: '#71717A', backgroundColor: 'transparent' }}
                            onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#E4E4E7'; e.currentTarget.style.color = '#18181B'; }}
                            onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#71717A'; }}
                        >
                            <X className="w-4 h-4" />
                            Back to Plans
                        </button>
                    </div>

                    {/* Centered Checkout Form */}
                    <div className="w-full max-w-4xl mx-auto px-4 py-8 md:py-12">
                        <WhopCheckoutEmbed 
                            planId={checkoutPlan} 
                            theme="light"
                            fallback={
                                <div className="flex flex-col items-center justify-center py-32 rounded-xl" style={{ backgroundColor: '#FFFFFF', border: '1px solid #E4E4E7' }}>
                                    <Loader2 className="w-10 h-10 animate-spin mb-4" style={{ color: '#A1A1AA' }} />
                                    <p className="font-medium animate-pulse" style={{ color: '#71717A' }}>Loading secure checkout...</p>
                                </div>
                            }
                            onComplete={(planId, receiptId) => {
                                console.log("Checkout complete", planId, receiptId);
                                window.location.href = "/checkout/success";
                            }}
                            prefill={{ email: user?.primaryEmailAddress?.emailAddress }}
                        />
                    </div>
                </div>
            )}
        </section>
    );
}
