/**
 * Free vs Pro: who gets which plan, what each plan unlocks, and the free
 * monthly upload cap.
 *
 * Written before the fix (2026-12). The founder account is lifetime Pro, so the
 * free tier had never been exercised from the founder's own login; these checks
 * make the rules visible and stop them drifting.
 */
import fs from 'fs';
import path from 'path';
import * as tiers from '../lib/tiers';

let failures = 0;
function check(name: string, cond: () => boolean) {
    let ok = false;
    try {
        ok = cond();
    } catch {
        ok = false;
    }
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
}

const t = tiers;
const FOUNDER = tiers.LIFETIME_PRO_EMAIL;
const ROOT = path.join(__dirname, '..');
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), 'utf8');

function listSource(dir: string): string[] {
    const abs = path.join(ROOT, dir);
    if (!fs.existsSync(abs)) return [];
    return fs.readdirSync(abs, { withFileTypes: true }).flatMap((e) => {
        const rel = path.join(dir, e.name);
        if (e.isDirectory()) return e.name === 'node_modules' ? [] : listSource(rel);
        return /\.(ts|tsx|js|mjs)$/.test(e.name) ? [rel] : [];
    });
}
// --- 1. Which plan is a user on? ---
check('founder email is lifetime Pro', () => {
    const p = t.resolvePlan({ email: FOUNDER, publicMetadata: {} });
    return p.isPro === true && p.source === 'lifetime';
});
check('founder email in mixed case is still lifetime Pro', () =>
    t.resolvePlan({ email: FOUNDER.toUpperCase(), publicMetadata: {} }).source === 'lifetime'
);
check('isPro: true in Clerk metadata is paid Pro', () => {
    const p = t.resolvePlan({ email: 'buyer@example.com', publicMetadata: { isPro: true } });
    return p.isPro === true && p.source === 'paid';
});
check('isPro: "true" (string) in Clerk metadata is paid Pro', () =>
    t.resolvePlan({ email: 'buyer@example.com', publicMetadata: { isPro: 'true' } }).source === 'paid'
);
check('no flag means Free', () => {
    const p = t.resolvePlan({ email: 'someone@example.com', publicMetadata: {} });
    return p.isPro === false && p.source === 'free';
});
check('isPro: false means Free', () =>
    t.resolvePlan({ email: 'someone@example.com', publicMetadata: { isPro: false } }).source === 'free'
);
check('signed out (no email, no metadata) means Free', () =>
    t.resolvePlan({ email: null, publicMetadata: undefined }).source === 'free'
);
check('an email that only contains the founder email is Free', () =>
    t.resolvePlan({ email: 'x' + FOUNDER, publicMetadata: {} }).source === 'free'
);

// --- 2. What the UI shows: "Pro" or "Upgrade", nothing more ---
// Limits belong on the pricing page; users are told only when they hit one.
const uiFiles = ['app', 'components'].flatMap(listSource);
const showsLifetime = uiFiles.filter((f) => /Lifetime/.test(read(f)));
check(`no screen shows a "Lifetime" plan name (found in: ${showsLifetime.join(', ') || 'none'})`, () =>
    showsLifetime.length === 0
);
const screens = uiFiles.filter((f) => !f.startsWith(path.join('app', 'api')));
const showsUploadCount = screens.filter(
    (f) => f !== path.join('components', 'landing', 'pricing.tsx') && read(f).includes('FREE_MONTHLY_UPLOADS')
);
check(`no screen shows an uploads-left counter (found in: ${showsUploadCount.join(', ') || 'none'})`, () =>
    showsUploadCount.length === 0 && !/uploads\s*:/.test(read('lib/store/useSubscriptionStore.ts'))
);
check('no plan card on the dashboard', () => !fs.existsSync(path.join(ROOT, 'components/dashboard/plan-card.tsx')));
check('header shows a plain "Pro" tag, not a plan label', () => {
    const src = read('components/layout/header.tsx');
    return !/planLabel/.test(src) && />\s*Pro\s*</.test(src);
});
check('pricing page lists the free limits from lib/tiers.ts', () => {
    const src = read('components/landing/pricing.tsx');
    return ['FREE_MONTHLY_UPLOADS', 'FREE_MONTHLY_JOB_SCANS', 'FREE_MONTHLY_EXPORTS'].every((c) => src.includes(c));
});

// --- 2b. The founder is marked Pro in Clerk too ---
check('lifetime without the Clerk flag needs stamping', () =>
    t.needsLifetimeStamp('lifetime', {}) === true &&
    t.needsLifetimeStamp('lifetime', { isPro: false }) === true &&
    t.needsLifetimeStamp('lifetime', undefined) === true
);
check('lifetime already flagged in Clerk is left alone', () =>
    t.needsLifetimeStamp('lifetime', { isPro: true }) === false
);
check('paid and free users are never stamped by the lifetime rule', () =>
    t.needsLifetimeStamp('paid', {}) === false && t.needsLifetimeStamp('free', {}) === false
);

// --- 3. What each plan unlocks ---
const PRO_ONLY: tiers.Feature[] = ['ai_generation', 'ai_cover_letter', 'docx_export', 'premium_templates', 'watermark_free_export'];
const FREE_OK: tiers.Feature[] = ['ats_score', 'job_scan', 'pdf_export', 'manual_build', 'resume_upload'];
check('Free is denied every Pro-only feature', () => PRO_ONLY.every((f) => t.canUseFeature(f, false) === false));
check('Free can use the free features', () => FREE_OK.every((f) => t.canUseFeature(f, true) && t.canUseFeature(f, false)));
check('Pro can use everything', () => [...PRO_ONLY, ...FREE_OK].every((f) => t.canUseFeature(f, true) === true));

// --- 4. Free monthly upload cap ---
const NOV = new Date('2026-11-20T12:00:00Z');
const DEC = new Date('2026-12-02T12:00:00Z');
check('free monthly upload cap is 5', () => t.FREE_MONTHLY_UPLOADS === 5);
check('free user with 4 uploads this month can upload', () => {
    const d = t.uploadQuotaDecision({ isPro: false, stored: { period: '2026-11', count: 4 }, now: NOV });
    return d.allowed === true && d.used === 4 && d.limit === 5;
});
check('free user with 5 uploads this month is blocked', () =>
    t.uploadQuotaDecision({ isPro: false, stored: { period: '2026-11', count: 5 }, now: NOV }).allowed === false
);
check('a new month resets the count', () => {
    const d = t.uploadQuotaDecision({ isPro: false, stored: { period: '2026-11', count: 5 }, now: DEC });
    return d.allowed === true && d.used === 0 && d.period === '2026-12';
});
check('Pro is never capped', () => {
    const d = t.uploadQuotaDecision({ isPro: true, stored: { period: '2026-11', count: 500 }, now: NOV });
    return d.allowed === true && d.limit === null;
});
check('missing or corrupt stored value counts as 0 used', () =>
    [undefined, null, 'junk', { period: '2026-11' }, { period: '2026-11', count: -3 }, { count: 'x' }].every((stored) => {
        const d = t.uploadQuotaDecision({ isPro: false, stored, now: NOV });
        return d.allowed === true && d.used === 0;
    })
);

// --- 5. The founder email is defined once ---
const withFounderEmail = ['app', 'lib', 'components', 'hooks', 'scripts']
    .flatMap(listSource)
    .filter((f) => read(f).includes(FOUNDER));
check(`founder email appears only in lib/tiers.ts (found in: ${withFounderEmail.join(', ') || 'none'})`, () =>
    withFounderEmail.length === 1 && withFounderEmail[0] === path.join('lib', 'tiers.ts')
);

// --- 6. Server routes enforce the plan before doing paid work ---
function guardsBefore(file: string, guard: RegExp, work: RegExp): boolean {
    const src = read(file);
    const g = src.search(guard);
    const w = src.search(work);
    return g !== -1 && w !== -1 && g < w;
}
check('/api/generate returns pro_required before calling Gemini', () =>
    guardsBefore('app/api/generate/route.ts', /if \(!isPro\)[\s\S]{0,40}PRO_REQUIRED_RESPONSE/, /generateContentWithFallback\(/)
);
check('/api/generate-cover-letter returns pro_required before calling Gemini', () =>
    guardsBefore('app/api/generate-cover-letter/route.ts', /if \(!isPro\)[\s\S]{0,40}PRO_REQUIRED_RESPONSE/, /generateContentWithFallback\(/)
);
check('/api/download-cover-letter returns pro_required before rendering', () =>
    guardsBefore('app/api/download-cover-letter/route.ts', /if \(!isPro\)[\s\S]{0,80}PRO_REQUIRED_RESPONSE/, /await generateCoverLetterPDF\(/)
);
check('/api/parse checks the free upload cap before calling Gemini', () =>
    guardsBefore('app/api/parse/route.ts', /if \(!quota\.allowed\)[\s\S]{0,80}(uploadLimitResponse|upload_limit_reached)/, /generateContentWithFallback\(/)
);

console.log(failures === 0 ? '\nAll plan checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
