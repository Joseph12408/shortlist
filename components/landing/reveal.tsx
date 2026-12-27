"use client";

import { motion, MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { reveal } from "./motion";

/** Eases its contents in the first time they come into view. */
export function Reveal({ delay = 0, className, children }: { delay?: number; className?: string; children: ReactNode }) {
    return (
        <MotionConfig reducedMotion="user">
            <motion.div
                className={className}
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ ...reveal, delay }}
            >
                {children}
            </motion.div>
        </MotionConfig>
    );
}

/** Two versions of the same line; `second` decides which one shows. */
export function Melt({ first, last, second, delay = 0, className }: { first: ReactNode; last: ReactNode; second: boolean; delay?: number; className?: string }) {
    return (
        <span className={`melt ${className ?? ""}`} style={{ "--melt-delay": `${delay}s` } as React.CSSProperties}>
            <span data-shown={!second} aria-hidden={second}>
                {first}
            </span>
            <span data-shown={second} aria-hidden={!second}>
                {last}
            </span>
        </span>
    );
}
