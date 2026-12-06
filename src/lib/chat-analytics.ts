import { env as workerBindings } from "cloudflare:workers";

export type QuestionOutcome = "age" | "cached" | "answered" | "unknown";

type AnalyticsEngineDataset = {
  writeDataPoint: (event: {
    blobs?: string[];
    doubles?: number[];
    indexes?: string[];
  }) => void;
};

function getAnalyticsDataset(): AnalyticsEngineDataset | null {
  const binding = workerBindings[
    "CHAT_ANALYTICS" as keyof typeof workerBindings
  ];
  if (
    binding &&
    typeof binding === "object" &&
    "writeDataPoint" in binding &&
    typeof (binding as AnalyticsEngineDataset).writeDataPoint === "function"
  ) {
    return binding as AnalyticsEngineDataset;
  }
  return null;
}

/** Fire-and-forget Analytics Engine write. Safe when the binding is missing. */
export function writeChatAnalytics(input: {
  ownerId: string;
  outcome: QuestionOutcome;
  questionNormalized: string;
}): void {
  try {
    const dataset = getAnalyticsDataset();
    if (!dataset) return;
    dataset.writeDataPoint({
      blobs: [input.outcome, input.questionNormalized],
      doubles: [1],
      indexes: [input.ownerId],
    });
  } catch {
    // Never fail chat on analytics.
  }
}
