import type {
  AnalysisResult,
  Channel,
  CreativeBrief,
  Insight,
  LandingPageExperiment,
  MetricRecord,
  OperatorAction,
  RawMetric,
  SummaryMetric,
} from "./types";

const money = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 0,
  style: "currency",
});

const pct = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
  style: "percent",
});

function safeDivide(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : numerator / denominator;
}

export function normalizeRows(rows: RawMetric[]): MetricRecord[] {
  return rows.map((row) => ({
    ...row,
    ctr: safeDivide(row.clicks, row.impressions),
    cvr: safeDivide(row.leads, row.clicks),
    cpc: safeDivide(row.spend, row.clicks),
    cpl: safeDivide(row.spend, row.leads),
    roas: safeDivide(row.revenue, row.spend),
  }));
}

export function summarize(records: MetricRecord[]): SummaryMetric {
  const total = records.reduce(
    (acc, row) => ({
      spend: acc.spend + row.spend,
      impressions: acc.impressions + row.impressions,
      clicks: acc.clicks + row.clicks,
      leads: acc.leads + row.leads,
      revenue: acc.revenue + row.revenue,
      leadQuality: acc.leadQuality + row.leadQuality * row.leads,
    }),
    {
      spend: 0,
      impressions: 0,
      clicks: 0,
      leads: 0,
      revenue: 0,
      leadQuality: 0,
    },
  );

  return {
    ...total,
    ctr: safeDivide(total.clicks, total.impressions),
    cvr: safeDivide(total.leads, total.clicks),
    cpc: safeDivide(total.spend, total.clicks),
    cpl: safeDivide(total.spend, total.leads),
    roas: safeDivide(total.revenue, total.spend),
    leadQuality: safeDivide(total.leadQuality, total.leads),
  };
}

function groupBy<K extends string>(
  records: MetricRecord[],
  getKey: (record: MetricRecord) => K,
) {
  const groups = new Map<K, MetricRecord[]>();
  records.forEach((record) => {
    const key = getKey(record);
    groups.set(key, [...(groups.get(key) ?? []), record]);
  });
  return Array.from(groups.entries()).map(([key, values]) => ({
    key,
    records: values,
    summary: summarize(values),
  }));
}

function citation(row: MetricRecord): string {
  return `${row.channel} / ${row.campaign} / ${row.creative}: ${money.format(row.spend)} spend, ${row.leads} leads, ${money.format(row.cpl)} CPL, ${row.roas.toFixed(1)}x ROAS`;
}

function topBy<T>(items: T[], score: (item: T) => number, count: number): T[] {
  return [...items].sort((a, b) => score(b) - score(a)).slice(0, count);
}

export function analyzeRows(inputRows: RawMetric[]): AnalysisResult {
  const records = normalizeRows(inputRows);
  const summary = summarize(records);
  const byChannel = groupBy(records, (row) => row.channel).map(
    ({ key, summary: groupedSummary }) => ({ key, summary: groupedSummary }),
  );
  const byCampaign = groupBy(records, (row) => row.campaign)
    .map(({ key, summary: groupedSummary }) => ({ key, summary: groupedSummary }))
    .sort((a, b) => b.summary.spend - a.summary.spend);
  const byCreative = groupBy(records, (row) => row.creative)
    .map(({ key, records: groupedRecords, summary: groupedSummary }) => ({
      angle: groupedRecords[0]?.angle ?? "mixed",
      key,
      summary: groupedSummary,
    }))
    .sort((a, b) => b.summary.revenue - a.summary.revenue);

  const insights = generateInsights(records, summary);
  const actions = generateActions(records, summary);
  const creativeBriefs = generateCreativeBriefs(records);
  const landingPageExperiments = generateLandingPageExperiments(records, summary);
  const memo = generateMemo(summary, insights, actions, creativeBriefs, landingPageExperiments);

  return {
    actions,
    byCampaign,
    byChannel,
    byCreative,
    creativeBriefs,
    insights,
    landingPageExperiments,
    memo,
    records,
    summary,
  };
}

function generateInsights(records: MetricRecord[], summary: SummaryMetric): Insight[] {
  const winners = topBy(records, (row) => row.roas * row.leads * row.leadQuality, 2);
  const waste = topBy(records, (row) => row.spend * (summary.cpl / Math.max(row.cpl, 1)) * -1, 2);
  const highIntent = topBy(records, (row) => row.cvr * row.leadQuality, 1);
  const clickLeak = topBy(records, (row) => row.ctr / Math.max(row.cvr, 0.001), 1);

  return [
    {
      citations: winners.map(citation),
      confidence: "high",
      id: "insight-scale-winners",
      narrative: `${winners.map((row) => row.creative).join(" and ")} are converting with above average lead quality and efficient payback. Treat these as budget expansion candidates before launching new angles.`,
      title: "Scale is hiding in proven creative, not new volume",
    },
    {
      citations: waste.map(citation),
      confidence: "medium",
      id: "insight-trim-waste",
      narrative: `${waste.map((row) => row.creative).join(" and ")} consume material spend while lagging on CPL or lead quality. Trim budget until the offer or page is repaired.`,
      title: "Two creatives are buying expensive learning",
    },
    {
      citations: highIntent.map(citation),
      confidence: "high",
      id: "insight-search-quality",
      narrative: `${highIntent[0]?.campaign ?? "Search"} shows high intent demand with strong lead quality. This should become the benchmark for downstream value, not just lead volume.`,
      title: "Search intent is setting the quality bar",
    },
    {
      citations: clickLeak.map(citation),
      confidence: "medium",
      id: "insight-landing-leak",
      narrative: `${clickLeak[0]?.creative ?? "One creative"} earns clicks but loses too much traffic after the click. The likely issue is message match or qualification friction on the page.`,
      title: "A click-to-lead leak needs a landing page test",
    },
  ];
}

function generateActions(records: MetricRecord[], summary: SummaryMetric): OperatorAction[] {
  const actions = records.flatMap((row): OperatorAction[] => {
    const rowCitation = [citation(row)];
    const list: OperatorAction[] = [];

    if (row.roas > summary.roas * 1.2 && row.leadQuality >= 80) {
      list.push({
        citations: rowCitation,
        expectedImpact: "Increase qualified lead volume without changing the offer.",
        id: `scale-${row.id}`,
        nextStep: `Raise ${row.campaign} / ${row.adSet} budget by 15% and monitor CPL for 24 hours.`,
        priority: 95,
        risk: "Watch for frequency fatigue and rising CPC.",
        target: `${row.campaign} / ${row.creative}`,
        title: `Scale ${row.creative}`,
        type: "scale",
        whyNow: `${row.roas.toFixed(1)}x ROAS and ${Math.round(row.leadQuality)} quality score beat account average.`,
      });
    }

    if (row.cpl > summary.cpl * 1.25 || row.leadQuality < 60) {
      list.push({
        citations: rowCitation,
        expectedImpact: "Recover spend for winners while preserving learnings.",
        id: `reduce-${row.id}`,
        nextStep: `Cut budget 30% and launch one replacement creative around ${row.angle}.`,
        priority: 86,
        risk: "May reduce cheap top funnel signal if downstream quality improves later.",
        target: `${row.campaign} / ${row.creative}`,
        title: `Reduce ${row.creative}`,
        type: "reduce",
        whyNow: `${money.format(row.cpl)} CPL or ${Math.round(row.leadQuality)} quality score trails the blended benchmark.`,
      });
    }

    if (row.ctr > summary.ctr * 1.15 && row.cvr < summary.cvr * 0.75) {
      list.push({
        citations: rowCitation,
        expectedImpact: "Convert already earned clicks into more leads.",
        id: `page-${row.id}`,
        nextStep: `Create a ${row.landingPage} variant that repeats the creative hook above the fold.`,
        priority: 82,
        risk: "If traffic intent is weak, page changes will not fix lead quality.",
        target: row.landingPage,
        title: `Run message match test for ${row.landingPage}`,
        type: "landing-page-test",
        whyNow: `${pct.format(row.ctr)} CTR is strong, but ${pct.format(row.cvr)} CVR trails the account.`,
      });
    }

    if (row.roas > 2.5 && row.ctr < summary.ctr) {
      list.push({
        citations: rowCitation,
        expectedImpact: "Unlock more volume from a profitable but under clicked angle.",
        id: `creative-${row.id}`,
        nextStep: `Write 3 hooks that make the ${row.angle} promise visible in the first 2 seconds.`,
        priority: 76,
        risk: "Higher CTR can dilute intent if hooks get too broad.",
        target: row.creative,
        title: `Generate new hooks for ${row.angle}`,
        type: "creative-test",
        whyNow: `${row.roas.toFixed(1)}x ROAS proves value, but CTR is below average.`,
      });
    }

    return list;
  });

  return topBy(actions, (action) => action.priority, 10);
}

function generateCreativeBriefs(records: MetricRecord[]): CreativeBrief[] {
  return topBy(records, (row) => row.roas * row.leadQuality, 4).map((row, index) => ({
    audience: row.adSet,
    cta: index % 2 === 0 ? "Check eligibility" : "Compare your options",
    hook: hooksFor(row.angle, row.channel)[index % 3],
    id: `brief-${row.id}`,
    angle: row.angle,
    platformFit: row.channel,
    proofPoint: `${row.leads} leads at ${money.format(row.cpl)} CPL with ${Math.round(row.leadQuality)} lead quality.`,
    reason: `This brief extends a profitable angle from ${row.creative} without changing the core offer.`,
  }));
}

function hooksFor(angle: string, channel: Channel): string[] {
  const leadIn = channel === "TikTok" ? "POV:" : "Before you apply:";
  return [
    `${leadIn} the hidden cost behind ${angle}`,
    `Most people miss this ${angle} check`,
    `A 30 second way to pressure test ${angle}`,
  ];
}

function generateLandingPageExperiments(
  records: MetricRecord[],
  summary: SummaryMetric,
): LandingPageExperiment[] {
  return topBy(records, (row) => row.clicks * Math.max(summary.cvr - row.cvr, 0), 4).map((row) => ({
    id: `lp-${row.id}`,
    metric: "Lead conversion rate and lead quality",
    page: row.landingPage,
    reason: `${row.creative} produces ${row.clicks.toLocaleString()} clicks but only ${pct.format(row.cvr)} CVR.`,
    symptom:
      row.ctr > summary.ctr
        ? "High click interest, weak form completion"
        : "Traffic volume exists, but page is not creating enough qualified leads",
    test: `Above the fold message match variant using the "${row.angle}" promise, with one extra qualification question.`,
  }));
}

function generateMemo(
  summary: SummaryMetric,
  insights: Insight[],
  actions: OperatorAction[],
  briefs: CreativeBrief[],
  experiments: LandingPageExperiment[],
): string {
  const topActions = actions.slice(0, 5).map((action) => `- ${action.title}: ${action.nextStep}`);
  const topBriefs = briefs.slice(0, 3).map((brief) => `- ${brief.platformFit}: ${brief.hook}`);
  const topExperiments = experiments.slice(0, 3).map((experiment) => `- ${experiment.page}: ${experiment.test}`);

  return [
    `Daily operator memo`,
    ``,
    `Blended performance: ${money.format(summary.spend)} spend, ${summary.leads} leads, ${money.format(summary.cpl)} CPL, ${summary.roas.toFixed(1)}x ROAS, ${Math.round(summary.leadQuality)} lead quality.`,
    ``,
    `What changed`,
    `- ${insights[0]?.title ?? "Performance pattern detected"}: ${insights[0]?.narrative ?? "Review the action queue."}`,
    `- ${insights[1]?.title ?? "Spend allocation needs review"}: ${insights[1]?.narrative ?? "Trim underperformers before scaling."}`,
    ``,
    `Recommended actions`,
    ...topActions,
    ``,
    `Creative tests`,
    ...topBriefs,
    ``,
    `Landing page tests`,
    ...topExperiments,
    ``,
    `Open questions`,
    `- Which lead source has best downstream close rate?`,
    `- Are low quality leads coming from offer mismatch or post click form friction?`,
  ].join("\n");
}

export const formatMoney = (value: number) => money.format(value);
export const formatPercent = (value: number) => pct.format(value);
