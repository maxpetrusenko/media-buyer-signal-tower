# Requirements Audit

Date: 2026-07-02

## Fable Status

Fable review passed after local Cursor login.

```text
cursor agent -p --mode plan --trust --workspace /Users/maxpetrusenko/Desktop/Projects/media-buyer-signal-tower --model claude-fable-5-high ...
```

Verdict: PASS. Fable found no required fixes. It noted one optional code-reading polish item: either remove `@playwright/test` or add a smoke regression test and wire it into CI. This repo now keeps Playwright and runs `tests/analytics.spec.ts` in CI to assert the demo data produces a complete operator plan.

## Direct Audit

| Requirement | Status | Evidence |
| --- | --- | --- |
| Live app with no auth demo data path | Pass | https://media-buyer-signal-tower.vercel.app returns HTTP 200 and loads seeded data |
| Public open source repo | Pass | https://github.com/maxpetrusenko/media-buyer-signal-tower is public with MIT license |
| CSV upload for campaign/ad/creative exports | Pass | `src/components/signal-tower.tsx` upload path parses CSV with PapaParse and maps common aliases |
| Normalized paid media metrics | Pass | `src/lib/analytics.ts` computes CTR, CVR, CPC, CPL, ROAS |
| Channel, campaign, ad set, creative, landing page dashboard | Pass | Dashboard includes channel performance and campaign detail table |
| Grounded insight engine with citations and confidence | Pass | `generateInsights` emits confidence plus metric citations |
| Ranked action queue | Pass | `generateActions` emits ranked scale/reduce/creative/page actions |
| Creative brief generator | Pass | `generateCreativeBriefs` emits audience, hook, angle, proof, CTA, platform fit |
| Landing page experiment generator | Pass | `generateLandingPageExperiments` emits symptom, test, metric, reason |
| Exportable operator memo | Pass | UI exports memo as text |
| README answers contest questions | Pass | README has what/why/next sections |
| No automatic spend writes | Pass | App only produces simulated/exported recommendations |
| Regression test for demo operator plan | Pass | `npm test` runs `tests/analytics.spec.ts` and CI includes `npm test` |

## Remaining Risk

- Production currently runs deterministic analysis mode because Vercel does not have OpenAI/Langfuse env vars configured. The app supports `OPENAI_API_KEY` and Langfuse env vars, but the deployed demo is intentionally runnable without secrets.
- CSV mapping is automatic through common column aliases, not a manual mapper UI.
