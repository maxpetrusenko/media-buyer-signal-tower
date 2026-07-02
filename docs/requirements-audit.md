# Requirements Audit

Date: 2026-07-02

## Fable Status

Requested Fable review could not run. Three Claude/Fable attempts failed with the same authentication error:

```text
Failed to authenticate. API Error: 401 {"type":"error","error":{"type":"authentication_error","message":"Invalid authentication credentials"}}
```

Claude auth status showed Max's account as logged in, and no `ANTHROPIC_API_KEY` override was present. The local Cursor Fable config exists at `~/.cursor/agents/fable-reviewer.md`, but it references model `claude-fable-5`, which failed through the CLI.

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

## Remaining Risk

- Production currently runs deterministic analysis mode because Vercel does not have OpenAI/Langfuse env vars configured. The app supports `OPENAI_API_KEY` and Langfuse env vars, but the deployed demo is intentionally runnable without secrets.
- CSV mapping is automatic through common column aliases, not a manual mapper UI.
