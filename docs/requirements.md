# Requirements

Source: `/Users/maxpetrusenko/Documents/Codex/2026-07-01/webs/outputs/its-today-media-build-contest-requirements.md`

## Contest MVP

- Live app with no-auth demo data path.
- CSV upload for campaign/ad/creative exports.
- Normalized paid-media metrics: spend, impressions, clicks, leads, revenue, CTR, CVR, CPC, CPL, ROAS.
- Dashboard for channel, campaign, creative, landing-page performance.
- Grounded insight engine with metric citations and confidence.
- Ranked action queue: scale, reduce, pause, hold, creative test, landing-page test.
- Creative test brief generator.
- Landing-page experiment generator.
- Exportable daily operator memo.
- README answering: what it does, why this one, what next.

## Implementation Notes

- The demo must run without ad-platform credentials or model keys.
- Optional LLM path uses `OPENAI_API_KEY` and Langfuse tracing env vars when present.
- No automatic spend changes. Platform write actions stay simulated/export-only.
