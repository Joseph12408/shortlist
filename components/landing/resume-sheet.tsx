"use client";

import { motion, useMotionTemplate, useTransform } from "framer-motion";
import { FINDINGS } from "./live-review";
import { MELT, cssCurve, scanBack, scanSpring } from "./motion";
import { ResumePage } from "./resume-paper";
import { ACCENT } from "./score-parts";
import { strongResume, weakResume } from "./sample-data";
import { PaperLayer, useGlide, useStage } from "./scroll-stage";

/**
 * The resume on the paper, shared by the first two steps. First it is marked
 * up; then the marks fade, it softens into a draft, and a line sweeps to the
 * middle with the optimized version behind it.
 */
export function ResumeSheet() {
    const { active, started, still } = useStage();
    const scanning = active >= 1;
    const marked = started && active === 0;

    const line = useGlide(scanning ? 0.5 : 0, scanning ? scanSpring : scanBack);
    const hidden = useTransform(line, (v) => (1 - v) * 100);
    const clip = useMotionTemplate`inset(0 ${hidden}% 0 0)`;
    const left = useTransform(line, (v) => `${v * 100}%`);
    const lineOpacity = useTransform(line, [0.005, 0.07], [0, 1]);

    const draft = useGlide(scanning ? 1 : 0, { duration: 0.9, ease: MELT });
    const blur = useTransform(draft, [0, 1], [0, 1.1]);
    const contrast = useTransform(draft, [0, 1], [1, 0.85]);
    const filter = useMotionTemplate`blur(${blur}px) contrast(${contrast})`;
    const draftOpacity = useTransform(draft, [0, 1], [1, 0.75]);

    const mark = (text: string) => {
        const index = FINDINGS.findIndex((f) => f.lines.includes(text));
        if (index === -1) return undefined;
        return (
            <span
                className="box-decoration-clone rounded-[0.2em] bg-no-repeat"
                style={{
                    backgroundImage: `linear-gradient(${ACCENT.wash}, ${ACCENT.wash})`,
                    backgroundSize: marked ? "100% 100%" : "0% 100%",
                    transition: still ? "none" : `background-size 0.9s ${cssCurve(MELT)} ${marked ? 0.6 + index * 0.28 : 0}s`,
                }}
            >
                {text}
            </span>
        );
    };

    return (
        <PaperLayer shown={active < 2}>
            <motion.div className="absolute inset-0" style={{ filter, opacity: draftOpacity }}>
                <ResumePage resume={weakResume} mark={mark} />
            </motion.div>
            <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
                <ResumePage resume={strongResume} />
            </motion.div>
            <motion.span
                aria-hidden
                className="absolute inset-y-0 -ml-px w-0.5 bg-[#1c5ffb] shadow-[0_0_14px_3px_rgba(28,95,251,0.45)]"
                style={{ left, opacity: lineOpacity }}
            />
        </PaperLayer>
    );
}
