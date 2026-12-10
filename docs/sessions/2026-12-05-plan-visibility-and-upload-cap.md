# 2026-12-05: Free vs Pro made visible, free upload cap, plan tests

## What was reported

Every feature worked on Joseph's account and nothing said he was Pro, so it
looked like the AI features were free for everyone. In Clerk only one account
had `isPro: true`; in Whop the customers were a friend who paid while the app
was on the dev Clerk instance, and Joseph.

## What the investigation found

- **Server gating was already correct.** `/api/generate`,
  `/api/generate-cover-letter` and `/api/download-cover-letter` return 402
  `pro_required` for non-Pro users before doing paid work. PDF exports are
  watermarked and capped (3/month) for free users, and job scans are capped
  (5/month).
- **Joseph's account is lifetime Pro by design** (`LIFETIME_PRO_EMAIL`), which
  is why everything worked for him. That access comes from code, not Clerk,
  so his Clerk account has no `isPro` flag. The app never *displayed* a plan.
- **The founder email was copied in 3 places** (tiers, subscription store,
  reconcile script).
- **Free users could call Gemini without a monthly limit** through
  `/api/parse` (upload for analysis, builder import), bounded only by
  Arcjet's hourly bucket.

## Decisions (Joseph)

- Only the founder account keeps free lifetime Pro. No comp list for friends.
- Keep upload/analysis free, but cap it monthly: `FREE_MONTHLY_UPLOADS = 5`.

## Changes

- `tests/plans.test.ts` was written first. Against the old code, only the three
  Pro-only route guards passed and the other 20 checks failed. All pass now.
- `lib/tiers.ts` is the one source of truth: `resolvePlan` (lifetime / paid /
  free), `planLabel`, `canUseFeature` + `FREE_FEATURES` (moved from the hook),
  `FREE_MONTHLY_UPLOADS`, `uploadQuotaDecision`.
- The server (`getEntitlement`), the subscription store and `useFeatureAccess`
  all use `resolvePlan`. The founder email now lives only in `lib/tiers.ts`.
- Upload cap: `lib/upload-quota.ts` stores `{ period, count }` in Clerk
  **privateMetadata** (server-only). Convex isn't used because Vercel's build
  runs only `next build` and does not deploy Convex. `/api/parse` returns 402
  `upload_limit_reached` before the Gemini call, and counts an upload only
  after a successful parse.
- `/api/subscription/check` also returns `plan` and `uploads`.
- UI: header badge ("Pro · Lifetime" / "Pro" / Upgrade), the same in the
  mobile menu, and a "Your plan" card on the dashboard. For free users the card
  shows uploads, scans and exports used this month. All three upload spots
  handle the cap via `lib/upload-limit-client.ts`.

## Still open

- The friend who paid on the dev instance should sign up on shortlist.ink
  with the same email used at Whop checkout. The self-heal check then grants
  Pro on first visit.
- Joseph can cancel his own Whop subscription; he is lifetime Pro in code.
- The friend with `isPro: true` in Clerk is unchanged; it's Joseph's call.
- The free tier still needs a live test from a second email account.
- The Whop webhook is still on the v2 payload format. If it stops being
  delivered, cancellations won't remove Pro.

## Follow-up (2026-12-10): simpler presentation, founder Pro in Clerk

Joseph didn't want a plan name or usage counters on screen. Now:

- Free users see Upgrade buttons and locks on Pro features (unchanged). Limits
  are written on the pricing page from the `lib/tiers.ts` constants, and the
  only notice is the toast when the monthly analysis limit is hit.
- Pro users (paid or founder) see a small plain "Pro" tag in the header. No
  "Lifetime" wording, no dashboard plan card, no uploads-left counter
  (`plan-card.tsx` deleted; `uploads` dropped from the store and the
  subscription check). The server still counts uploads to enforce the cap.
- The founder account is now also marked `isPro: true` (`proSource:
  "lifetime"`) in Clerk by `getEntitlementWithSync()` on the next visit
  (`needsLifetimeStamp` in `lib/tiers.ts`). If a Whop cancellation webhook
  ever clears it, the next visit restores it. The code rule stays as the
  safety net.
- `tests/plans.test.ts` gained 8 checks for this, committed first and failing.
  All pass now.
