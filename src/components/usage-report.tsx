import type { ReportedMetrics } from "@/lib/work-metrics";

const counters = {
  inputTokens: "Input tokens",
  outputTokens: "Output tokens",
  elapsedSeconds: "Elapsed seconds",
  turns: "Turns",
  modelCalls: "Model calls",
  toolCalls: "Tool calls",
  cacheReadTokens: "Cache read",
  cacheWrite5mTokens: "5m cache write",
  cacheWrite1hTokens: "1h cache write",
};

export function usageFromForm(fd: FormData, criteria: string[]) {
  const source = String(fd.get("source") || "").trim();
  const usage: ReportedMetrics = source ? { source } : {};
  for (const key of Object.keys(counters) as (keyof typeof counters)[]) {
    if (fd.get(key)) usage[key] = Number(fd.get(key));
  }
  if (fd.get("cost")) {
    usage.cost = Number(fd.get("cost"));
    usage.currency = "USD";
    usage.costBasis = fd.get("basis") === "reported" ? "reported" : "estimate";
  }
  const checks = criteria.flatMap((name, i) => {
    const outcome = fd.get("check" + i);
    if (outcome !== "pass" && outcome !== "fail" && outcome !== "skipped")
      return [];
    return [
      {
        name: name.length > 200 ? "Criterion " + (i + 1) : name,
        outcome,
      } as const,
    ];
  });
  if (checks.length) usage.checks = checks;
  return usage;
}

export function UsageFields({ criteria }: { criteria: string[] }) {
  return (
    <details className="pt-usage-form">
      <summary>Report usage and checks</summary>
      <p>
        Optional. Use figures from this run only and leave unknowns blank. A
        turn is one user prompt.
      </p>
      <label>
        Source of figures or checks
        <input
          name="source"
          maxLength={200}
          placeholder="e.g. CLI usage summary and local test run"
        />
      </label>
      <div className="pt-counts">
        {Object.entries(counters)
          .slice(0, 6)
          .map(([key, label]) => (
            <label key={key}>
              {label}
              <input type="number" name={key} min="0" step="1" />
            </label>
          ))}
        <label>
          Token cost (USD)
          <input type="number" min="0" step="any" name="cost" />
        </label>
        <label>
          Cost basis
          <select name="basis">
            <option value="estimate">Estimate</option>
            <option value="reported">Reported charge</option>
          </select>
        </label>
      </div>
      {criteria.map((name, i) => (
        <label key={i}>
          {name}
          <select name={"check" + i}>
            <option value="">Unreported</option>
            <option value="pass">Pass</option>
            <option value="fail">Fail</option>
            <option value="skipped">Skipped</option>
          </select>
        </label>
      ))}
    </details>
  );
}

export function UsageReport({ usage }: { usage: ReportedMetrics }) {
  const cost =
    usage.cost === undefined
      ? "Unreported"
      : (usage.currency || "") + " " + usage.cost;
  const basis =
    usage.costBasis === "estimate"
      ? "Estimated cost"
      : usage.costBasis === "subscription_equivalent"
        ? "List equivalent (subscription)"
        : "Reported cost";
  return (
    <div className="pt-report">
      <h4>Contributor report</h4>
      <dl>
        {Object.entries(counters).map(([key, label], index) => {
          const count = usage[key as keyof typeof counters];
          if (index >= 4 && count === undefined) return null;
          const value =
            count === undefined
              ? "Unreported"
              : key === "elapsedSeconds"
                ? Math.floor(count / 60) + "m " + (count % 60) + "s"
                : count.toLocaleString("en-US");
          return (
            <div key={key}>
              <dt>{key === "elapsedSeconds" ? "Elapsed time" : label}</dt>
              <dd>{value}</dd>
            </div>
          );
        })}
        <div>
          <dt>{basis}</dt>
          <dd>{cost}</dd>
        </div>
      </dl>
      {usage.checks?.map((check, i) => (
        <div className="pt-check" key={i}>
          <b data-outcome={check.outcome}>{check.outcome}</b>
          <span>
            {check.name}
            {check.evidence && <code>{check.evidence}</code>}
          </span>
        </div>
      ))}
      <p>Source · {usage.source || "Unreported"}</p>
    </div>
  );
}
