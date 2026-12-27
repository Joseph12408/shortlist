"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * The hero's background: small pixels switching on and off at random. While a
 * pixel is on it keeps breathing between half and full opacity. Every pixel
 * keeps its own time, so there is no wave, direction or pattern to follow.
 *
 * Pixels behind `quiet`, the small print, are fainter: at full strength they pass
 * for stray full stops between the words.
 *
 * One canvas. Stops while off screen, and is a still scatter for people who
 * prefer reduced motion.
 */

/** Share of pixels that are on at any moment. */
const ON = 0.6;
/** The flicker needs no more than this, and it leaves room for smooth scrolling. */
const FRAMES_PER_SECOND = 30;
/** Pixels are painted in batches of similar opacity. */
const STEPS = 20;

interface Pixel {
    x: number;
    y: number;
    /** Fades towards the bottom, into the next section. */
    base: number;
    seed: number;
    /** Seconds between its chances to switch. */
    turn: number;
    offset: number;
    /** Radians per second of its breathing. */
    breath: number;
}

const smooth = (v: number) => {
    const t = Math.min(1, Math.max(0, v));
    return t * t * (3 - 2 * t);
};

/** A fixed coin toss for one pixel's nth turn. */
const toss = (seed: number, n: number) => {
    const v = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453;
    return v - Math.floor(v) < ON ? 1 : 0;
};

export function PixelBackground({ quiet }: { quiet: RefObject<HTMLElement | null> }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
        ctx.fillStyle = "#7d8ae0";

        let width = 0;
        let height = 0;
        let size = 3;
        let pixels: Pixel[] = [];
        const batches: number[][] = Array.from({ length: STEPS + 1 }, () => []);

        let frame = 0;
        let last = 0;
        let time = 0;

        const layout = () => {
            const box = canvas.getBoundingClientRect();
            if (!box.width || !box.height) return;
            const ratio = Math.min(2, window.devicePixelRatio || 1);
            width = box.width;
            height = box.height;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            // Resizing resets the canvas, colour included.
            ctx.fillStyle = "#7d8ae0";
            ctx.fillStyle = "color-mix(in oklab, " + getComputedStyle(canvas).color + " 62%, white)";

            const small = width < 640;
            size = small ? 2 : 3;
            const pitch = small ? 9 : 12;
            // Offsets rather than its box, which moves while it eases in.
            const text = quiet.current;
            const parent = text?.offsetParent as HTMLElement | null;
            const left = (text?.offsetLeft ?? 0) + (parent?.offsetLeft ?? 0);
            const top = (text?.offsetTop ?? 0) + (parent?.offsetTop ?? 0);
            const hush = (x: number, y: number) => {
                if (!text) return 1;
                const dx = Math.max(left - x, 0, x - left - text.offsetWidth);
                const dy = Math.max(top - y, 0, y - top - text.offsetHeight);
                return 0.32 + 0.68 * smooth(Math.hypot(dx, dy) / 46);
            };

            pixels = [];
            for (let y = 4; y < height; y += pitch) {
                const fade = smooth((height - y) / 130);
                for (let x = 4; x < width; x += pitch) {
                    const base = fade * hush(x, y);
                    pixels.push({
                        x,
                        y,
                        base,
                        seed: Math.random() * 1000,
                        turn: 1.6 + Math.random() * 3.4,
                        offset: Math.random() * 10,
                        breath: 2.2 + Math.random() * 2.8,
                    });
                }
            }
        };

        const draw = (arrive: number) => {
            ctx.clearRect(0, 0, width, height);
            for (const batch of batches) batch.length = 0;

            pixels.forEach((p, i) => {
                const turns = time / p.turn + p.offset;
                const n = Math.floor(turns);
                const was = toss(p.seed, n - 1);
                const is = toss(p.seed, n);
                // Quick enough to read as a switch, soft enough not to snap.
                const lit = was === is ? is : was + (is - was) * smooth(((turns - n) * p.turn) / 0.35);
                if (lit <= 0) return;
                const opacity = 0.75 + 0.25 * Math.sin(time * p.breath + p.seed);
                const step = Math.round(lit * opacity * p.base * arrive * STEPS);
                if (step > 0) batches[step].push(i);
            });

            batches.forEach((batch, step) => {
                if (!batch.length) return;
                ctx.globalAlpha = step / STEPS;
                for (const i of batch) ctx.fillRect(pixels[i].x, pixels[i].y, size, size);
            });
            ctx.globalAlpha = 1;
        };

        const tick = (now: number) => {
            frame = requestAnimationFrame(tick);
            if (!last) last = now;
            const passed = (now - last) / 1000;
            if (passed < 1 / FRAMES_PER_SECOND - 0.004) return;
            last = now;
            // After a pause, carry on from where it was instead of jumping ahead.
            time += Math.min(0.1, passed);
            draw(smooth(time / 1.2));
        };

        let visible = true;
        const stop = () => {
            cancelAnimationFrame(frame);
            last = 0;
        };
        const start = () => {
            stop();
            if (reduced.matches) draw(1);
            else if (visible) frame = requestAnimationFrame(tick);
        };

        const resize = new ResizeObserver(() => {
            layout();
            start();
        });
        resize.observe(canvas);
        if (quiet.current) resize.observe(quiet.current);

        const seen = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible) start();
            else stop();
        });
        seen.observe(canvas);
        reduced.addEventListener("change", start);

        return () => {
            stop();
            resize.disconnect();
            seen.disconnect();
            reduced.removeEventListener("change", start);
        };
    }, [quiet]);

    return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full text-primary" />;
}
