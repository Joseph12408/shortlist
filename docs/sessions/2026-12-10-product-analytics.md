# 2026-12-10: Product analytics before choosing the next feature

## Why

Competitors (Resumax: job matching, interview prep, roadmaps; Sprout: one-click
tailored application) prompted the question "what should Shortlist build next?".
Decision: look at the data first. PostHog had only autocaptured pageviews and
clicks, with no per-person identity and no events for "analysis succeeded" or
"PDF downloaded", so it couldn't show where signed-up users stop.

## What changed

- `lib/analytics.ts`: `track(event, props?)` wraps `posthog.capture`. Event names
  live in one typed list. It's a no-op outside the browser and swallows errors
  (ad blockers), so analytics can never break a page.
- `components/providers/analytics-identify.tsx`, mounted in `app/layout.tsx`:
  `posthog.identify(user.id)` with the **Clerk user ID only** (no email or name);
  `posthog.reset()` on sign-out.
- Events:

  | Event | Fired in |
  |---|---|
  | `resume_analyzed` (`from`: analysis/builder) | `app/analysis/page.tsx`, `components/builder/ai-landing.tsx` |
  | `upload_limit_hit` | `lib/upload-limit-client.ts` |
  | `upgrade_clicked` (`from`: header, mobile_menu, optimize, optimize_saved, cover_letter_export) | header, analysis page, builder |
  | `checkout_completed` | `app/checkout/success/page.tsx` |
  | `cover_letter_generated` | `lib/store/useResumeStore.ts` |
  | `pdf_exported` (`kind`, `pro`) | `app/(app)/builder/page.tsx` |

- Other Upgrade links (templates, AI toolbar, ATS cards) still show up through
  autocapture and the /pricing pageview.
- Tests: `tests/analytics.test.ts` (19 checks), written first and failing.

## Follow-ups

- Privacy page: when the deferred Whop pixel line is added, also mention PostHog
  product analytics (pseudonymous Clerk ID, no email).
- After 1–2 weeks: PostHog funnel `resume_analyzed` → `upgrade_clicked` →
  `checkout_completed`, plus the user replies, decide between quality
  benchmark, one-click application pack and interview prep.
