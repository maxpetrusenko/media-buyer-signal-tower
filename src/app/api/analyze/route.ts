import OpenAI from "openai";
import { NextResponse } from "next/server";
import { analyzeRows } from "@/lib/analytics";
import { withLlmTrace } from "@/lib/llm-tracing";
import { sampleRows } from "@/lib/sample-data";
import type { RawMetric } from "@/lib/types";

export async function POST(request: Request) {
  const body = (await request.json()) as { rows?: RawMetric[] };
  const rows = Array.isArray(body.rows) && body.rows.length > 0 ? body.rows : sampleRows;
  const fallback = analyzeRows(rows);

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({
      ...fallback,
      mode: "deterministic",
    });
  }

  const model = process.env.OPENAI_MODEL ?? "gpt-5.3-mini";

  const llmSummary = await withLlmTrace(
    {
      inputSummary: `${rows.length} paid media rows, ${fallback.actions.length} generated actions`,
      model,
      name: "media-buyer-analysis",
    },
    async () => {
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const response = await client.responses.create({
        input: [
          {
            content:
              "You are a performance marketing operator. Rewrite this memo to be sharper, preserving all cited metrics and not inventing facts.",
            role: "system",
          },
          {
            content: fallback.memo,
            role: "user",
          },
        ],
        model,
      });

      return response.output_text;
    },
  );

  return NextResponse.json({
    ...fallback,
    memo: llmSummary,
    mode: "openai",
  });
}
