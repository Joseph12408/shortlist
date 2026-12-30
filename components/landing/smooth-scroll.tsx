"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

/**
 * Makes the wheel glide instead of jump, on the pages that include it. Touch scrolling is
 * left alone. Does nothing for people who prefer reduced motion.
 */
export function SmoothScroll() {
    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        let lenis: Lenis | null = null;

        // The mobile menu and the checkout overlay lock the page behind them and
        // scroll on their own, so step aside while either is open.
        const locked = () => document.body.hasAttribute("data-scroll-locked") || document.body.style.overflow === "hidden";
        const sync = () => {
            if (locked()) {
                lenis?.destroy();
                lenis = null;
            } else if (!lenis) {
                lenis = new Lenis({ autoRaf: true, lerp: 0.09 });
            }
        };
        sync();
        const observer = new MutationObserver(sync);
        observer.observe(document.body, { attributes: true, attributeFilter: ["data-scroll-locked", "style"] });

        // Header and footer links to a section on this page glide there.
        const onClick = (e: MouseEvent) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const link = (e.target as Element | null)?.closest?.("a[href]");
            const id = link?.getAttribute("href")?.match(/^\/?#(.+)$/)?.[1];
            const target = id && document.getElementById(id);
            if (!target) return;
            e.preventDefault(); // Next's Link leaves prevented clicks alone.
            window.history.pushState(null, "", `${window.location.pathname}#${id}`);
            const go = () => {
                if (lenis) lenis.scrollTo(target, { duration: 1.6 });
                else target.scrollIntoView({ behavior: "smooth" });
            };
            // From the mobile menu, wait for it to close and release the page.
            if (locked()) window.setTimeout(go, 400);
            else go();
        };
        document.addEventListener("click", onClick, true);

        return () => {
            document.removeEventListener("click", onClick, true);
            observer.disconnect();
            lenis?.destroy();
        };
    }, []);

    return null;
}
