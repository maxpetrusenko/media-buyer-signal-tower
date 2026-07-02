import { Langfuse } from "langfuse";

type TraceMeta = {
  name: string;
  model?: string;
  inputSummary: string;
};

function canTrace(): boolean {
  return Boolean(
    process.env.LANGFUSE_PUBLIC_KEY &&
      process.env.LANGFUSE_SECRET_KEY &&
      process.env.LANGFUSE_BASE_URL,
  );
}

export async function withLlmTrace<T>(
  meta: TraceMeta,
  run: () => Promise<T>,
): Promise<T> {
  if (!canTrace()) {
    return run();
  }

  const langfuse = new Langfuse({
    baseUrl: process.env.LANGFUSE_BASE_URL,
    publicKey: process.env.LANGFUSE_PUBLIC_KEY,
    secretKey: process.env.LANGFUSE_SECRET_KEY,
  });

  const trace = langfuse.trace({
    input: meta.inputSummary,
    metadata: { model: meta.model },
    name: meta.name,
  });
  const generation = trace.generation({
    input: meta.inputSummary,
    model: meta.model,
    name: "openai",
  });

  try {
    const result = await run();
    generation.end({ output: JSON.stringify(result).slice(0, 8000) });
    await langfuse.flushAsync();
    return result;
  } catch (error) {
    generation.end({
      level: "ERROR",
      statusMessage: error instanceof Error ? error.message : "unknown error",
    });
    await langfuse.flushAsync();
    throw error;
  }
}
