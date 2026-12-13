export interface ReceiptArtifactSummaryInput {
  model?: string | null;
  inputTokens?: number | null;
  outputTokens?: number | null;
  contextSavedTokens?: number | null;
  costUsd?: number | null;
}

export interface ProfileProofStats {
  ticketCount: number;
  receiptCount: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  contextSavedTokens: number;
  costUsd: number;
  mostUsedModel: string | null;
  deliveryMode: string | null;
  activeWindow: string | null;
}

export function buildProfileProofStats({
  ticketCount,
  artifacts,
  deliveryMode,
  activeStart,
  activeEnd,
}: {
  ticketCount: number;
  artifacts: ReceiptArtifactSummaryInput[];
  deliveryMode?: string | null;
  activeStart?: string | null;
  activeEnd?: string | null;
}): ProfileProofStats {
  const modelCounts = new Map<string, number>();

  const totals = artifacts.reduce<{
    inputTokens: number;
    outputTokens: number;
    contextSavedTokens: number;
    costUsd: number;
  }>(
    (acc, artifact) => {
      if (artifact.model) {
        modelCounts.set(artifact.model, (modelCounts.get(artifact.model) || 0) + 1);
      }

      acc.inputTokens += artifact.inputTokens || 0;
      acc.outputTokens += artifact.outputTokens || 0;
      acc.contextSavedTokens += artifact.contextSavedTokens || 0;
      acc.costUsd += artifact.costUsd || 0;

      return acc;
    },
    {
      inputTokens: 0,
      outputTokens: 0,
      contextSavedTokens: 0,
      costUsd: 0,
    }
  );

  const mostUsedModel =
    [...modelCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  return {
    ticketCount,
    receiptCount: artifacts.length,
    inputTokens: totals.inputTokens,
    outputTokens: totals.outputTokens,
    totalTokens: totals.inputTokens + totals.outputTokens,
    contextSavedTokens: totals.contextSavedTokens,
    costUsd: totals.costUsd,
    mostUsedModel,
    deliveryMode: deliveryMode || null,
    activeWindow:
      activeStart && activeEnd ? `${activeStart}\u2013${activeEnd}` : null,
  };
}
