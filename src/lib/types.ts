export type Channel = "Google" | "Meta" | "TikTok" | "Taboola";

export type RawMetric = {
  id: string;
  date: string;
  channel: Channel;
  campaign: string;
  adSet: string;
  creative: string;
  landingPage: string;
  angle: string;
  spend: number;
  impressions: number;
  clicks: number;
  leads: number;
  revenue: number;
  leadQuality: number;
};

export type MetricRecord = RawMetric & {
  ctr: number;
  cvr: number;
  cpc: number;
  cpl: number;
  roas: number;
};

export type Insight = {
  id: string;
  title: string;
  narrative: string;
  confidence: "high" | "medium" | "low";
  citations: string[];
};

export type ActionType =
  | "scale"
  | "reduce"
  | "pause"
  | "hold"
  | "creative-test"
  | "landing-page-test";

export type OperatorAction = {
  id: string;
  type: ActionType;
  priority: number;
  title: string;
  target: string;
  whyNow: string;
  expectedImpact: string;
  risk: string;
  nextStep: string;
  citations: string[];
};

export type CreativeBrief = {
  id: string;
  audience: string;
  hook: string;
  angle: string;
  proofPoint: string;
  cta: string;
  platformFit: Channel;
  reason: string;
};

export type LandingPageExperiment = {
  id: string;
  page: string;
  symptom: string;
  test: string;
  metric: string;
  reason: string;
};

export type SummaryMetric = {
  spend: number;
  impressions: number;
  clicks: number;
  leads: number;
  revenue: number;
  ctr: number;
  cvr: number;
  cpc: number;
  cpl: number;
  roas: number;
  leadQuality: number;
};

export type AnalysisResult = {
  records: MetricRecord[];
  summary: SummaryMetric;
  byChannel: Array<{ key: Channel; summary: SummaryMetric }>;
  byCampaign: Array<{ key: string; summary: SummaryMetric }>;
  byCreative: Array<{ key: string; summary: SummaryMetric; angle: string }>;
  insights: Insight[];
  actions: OperatorAction[];
  creativeBriefs: CreativeBrief[];
  landingPageExperiments: LandingPageExperiment[];
  memo: string;
};
