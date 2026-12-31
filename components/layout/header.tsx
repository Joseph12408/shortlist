"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, Sparkles, UserCircle, Crown, LayoutDashboard, FileText, BarChart3, Settings } from "lucide-react";
import { SignInButton, SignUpButton, SignedIn, SignedOut, UserButton } from '@clerk/nextjs'
import { useState } from "react";
import { useFeatureAccess } from "@/hooks/use-feature-access";
import { track } from "@/lib/analytics";

/**
 * Pro users see a small "Pro" tag next to their account; free users see
 * Upgrade. Nothing else about the plan is shown: limits are on the pricing
 * page, and free users are told only when they hit one.
 */
function PlanBadge() {
    const { isPro } = useFeatureAccess();

    if (isPro) {
        return (
            <span className="hidden md:inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                <Crown className="w-3 h-3" />
                Pro
            </span>
        );
    }

    return (
        <Button
            asChild
            variant="outline"
            size="sm"
            className="hidden md:flex gap-2 border-amber-500/50 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
        >
            <Link href="/pricing" onClick={() => track("upgrade_clicked", { from: "header" })}>
                <Crown className="w-4 h-4" />
                Upgrade
            </Link>
        </Button>
    );
}

/** Mobile menu row: "Pro" tag for Pro users, Upgrade for free users. */
function MobilePlanRow({ onNavigate }: { onNavigate: () => void }) {
    const { isPro } = useFeatureAccess();

    if (isPro) {
        return (
            <div className="flex items-center justify-center gap-2 min-h-11 rounded-lg border border-amber-500/40 bg-amber-50 text-sm font-semibold text-amber-700">
                <Crown className="w-4 h-4" />
                Pro
            </div>
        );
    }

    return (
        <Button asChild variant="outline" className="w-full gap-2 justify-center">
            <Link
                href="/pricing"
                onClick={() => {
                    track("upgrade_clicked", { from: "mobile_menu" });
                    onNavigate();
                }}
            >
                <Crown className="w-4 h-4 text-amber-500" />
                Upgrade to Pro
            </Link>
        </Button>
    );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <Link href={href} className="whitespace-nowrap text-muted-foreground hover:text-foreground transition-colors">
            {children}
        </Link>
    );
}

export function Header() {
    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            {/* Three zones: logo, links centred on the page, account. The row is
                capped and centred so the logo lines up with the page content. */}
            <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between px-5 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-10">
                <Link href="/" className="flex items-center gap-2 justify-self-start">
                    <img src="/logo.svg" alt="Shortlist Logo" className="h-6 w-6 text-primary" />
                    <span className="font-heading text-xl font-bold tracking-tight text-foreground">
                        Shortlist
                    </span>
                </Link>

                <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium">
                    {/* Links shown ONLY when signed OUT */}
                    <SignedOut>
                        <NavLink href="/features">Features</NavLink>
                        <NavLink href="/pricing">Pricing</NavLink>
                        <NavLink href="/#faq">FAQ</NavLink>
                        <NavLink href="/contact">Contact</NavLink>
                    </SignedOut>

                    {/* Links shown ONLY when signed IN */}
                    <SignedIn>
                        <NavLink href="/dashboard">Dashboard</NavLink>
                        <NavLink href="/analysis">AI Review</NavLink>
                        <NavLink href="/pricing">Pricing</NavLink>
                        <NavLink href="/contact">Contact</NavLink>
                    </SignedIn>
                </nav>

                <div className="hidden md:flex items-center gap-2 justify-self-end">
                    <SignedOut>
                        <SignInButton mode="modal" forceRedirectUrl="/dashboard">
                            <Button variant="ghost" size="sm">
                                Log in
                            </Button>
                        </SignInButton>
                        <SignUpButton mode="modal" forceRedirectUrl="/dashboard">
                            <Button size="sm">
                                Sign up
                            </Button>
                        </SignUpButton>
                    </SignedOut>
                    <SignedIn>
                        <PlanBadge />
                        <span className="ml-2 flex">
                            <UserButton afterSignOutUrl="/" />
                        </span>
                    </SignedIn>
                </div>

                {/* Mobile Nav */}
                <MobileNav />
            </div>
        </header>
    );
}

/** Links in the mobile sheet, sized for touch and closing the sheet on tap. */
function MobileNavLink({
    href,
    children,
    onNavigate,
}: {
    href: string;
    children: React.ReactNode;
    onNavigate: () => void;
}) {
    return (
        <Link
            href={href}
            onClick={onNavigate}
            // min-h-11 keeps every row at a comfortable touch target.
            className="flex items-center min-h-11 px-3 -mx-3 rounded-lg text-base font-medium text-foreground hover:bg-accent active:bg-accent transition-colors"
        >
            {children}
        </Link>
    );
}

function MobileNav() {
    // Controlled so tapping a link closes the sheet. Radix does not close on
    // client-side navigation by itself, which left the menu covering the page.
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                    <Menu className="h-5 w-5" />
                    <span className="sr-only">Toggle menu</span>
                </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] sm:w-[320px]">
                <div className="flex flex-col gap-6 h-full">
                    <Link href="/" onClick={close} className="flex items-center space-x-2 pr-8">
                        <img src="/logo.svg" alt="Shortlist Logo" className="h-5 w-5 text-primary" />
                        <span className="font-heading text-lg font-bold">Shortlist</span>
                    </Link>

                    <nav className="flex flex-col gap-1">
                        <SignedOut>
                            <MobileNavLink href="/features" onNavigate={close}>Features</MobileNavLink>
                            <MobileNavLink href="/pricing" onNavigate={close}>Pricing</MobileNavLink>
                            <MobileNavLink href="/#faq" onNavigate={close}>FAQ</MobileNavLink>
                            <MobileNavLink href="/contact" onNavigate={close}>Contact</MobileNavLink>
                        </SignedOut>

                        <SignedIn>
                            <MobileNavLink href="/dashboard" onNavigate={close}>Dashboard</MobileNavLink>
                            <MobileNavLink href="/dashboard/resumes" onNavigate={close}>My Resumes</MobileNavLink>
                            <MobileNavLink href="/dashboard/cover-letters" onNavigate={close}>Cover Letters</MobileNavLink>
                            <MobileNavLink href="/dashboard/reviews" onNavigate={close}>AI Reviews</MobileNavLink>
                            <MobileNavLink href="/pricing" onNavigate={close}>Pricing</MobileNavLink>
                            <MobileNavLink href="/contact" onNavigate={close}>Contact</MobileNavLink>
                        </SignedIn>
                    </nav>

                    <div className="flex flex-col gap-2 mt-auto pt-4 border-t">
                        <SignedOut>
                            <SignInButton mode="modal" forceRedirectUrl="/dashboard">
                                <Button variant="outline" className="w-full">Log in</Button>
                            </SignInButton>
                            <SignUpButton mode="modal" forceRedirectUrl="/dashboard">
                                <Button className="w-full">Sign up</Button>
                            </SignUpButton>
                        </SignedOut>
                        <SignedIn>
                            <MobilePlanRow onNavigate={close} />
                            <div className="flex items-center gap-3 pt-2">
                                <UserButton afterSignOutUrl="/" />
                                <span className="text-sm font-medium">Account</span>
                            </div>
                        </SignedIn>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}
