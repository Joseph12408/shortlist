import { animate, type MotionValue, type Transition } from "framer-motion";

/**
 * One play-through of a scripted animation. Cancelling it stops everything it
 * started, and the script simply never gets past what it was waiting for.
 */
export class Take {
    private cancelled = false;
    private stops: (() => void)[] = [];

    /** Runs a state change, unless this take was cancelled. */
    cue(change: () => void) {
        if (!this.cancelled) change();
    }

    wait(seconds: number) {
        return new Promise<void>((resolve) => {
            if (this.cancelled) return;
            const timer = window.setTimeout(resolve, seconds * 1000);
            this.stops.push(() => window.clearTimeout(timer));
        });
    }

    to(value: MotionValue<number>, target: number, transition: Transition) {
        return new Promise<void>((resolve) => {
            if (this.cancelled) return;
            const controls = animate(value, target, { ...transition, onComplete: resolve });
            this.stops.push(() => controls.stop());
        });
    }

    /** Waits for something outside the script, such as the reader scrolling on. */
    until(ready: () => boolean) {
        return new Promise<void>((resolve) => {
            const stop = this.loop(() => {
                if (!ready()) return;
                // The loop books its next frame after this tick, so stop after that.
                queueMicrotask(() => stop());
                resolve();
            });
        });
    }

    /** Runs on every frame until stopped. */
    loop(tick: () => void) {
        let frame = 0;
        const run = () => {
            tick();
            frame = requestAnimationFrame(run);
        };
        const stop = () => cancelAnimationFrame(frame);
        if (!this.cancelled) run();
        this.stops.push(stop);
        return stop;
    }

    cancel() {
        this.cancelled = true;
        this.stops.forEach((stop) => stop());
    }
}
