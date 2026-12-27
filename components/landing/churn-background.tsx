"use client";

import { useEffect, useRef } from "react";

/**
 * The hero's background: a pixel-grid loader filling the whole section, always
 * churning. Instead of one front driving across, two big whirls turn against
 * each other like a mixer, wandering slowly, and their arms fold together where
 * they meet. So the squares are never moving in just one direction.
 *
 * One canvas. Stops while off screen, and is a still pattern for people who
 * prefer reduced motion.
 */

/** Opacity of a square at rest, and how much a passing arm adds. Kept low: words sit on top. */
const REST = 0.05;
const LIT = 0.24;

/** Where each whirl wanders (fractions of the section), how it turns and how fast. */
const WHIRLS = [
    { x: 0.2, y: 0.42, roam: 0.09, pace: 0.1, spin: 1, arms: 3, speed: 1.9 },
    { x: 0.8, y: 0.58, roam: 0.09, pace: 0.085, spin: -1, arms: 3, speed: 1.7 },
];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
    const t = clamp(v);
    return t * t * (3 - 2 * t);
};

export function ChurnBackground() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
        const accent = getComputedStyle(canvas).color;

        let width = 0;
        let height = 0;
        let size = 12;
        let pitch = 19;
        let sprite: HTMLCanvasElement | null = null;

        let frame = 0;
        let last = 0;
        let time = 0;
        // Recent time between frames. Devices that cannot keep up draw every other
        // one: the churn is slow enough not to show it, and scrolling stays smooth.
        let pace = 16;
        let skip = false;
        const mouse = { x: 0, y: 0, tx: 0, ty: 0, pull: 0, target: 0 };

        const layout = () => {
            const box = canvas.getBoundingClientRect();
            if (!box.width || !box.height) return;
            const ratio = Math.min(2, window.devicePixelRatio || 1);
            width = box.width;
            height = box.height;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            size = width < 640 ? 8 : 12;
            pitch = width < 640 ? 13 : 19;

            // One rounded square, drawn once and stamped for every cell.
            sprite = document.createElement("canvas");
            sprite.width = sprite.height = size * 2 * ratio;
            const s = sprite.getContext("2d")!;
            s.scale(ratio * 2, ratio * 2);
            s.fillStyle = "#3347b8";
            s.fillStyle = accent;
            s.beginPath();
            s.roundRect(0, 0, size, size, size * 0.22);
            s.fill();
        };

        const draw = (t: number, arrive: number) => {
            if (!sprite) return;
            ctx.clearRect(0, 0, width, height);
            const span = Math.max(width, height * 1.1, 520);
            const reach = span * 0.27;
            const band = span * 0.4;
            const whirls = WHIRLS.map((w, i) => ({
                ...w,
                cx: (w.x + Math.sin(t * w.pace * 2 + i * 1.7) * w.roam) * width,
                cy: (w.y + Math.cos(t * w.pace * 2.6 + i * 2.3) * w.roam) * height,
            }));

            for (let y = pitch / 2; y < height + pitch; y += pitch) {
                const base = smooth((height - y) / 110) * arrive;
                if (base <= 0) continue;
                for (let x = pitch / 2; x < width + pitch; x += pitch) {
                    // Blend the whirls by nearness, so one hands over to the next.
                    let sum = 0;
                    let total = 0;
                    for (const w of whirls) {
                        const dx = x - w.cx;
                        const dy = y - w.cy;
                        const d = Math.sqrt(dx * dx + dy * dy);
                        const near = Math.exp(-(d * d) / (2 * reach * reach)) + 0.0001;
                        sum += near * Math.cos(Math.atan2(dy, dx) * w.arms * w.spin + (d / band) * 6.283 - t * w.speed);
                        total += near;
                    }
                    let glow = Math.pow(smooth((sum / total + 0.38) / 1.36), 1.8);

                    let scale = 0.72 + glow * 0.34;
                    if (mouse.pull > 0.01) {
                        const d = Math.hypot(x - mouse.x, y - mouse.y);
                        if (d < 120) {
                            const lift = smooth(1 - d / 120) * mouse.pull;
                            glow = Math.min(1.25, glow + lift * 0.6);
                            scale += lift * 0.22;
                        }
                    }
                    // A touch softer behind the words, never empty.
                    const u = (x / width - 0.5) / 0.34;
                    const v = (y / height - 0.5) / 0.3;
                    const calm = 1 - 0.34 * Math.exp(-(u * u + v * v));
                    ctx.globalAlpha = (REST + glow * LIT * calm) * base;
                    const s = size * scale;
                    ctx.drawImage(sprite, x - s / 2, y - s / 2, s, s);
                }
            }
            ctx.globalAlpha = 1;
        };

        const tick = (now: number) => {
            // After a pause, carry on from where it was instead of jumping ahead.
            const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
            if (last) pace += (Math.min(100, now - last) - pace) * 0.05;
            last = now;
            time += dt;
            const ease = 1 - Math.exp(-dt * 9);
            mouse.x += (mouse.tx - mouse.x) * ease;
            mouse.y += (mouse.ty - mouse.y) * ease;
            mouse.pull += (mouse.target - mouse.pull) * (1 - Math.exp(-dt * 5));
            skip = pace > 21 && !skip;
            if (!skip) draw(time, smooth(time / 1.4));
            frame = requestAnimationFrame(tick);
        };

        let visible = true;
        const stop = () => {
            cancelAnimationFrame(frame);
            frame = 0;
            last = 0;
        };
        const start = () => {
            stop();
            if (reduced.matches) draw(4, 1);
            else if (visible) frame = requestAnimationFrame(tick);
        };

        const resize = new ResizeObserver(() => {
            layout();
            start();
        });
        resize.observe(canvas);

        const seen = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible) start();
            else stop();
        });
        seen.observe(canvas);

        const onMove = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") return;
            const box = canvas.getBoundingClientRect();
            const inside = e.clientY > box.top && e.clientY < box.bottom;
            mouse.tx = e.clientX - box.left;
            mouse.ty = e.clientY - box.top;
            if (inside && mouse.target === 0 && mouse.pull < 0.05) {
                mouse.x = mouse.tx;
                mouse.y = mouse.ty;
            }
            mouse.target = inside ? 1 : 0;
        };
        const onLeave = () => {
            mouse.target = 0;
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
        reduced.addEventListener("change", start);

        return () => {
            stop();
            resize.disconnect();
            seen.disconnect();
            window.removeEventListener("pointermove", onMove);
            document.documentElement.removeEventListener("pointerleave", onLeave);
            reduced.removeEventListener("change", start);
        };
    }, []);

    return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full text-primary" />;
}
