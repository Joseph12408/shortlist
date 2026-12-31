/**
 * Product analytics: the named PostHog events that tell us where users drop off.
 *
 * Written before the code (2026-12). Until now PostHog only had autocaptured
 * pageviews and clicks, with no way to follow one person through the app or to
 * tell whether an analysis actually succeeded. These checks keep the event list
 * wired up and make sure no personal details are sent to PostHog.
 */
import fs from 'fs';
import path from 'path';

let failures = 0;
async function check(name: string, cond: () => boolean | Promise<boolean>) {
    let ok = false;
    try {
        ok = await cond();
    } catch {
        ok = false;
    }
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
}

const ROOT = path.join(__dirname, '..');
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p: string) => fs.existsSync(path.join(ROOT, p));

function listSource(dir: string): string[] {
    const abs = path.join(ROOT, dir);
    if (!fs.existsSync(abs)) return [];
    return fs.readdirSync(abs, { withFileTypes: true }).flatMap((e) => {
        const rel = path.join(dir, e.name);
        if (e.isDirectory()) return e.name === 'node_modules' ? [] : listSource(rel);
        return /\.(ts|tsx)$/.test(e.name) ? [rel] : [];
    });
}
const APP_SOURCE = ['app', 'components', 'hooks', 'lib'].flatMap(listSource);

const EXPECTED_EVENTS = [
    'resume_analyzed',
    'upload_limit_hit',
    'upgrade_clicked',
    'checkout_completed',
    'cover_letter_generated',
    'pdf_exported',
];

async function main() {
    // --- 1. The event list lives in one place ---
    await check('lib/analytics.ts exists', () => exists('lib/analytics.ts'));

    let analytics: typeof import('../lib/analytics') | null = null;
    try {
        analytics = await import('../lib/analytics');
    } catch {
        analytics = null;
    }

    await check('the event list holds exactly the agreed events', () => {
        const list = [...(analytics?.ANALYTICS_EVENTS ?? [])].sort();
        return JSON.stringify(list) === JSON.stringify([...EXPECTED_EVENTS].sort());
    });

    // --- 2. track() is safe and does what it says ---
    await check('track() does nothing (and does not throw) outside the browser', () =>
        analytics!.track('resume_analyzed') === false
    );
    await check('track() sends the event name and properties to the client it is given', () => {
        const calls: unknown[][] = [];
        const fake = { capture: (...args: unknown[]) => { calls.push(args); } };
        const sent = analytics!.track('upgrade_clicked', { from: 'header' }, fake);
        return sent === true && calls.length === 1 && calls[0][0] === 'upgrade_clicked'
            && (calls[0][1] as { from?: string })?.from === 'header';
    });
    await check('track() swallows a failing client instead of breaking the page', () => {
        const broken = { capture: () => { throw new Error('blocked by an ad blocker'); } };
        return analytics!.track('pdf_exported', undefined, broken) === false;
    });

    // --- 3. Every event is actually fired somewhere ---
    const callers = APP_SOURCE.filter((f) => f !== path.join('lib', 'analytics.ts'));
    for (const event of EXPECTED_EVENTS) {
        await check(`"${event}" is fired from the app`, () =>
            callers.some((f) => new RegExp(`track\\(\\s*['"]${event}['"]`).test(read(f)))
        );
    }
    await check('upgrade_clicked is fired from the header Upgrade buttons', () => {
        const header = read('components/layout/header.tsx');
        return (header.match(/track\(\s*['"]upgrade_clicked['"]/g) ?? []).length >= 2;
    });
    await check('checkout_completed fires on the checkout success page', () =>
        /track\(\s*['"]checkout_completed['"]/.test(read('app/checkout/success/page.tsx'))
    );
    await check('upload_limit_hit fires inside the shared limit handler', () =>
        /track\(\s*['"]upload_limit_hit['"]/.test(read('lib/upload-limit-client.ts'))
    );

    // --- 4. People are identified by Clerk ID only, never by email or name ---
    const identifyFiles = APP_SOURCE.filter((f) => /posthog\.identify\(/.test(read(f)));
    await check('posthog.identify is called in exactly one place', () => identifyFiles.length === 1);
    await check('posthog.identify is given the Clerk user ID and nothing else', () => {
        if (identifyFiles.length !== 1) return false;
        const src = read(identifyFiles[0]);
        const call = src.match(/posthog\.identify\(([^)]*)\)/)?.[1] ?? '';
        return /^\s*(user\.id|userId)\s*$/.test(call);
    });
    await check('posthog.reset runs on sign-out', () =>
        identifyFiles.length === 1 && /posthog\.reset\(\)/.test(read(identifyFiles[0]))
    );
    await check('no track() call sends an email, name or resume text', () =>
        APP_SOURCE.every((f) => {
            const calls = read(f).match(/track\([^)]*\)/g) ?? [];
            return calls.every((c) => !/email|fullName|name:|text|resume:/i.test(c));
        })
    );
    await check('the identify component is mounted in the root layout', () => {
        if (identifyFiles.length !== 1) return false;
        const component = read(identifyFiles[0]).match(/export function (\w+)/)?.[1];
        return !!component && new RegExp(`<${component}\\s*/>`).test(read('app/layout.tsx'));
    });

    console.log(failures === 0 ? '\nAll analytics checks passed.' : `\n${failures} check(s) failed.`);
    process.exit(failures === 0 ? 0 : 1);
}

main();
