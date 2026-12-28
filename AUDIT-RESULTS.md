# PulseTrack audit (December 28, 2026)

## Verified
- Live Vercel landing page loads, but the previous deployment returned 404 on the analytics/ingestion API. Production was not changed.
- Existing local code and uncommitted edits were preserved.
- Mock backend integration: 24/24 checks.
- Mock load matrix: 5/5 rows passed, zero errors. This is not production load validation.
- Real PostgreSQL 16 isolated audit: 29/29 HTTP checks. Three unique dummy events despite a duplicate retry, one stitched user and all three funnel steps completed. Retention, segmentation, cohort, usage, access-control and health endpoints checked.
- Local browser: synthetic sign-in (local test authentication, not actual Supabase), new project onboarding, page view/signup/feature events, simulator and dashboard showed 8 events, one unique user and 100% funnel. Navigation to event activity, funnel, segmentation, audit placeholder and system config rendered.
- ES256 signature validation and altered-signature rejection passed; frontend production build and published SDK output passed.
- Root Vercel configuration now declares frontend/backend services and explicit API routing. Hosting configuration has not been verified by a fresh Vercel deployment.

## Remaining
- Live Supabase login, hosted database migrations, Vercel deployment and post-deployment smoke test require the existing provider configuration. No hosted account sign-in or production data modification occurred.
- Audit Logs is a restricted placeholder, not a persisted audit log implementation. Revenue/engagement feature flags are not dedicated analytics pages. The top-level date/cohort filters are not wired consistently across all analytics routes.
- The synthetic audit container was stopped after testing. The original database and unrelated containers were not touched.