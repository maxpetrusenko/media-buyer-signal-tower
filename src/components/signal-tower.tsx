"use client";

import { useMemo, useState } from "react";
import Papa from "papaparse";
import {
  ArrowDownRight,
  ArrowUpRight,
  ClipboardList,
  Download,
  FileUp,
  FlaskConical,
  Lightbulb,
  Loader2,
  Radar,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { analyzeRows, formatMoney, formatPercent } from "@/lib/analytics";
import { sampleRows } from "@/lib/sample-data";
import type { AnalysisResult, Channel, RawMetric, SummaryMetric } from "@/lib/types";

const channels: Channel[] = ["Google", "Meta", "TikTok", "Taboola"];

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return 0;
  const parsed = Number(value.replace(/[$,%]/g, "").trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

function toChannel(value: unknown): Channel {
  const text = String(value ?? "").toLowerCase();
  return channels.find((channel) => channel.toLowerCase() === text) ?? "Meta";
}

function parseRows(rows: Record<string, unknown>[]): RawMetric[] {
  return rows
    .filter((row) => row.channel || row.campaign || row.spend)
    .map((row, index) => ({
      adSet: String(row.adSet ?? row.ad_set ?? row.adset ?? "Unmapped ad set"),
      angle: String(row.angle ?? row.hook ?? "unknown angle"),
      campaign: String(row.campaign ?? "Unmapped campaign"),
      channel: toChannel(row.channel),
      clicks: toNumber(row.clicks),
      creative: String(row.creative ?? row.ad ?? "Unmapped creative"),
      date: String(row.date ?? new Date().toISOString().slice(0, 10)),
      id: `csv-${index}`,
      impressions: toNumber(row.impressions),
      landingPage: String(row.landingPage ?? row.landing_page ?? row.page ?? "unmapped-page"),
      leadQuality: toNumber(row.leadQuality ?? row.lead_quality ?? 70),
      leads: toNumber(row.leads ?? row.conversions),
      revenue: toNumber(row.revenue ?? row.value),
      spend: toNumber(row.spend ?? row.cost),
    }));
}

function MetricCard({
  label,
  value,
  delta,
  intent = "neutral",
}: {
  label: string;
  value: string;
  delta: string;
  intent?: "good" | "bad" | "neutral";
}) {
  return (
    <section className="metric-card">
      <p>{label}</p>
      <strong>{value}</strong>
      <span className={intent}>{delta}</span>
    </section>
  );
}

function ChannelRow({ item, maxSpend }: { item: { key: Channel; summary: SummaryMetric }; maxSpend: number }) {
  const width = Math.max(8, (item.summary.spend / maxSpend) * 100);
  return (
    <div className="channel-row">
      <div>
        <strong>{item.key}</strong>
        <span>{formatMoney(item.summary.spend)} spend</span>
      </div>
      <div className="bar-track" aria-label={`${item.key} spend share`}>
        <span style={{ width: `${width}%` }} />
      </div>
      <b>{item.summary.roas.toFixed(1)}x</b>
    </div>
  );
}

export function SignalTower() {
  const [rows, setRows] = useState<RawMetric[]>(sampleRows);
  const [analysis, setAnalysis] = useState<AnalysisResult>(() => analyzeRows(sampleRows));
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [status, setStatus] = useState("Demo dataset loaded");

  const maxSpend = useMemo(
    () => Math.max(...analysis.byChannel.map((item) => item.summary.spend), 1),
    [analysis.byChannel],
  );

  async function runAnalysis(nextRows = rows) {
    setIsAnalyzing(true);
    setStatus("Analyzing paid media rows");
    try {
      const response = await fetch("/api/analyze", {
        body: JSON.stringify({ rows: nextRows }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const nextAnalysis = (await response.json()) as AnalysisResult & { mode?: string };
      setRows(nextRows);
      setAnalysis(nextAnalysis);
      setStatus(nextAnalysis.mode === "openai" ? "OpenAI memo generated" : "Deterministic analysis generated");
    } catch {
      setAnalysis(analyzeRows(nextRows));
      setStatus("Local fallback analysis generated");
    } finally {
      setIsAnalyzing(false);
    }
  }

  function loadDemo() {
    void runAnalysis(sampleRows);
  }

  function uploadCsv(file: File | null) {
    if (!file) return;
    Papa.parse<Record<string, unknown>>(file, {
      complete: (result) => {
        const parsed = parseRows(result.data);
        void runAnalysis(parsed.length ? parsed : sampleRows);
      },
      header: true,
      skipEmptyLines: true,
    });
  }

  function downloadMemo() {
    const blob = new Blob([analysis.memo], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "media-buyer-operator-memo.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <span className="eyebrow"><Radar size={16} /> Media Buyer Signal Tower</span>
          <h1>Daily operating plan for paid media teams.</h1>
          <p>
            Upload campaign exports or run the demo. The engine normalizes metrics, cites evidence,
            and turns performance data into budget moves, creative briefs, and landing page tests.
          </p>
        </div>
        <div className="controls" aria-label="Dashboard controls">
          <button type="button" onClick={loadDemo}>
            <RefreshCw size={18} /> Load demo
          </button>
          <label className="file-control">
            <FileUp size={18} /> Upload CSV
            <input accept=".csv" type="file" onChange={(event) => uploadCsv(event.target.files?.[0] ?? null)} />
          </label>
          <button type="button" onClick={() => void runAnalysis()}>
            {isAnalyzing ? <Loader2 className="spin" size={18} /> : <Sparkles size={18} />}
            Analyze
          </button>
        </div>
      </header>

      <section className="status-line">
        <ShieldCheck size={18} />
        <span>{status}</span>
        <b>{analysis.records.length} rows</b>
      </section>

      <section className="metrics-grid" aria-label="Headline paid media KPIs">
        <MetricCard label="Spend" value={formatMoney(analysis.summary.spend)} delta="budget deployed" />
        <MetricCard label="Leads" value={analysis.summary.leads.toLocaleString()} delta={`${Math.round(analysis.summary.leadQuality)} quality`} intent="good" />
        <MetricCard label="CPL" value={formatMoney(analysis.summary.cpl)} delta={`${formatPercent(analysis.summary.cvr)} CVR`} />
        <MetricCard label="ROAS" value={`${analysis.summary.roas.toFixed(1)}x`} delta={`${formatPercent(analysis.summary.ctr)} CTR`} intent="good" />
      </section>

      <section className="workbench">
        <div className="panel span-7">
          <div className="panel-heading">
            <h2>Channel performance</h2>
            <span>Spend share and blended return</span>
          </div>
          <div className="channel-list">
            {analysis.byChannel.map((item) => (
              <ChannelRow item={item} key={item.key} maxSpend={maxSpend} />
            ))}
          </div>
        </div>

        <div className="panel span-5">
          <div className="panel-heading">
            <h2>Grounded insights</h2>
            <span>Facts separated from hypotheses</span>
          </div>
          <div className="insight-list">
            {analysis.insights.map((insight) => (
              <article key={insight.id}>
                <div>
                  <Lightbulb size={17} />
                  <strong>{insight.title}</strong>
                </div>
                <p>{insight.narrative}</p>
                <small>{insight.confidence} confidence · {insight.citations[0]}</small>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="panel detail-panel">
        <div className="panel-heading">
          <h2>Campaign detail</h2>
          <span>Channel, ad set, creative, page, spend, leads, CPL, ROAS</span>
        </div>
        <div className="detail-table" role="table" aria-label="Campaign performance detail">
          <div className="detail-row detail-head" role="row">
            <span>Channel</span>
            <span>Campaign</span>
            <span>Ad set</span>
            <span>Creative</span>
            <span>Page</span>
            <span>Spend</span>
            <span>Leads</span>
            <span>CPL</span>
            <span>ROAS</span>
          </div>
          {analysis.records
            .slice()
            .sort((a, b) => b.spend - a.spend)
            .map((record) => (
              <div className="detail-row" key={record.id} role="row">
                <span>{record.channel}</span>
                <span>{record.campaign}</span>
                <span>{record.adSet}</span>
                <span>{record.creative}</span>
                <span>{record.landingPage}</span>
                <b>{formatMoney(record.spend)}</b>
                <b>{record.leads}</b>
                <b>{formatMoney(record.cpl)}</b>
                <b>{record.roas.toFixed(1)}x</b>
              </div>
            ))}
        </div>
      </section>

      <section className="workbench">
        <div className="panel span-7">
          <div className="panel-heading">
            <h2>Action queue</h2>
            <span>Ranked scale, cut, page, and creative moves</span>
          </div>
          <div className="action-list">
            {analysis.actions.map((action) => (
              <article key={action.id}>
                <span className={`action-type ${action.type}`}>
                  {action.type === "scale" ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                  {action.type.replaceAll("-", " ")}
                </span>
                <div>
                  <strong>{action.title}</strong>
                  <p>{action.whyNow}</p>
                  <small>{action.nextStep}</small>
                </div>
                <b>{action.priority}</b>
              </article>
            ))}
          </div>
        </div>

        <div className="panel span-5 memo-panel">
          <div className="panel-heading">
            <h2>Operator memo</h2>
            <button type="button" onClick={downloadMemo}>
              <Download size={16} /> Export
            </button>
          </div>
          <pre>{analysis.memo}</pre>
        </div>
      </section>

      <section className="workbench">
        <div className="panel span-6">
          <div className="panel-heading">
            <h2>Creative briefs</h2>
            <span>New tests from proven angles</span>
          </div>
          <div className="brief-grid">
            {analysis.creativeBriefs.map((brief) => (
              <article key={brief.id}>
                <ClipboardList size={18} />
                <strong>{brief.hook}</strong>
                <p>{brief.reason}</p>
                <small>{brief.platformFit} · {brief.cta}</small>
              </article>
            ))}
          </div>
        </div>

        <div className="panel span-6">
          <div className="panel-heading">
            <h2>Landing page tests</h2>
            <span>Fix post click leaks</span>
          </div>
          <div className="brief-grid">
            {analysis.landingPageExperiments.map((experiment) => (
              <article key={experiment.id}>
                <FlaskConical size={18} />
                <strong>{experiment.page}</strong>
                <p>{experiment.test}</p>
                <small>{experiment.symptom}</small>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
