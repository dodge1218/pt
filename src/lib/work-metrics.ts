import { z } from "zod";

const count = z.number().int().nonnegative();
const check = z.object({
  name: z.string().trim().min(1).max(200),
  outcome: z.enum(["pass", "fail", "skipped"]),
  evidence: z.string().trim().min(1).max(2000).optional(),
}).strict();

export const reportedMetricsSchema = z.object({
  inputTokens: count.optional(),
  outputTokens: count.optional(),
  cacheReadTokens: count.optional(),
  cacheWrite5mTokens: count.optional(),
  cacheWrite1hTokens: count.optional(),
  elapsedSeconds: count.optional(),
  turns: count.optional(),
  modelCalls: count.optional(),
  toolCalls: count.optional(),
  cost: z.number().nonnegative().optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).optional(),
  costBasis: z.enum(["reported", "estimate", "subscription_equivalent"]).optional(),
  source: z.string().trim().min(1).max(200).optional(),
  checks: z.array(check).max(50).optional(),
}).strict().superRefine((metrics, ctx) => {
  if (Object.keys(metrics).length && !metrics.source) {
    ctx.addIssue({ code: "custom", path: ["source"], message: "Name the source of this report" });
  }
  if ((metrics.cost !== undefined) !== (metrics.currency !== undefined) ||
      (metrics.costBasis !== undefined && metrics.cost === undefined)) {
    ctx.addIssue({ code: "custom", path: ["cost"], message: "Report cost and currency together" });
  }
});

export type ReportedMetrics = z.infer<typeof reportedMetricsSchema>;

// The amount is a suggestion for an owner, never a billing instruction.
export function eligibleReimbursement(metrics: ReportedMetrics, evidenceCount: number): number | null {
  if (metrics.costBasis !== "reported" || metrics.currency !== "USD" ||
      !metrics.cost || !Number.isFinite(metrics.cost) || metrics.cost <= 0 ||
      !metrics.source?.trim() || metrics.source === "[REDACTED]" || evidenceCount < 1 ||
      !((metrics.inputTokens ?? 0) > 0 || (metrics.outputTokens ?? 0) > 0)) return null;
  return metrics.cost;
}

function categories<T extends z.ZodType>(value: T) {
  return z.object({
    input: value, output: value, cache_read: value,
    cache_write_5m: value, cache_write_1h: value,
  });
}

// Only aggregate fields cross the boundary. No prompts, call IDs, tool names,
// filenames, transcripts or per-model rows are forwarded to ProofTicket.
const aggregate = z.object({
  route: z.enum(["api-list", "api-batch", "subscription"]),
  badLines: count.optional(),
  totals: z.object({
    calls: count, prompts: count, toolCalls: count,
    unpricedCalls: count.optional(), laterCardCalls: count.optional(),
    tok: categories(count),
    usd: categories(z.number().nonnegative()).nullish(),
  }),
});

export function fromGateLedger(input: unknown): ReportedMetrics {
  const { route, totals, badLines } = aggregate.parse(input);
  const { tok, usd } = totals;
  const priced = totals.calls > 0 && badLines === 0 &&
    totals.unpricedCalls === 0 && totals.laterCardCalls === 0 && usd;
  return {
    inputTokens: tok.input,
    outputTokens: tok.output,
    cacheReadTokens: tok.cache_read,
    cacheWrite5mTokens: tok.cache_write_5m,
    cacheWrite1hTokens: tok.cache_write_1h,
    turns: totals.prompts,
    modelCalls: totals.calls,
    toolCalls: totals.toolCalls,
    source: "gate-ledger main thread (" + route + ")" + (priced ? "" : ", incomplete pricing or data"),
    ...(priced ? {
      cost: Object.values(priced).reduce((sum, value) => sum + value, 0),
      currency: "USD",
      costBasis: route === "subscription" ? "subscription_equivalent" : "estimate",
    } : {}),
  };
}
