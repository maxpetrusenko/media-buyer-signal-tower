# Media Buyer Signal Tower

AI assisted operating plan for paid media teams.

Live demo: https://media-buyer-signal-tower.vercel.app

Source: https://github.com/maxpetrusenko/media-buyer-signal-tower

## What does this tool do?

Media Buyer Signal Tower turns paid media performance data into a daily action plan. It ingests campaign, creative, and landing page metrics, normalizes KPI math, identifies winners and waste, and produces:

- channel, campaign, ad set, creative, and landing page performance dashboard
- grounded insights with metric citations
- ranked action queue for scale, cut, creative tests, and landing page tests
- creative test briefs
- landing page experiment ideas
- exportable daily operator memo

The demo runs without ad platform credentials. Use **Load demo** for seeded Google, Meta, TikTok, and Taboola data, or upload a CSV with columns such as `channel`, `campaign`, `adSet`, `creative`, `landingPage`, `angle`, `spend`, `impressions`, `clicks`, `leads`, `revenue`, and `leadQuality`.

## Why did you build this one?

It's Today Media wins through paid traffic, lead generation, landing page optimization, reporting, and fast media buyer decisions. A generic copy generator is useful, but the higher value problem is connecting performance data to action. This project focuses on the daily media buyer loop: measure, interpret, decide, test, and repeat.

The MVP avoids brittle platform OAuth and spend writing flows so the reviewer can see value in under a minute. It still leaves obvious production extension points for Google, Meta, Taboola, and TikTok connectors.

## What would you build next full time?

First, I would add read only connectors for Google, Meta, Taboola, and TikTok. Then I would add controlled write flows for campaign QA, creative upload plans, and budget change approvals. After that I would build creative asset ingestion, Slack daily digests, anomaly alerts, landing page variant generation, and closed loop experiment memory so the system learns which hypotheses actually move ROI.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Optional AI/Tracing Env

The app works without secrets using a deterministic analyst engine. If these env vars are present, `/api/analyze` rewrites the operator memo through OpenAI and traces the call through Langfuse.

```bash
OPENAI_API_KEY=
OPENAI_MODEL=gpt-5.3-mini
LANGFUSE_PUBLIC_KEY=
LANGFUSE_SECRET_KEY=
LANGFUSE_BASE_URL=https://cloud.langfuse.com
```

## Safety

- No automatic budget changes.
- No platform write actions in the MVP.
- No real ad platform credentials required.
- Recommendations cite the metric rows that produced them.
