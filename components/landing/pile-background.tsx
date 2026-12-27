"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * The hero's background: a pile of applications, one small square each. A soft
 * arrow-shaped wave keeps sweeping through it, and every so often one square
 * stays lit and gets a tick: shortlisted.
 *
 * Drawn on one canvas. The squares keep clear of `content`, so nothing ever
 * sits behind the words. Stops while off screen; a still picture for people who
 * prefer reduced motion.
 */

/** Seconds for a wave to cross the screen. The next sets off before it is done. */
const CROSSING = 5;
const WAVES_ON_SCREEN = 1.6;
/** How far the edges of the wave lag behind its middle row. */
const ARROW = 0.7;

const REST = 0.075;
const WAVE = 0.3;

/** Seconds: grow, hold, fade. */
const GROW = 0.7;
const HOLD = 2.4;
const FADE = 0.9;
const EVERY = 1.7;

interface Cell {
    x: number;
    y: number;
    /** Where the wave reaches it, in columns. */
    lag: number;
    /** 0 behind the words, 1 in the open. */
    clear: number;
}

interface Pick {
    cell: Cell;
    born: number;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
    const t = clamp(v);
    return t * t * (3 - 2 * t);
};
/** Grows a touch past full size, then settles. */
const spring = (t: number) => (t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(7 * t));

export function PileBackground({ content }: { content: RefObject<HTMLElement | null> }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
        const accent = getComputedStyle(canvas).color;

        let width = 0;
        let height = 0;
        let size = 14;
        let columns = 1;
        let cells: Cell[] = [];
        let picks: Pick[] = [];
        let recent: Cell[] = [];
        let sprite: HTMLCanvasElement | null = null;

        let frame = 0;
        let last = 0;
        let time = 0;
        let nextPick = 0.9;
        // Recent time between frames. Devices that cannot keep up draw every other
        // one: the wave is slow enough not to show it, and scrolling stays smooth.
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

            const small = width < 640;
            size = small ? 11 : 14;
            const pitch = small ? 18 : 23;
            columns = Math.ceil(width / pitch) + 1;
            const rows = Math.ceil(height / pitch) + 1;
            const left = (width - (columns - 1) * pitch) / 2;
            const top = (height - (rows - 1) * pitch) / 2;

            // Distance from the words, so the pile thins out towards them.
            const words = content.current?.getBoundingClientRect();
            const pad = small ? 6 : 20;
            const reach = small ? 70 : 190;
            const away = (x: number, y: number) => {
                if (!words) return 1;
                const dx = Math.max(words.left - box.left - pad - x, 0, x - (words.right - box.left + pad));
                const dy = Math.max(words.top - box.top - pad - y, 0, y - (words.bottom - box.top + pad));
                return smooth(Math.hypot(dx, dy) / reach);
            };

            cells = [];
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < columns; c++) {
                    const x = left + c * pitch;
                    const y = top + r * pitch;
                    const clear = away(x, y) * smooth((height - y) / (small ? 90 : 150));
                    if (clear > 0.02) cells.push({ x, y, clear, lag: c + Math.abs(r - (rows - 1) / 2) * ARROW });
                }
            }
            picks = [];
            recent = [];

            // One rounded square, drawn once and stamped for every cell.
            sprite = document.createElement("canvas");
            sprite.width = sprite.height = size * 2 * ratio;
            const s = sprite.getContext("2d")!;
            s.scale(ratio * 2, ratio * 2);
            s.fillStyle = "#3347b8";
            s.fillStyle = accent;
            s.beginPath();
            s.roundRect(0, 0, size, size, size * 0.24);
            s.fill();
        };

        /** 1 as the front arrives, trailing off behind it. */
        const wave = (cell: Cell) => {
            const gap = columns / WAVES_ON_SCREEN;
            const travelled = (time / CROSSING) * columns - cell.lag;
            const behind = (((travelled % gap) + gap) % gap) / gap;
            return behind > 0.9 ? smooth((behind - 0.9) / 0.1) : Math.pow(1 - behind / 0.9, 2.6);
        };

        const open = (cell: Cell) => {
            const edge = size * 2.2;
            return cell.clear > 0.65 && cell.x > edge && cell.x < width - edge && cell.y > edge && cell.y < height - edge;
        };

        const choose = () => {
            // Only squares the front is passing right now, away from other picks.
            const near = (a: Cell, b: Cell) => Math.hypot(a.x - b.x, a.y - b.y) < Math.min(width, height) * 0.22;
            const options = cells.filter(
                (c) => open(c) && wave(c) > 0.9 && !recent.some((r) => r === c) && !picks.some((p) => near(p.cell, c))
            );
            const cell = options[Math.floor(Math.random() * options.length)];
            if (!cell) return false;
            picks.push({ cell, born: time });
            recent = [...recent.slice(-12), cell];
            return true;
        };

        const drawPick = (cell: Cell, age: number) => {
            const grown = spring(age / GROW);
            const gone = smooth((age - GROW - HOLD) / FADE);
            const s = size * (1 + 1.05 * grown) * (1 - 0.25 * gone);
            const alpha = clamp(age / 0.25) * (1 - gone);

            // A ring opening out as it lands.
            const ring = clamp(age / 1.3);
            if (ring < 1) {
                const r = s + ring * size * 1.8;
                ctx.globalAlpha = (1 - ring) * 0.3;
                ctx.strokeStyle = accent;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(cell.x - r / 2, cell.y - r / 2, r, r, r * 0.26);
                ctx.stroke();
            }

            ctx.globalAlpha = alpha;
            // Hide the plain square and its neighbours' edges underneath.
            ctx.drawImage(sprite!, cell.x - s / 2, cell.y - s / 2, s, s);
            const tick = smooth((age - 0.28) / 0.45);
            if (tick > 0) {
                const a = [cell.x - s * 0.22, cell.y + s * 0.02];
                const b = [cell.x - s * 0.06, cell.y + s * 0.18];
                const c = [cell.x + s * 0.24, cell.y - s * 0.16];
                const first = clamp(tick / 0.35);
                const second = clamp((tick - 0.35) / 0.65);
                ctx.strokeStyle = "#fff";
                ctx.lineWidth = s * 0.1;
                ctx.lineCap = ctx.lineJoin = "round";
                ctx.beginPath();
                ctx.moveTo(a[0], a[1]);
                ctx.lineTo(a[0] + (b[0] - a[0]) * first, a[1] + (b[1] - a[1]) * first);
                if (second > 0) ctx.lineTo(b[0] + (c[0] - b[0]) * second, b[1] + (c[1] - b[1]) * second);
                ctx.stroke();
            }
        };

        const draw = (still: boolean) => {
            if (!sprite) return;
            ctx.clearRect(0, 0, width, height);
            const arrive = still ? 1 : smooth(time / 1.4);
            for (const cell of cells) {
                let glow = still ? 0.12 : wave(cell);
                let scale = 1;
                if (mouse.pull > 0.01) {
                    const d = Math.hypot(cell.x - mouse.x, cell.y - mouse.y);
                    if (d < 130) {
                        const lift = smooth(1 - d / 130) * mouse.pull;
                        glow += lift * 0.9;
                        scale += lift * 0.3;
                    }
                }
                ctx.globalAlpha = Math.min(0.6, REST + glow * WAVE) * cell.clear * arrive;
                const s = size * scale;
                ctx.drawImage(sprite, cell.x - s / 2, cell.y - s / 2, s, s);
            }
            for (const pick of picks) drawPick(pick.cell, still ? GROW + 0.7 : time - pick.born);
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

            picks = picks.filter((p) => time - p.born < GROW + HOLD + FADE);
            if (time > nextPick && choose()) nextPick = time + EVERY * (0.8 + Math.random() * 0.5);
            skip = pace > 21 && !skip;
            if (!skip) draw(false);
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
            if (reduced.matches) {
                // One shortlisted square, up and to the right.
                const goal = { x: width * 0.84, y: height * 0.26 };
                const spot = cells.filter(open).sort((a, b) => Math.hypot(a.x - goal.x, a.y - goal.y) - Math.hypot(b.x - goal.x, b.y - goal.y))[0];
                picks = spot ? [{ cell: spot, born: 0 }] : [];
                draw(true);
            } else if (visible) {
                frame = requestAnimationFrame(tick);
            }
        };

        const resize = new ResizeObserver(() => {
            layout();
            start();
        });
        resize.observe(canvas);
        if (content.current) resize.observe(content.current);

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
            if (inside && mouse.target === 0 && mouse.pull < 0.05) {
                mouse.x = e.clientX - box.left;
                mouse.y = e.clientY - box.top;
            }
            mouse.tx = e.clientX - box.left;
            mouse.ty = e.clientY - box.top;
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
    }, [content]);

    return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full text-primary" />;
}
