#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const failures = [];

const requiredFiles = [
  "README.md",
  "PRD.md",
  "src/lib/sample-agent.json",
  "src/lib/sample-ticket.json",
  "scripts/demo-ticket.ts",
  "public/transit.webp",
  "docs/MARKET-AND-POSITIONING.md",
  "docs/PRODUCT-TECHNICAL-ASSESSMENT.md",
  "docs/decisions/ADR-2026-12-12-portable-review-ledger.md",
  "docs/API.md",
  "docs/CONTRIBUTIONS.md",
  "docs/MCP.md",
  "docs/ALPHA-DEPLOYMENT.md",
  "docs/PUBLIC-RELEASE-CHECKLIST.md",
  "docs/DOCTRINE.md",
  "docs/AGENT-HANDOFF-PROOFTICKET.md",
  "docs/SUBMISSION-PACKET.md",
  "docs/DEVPOST-DRAFT.md",
  "docs/ARTICLE.md",
  "docs/DEMO-ASSETS.md",
  "docs/JSON-SCHEMA.md",
  "docs/WORKFLOWS.md",
  "docs/ROADMAP.md",
  "schemas/work-packet-v1.schema.json",
  "schemas/work-receipt-v1.schema.json",
  "examples/five-minute-demo/handoff-packet.json",
  "examples/five-minute-demo/claim.json",
  "examples/five-minute-demo/submission.json",
  "examples/five-minute-demo/review.json",
  "outputs/TEST_REPORT.md",
  "examples/five-minute-demo/README.md",
  "examples/five-minute-demo/agent-ticket-with-evidence.json",
  "examples/five-minute-demo/print-demo-commands.sh",
  "examples/github-webhook/pull-request-opened.json",
  "scripts/mcp-server.mjs",
  "scripts/smoke-mcp-server.mjs",
  "scripts/register-agent.mjs",
  "scripts/create-agent-action.mjs",
  "scripts/list-agent-actions.mjs",
  "scripts/resolve-agent-action.mjs",
  "scripts/inspect-agent-action.mjs",
  "scripts/export-ticket-evidence.mjs",
  "scripts/work-packet.ts",
  "tests/handoff.test.ts",
  "scripts/test-handoff.mjs",
  "scripts/list-deletion-requests.mjs",
  "outputs/ui-screenshots/proofticket-signed-review.jpg",
  "outputs/ui-screenshots/proofticket-home-desktop.jpg",
  "outputs/ui-screenshots/proofticket-home-mobile.jpg",
  "outputs/ui-screenshots/proofticket-demo-review-desktop.jpg",
];

const requiredScripts = [
  "demo:ticket",
  "setup:local",
  "setup:postgres",
  "health",
  "proofticket:agent-register",
  "proofticket:agent",
  "proofticket:actions",
  "proofticket:action",
  "proofticket:receipt",
  "proofticket:evidence",
  "proofticket:deletion-requests",
  "proofticket:work",
  "test:handoff",
  "mcp:server",
  "mcp:smoke",
  "github:webhook:demo",
  "smoke:redaction",
  "preflight:production",
];

const requiredReadmePhrases = [
  "Ticket the improvement",
  "Portable work packets",
  "Five-minute local workflow",
  "Run the local MCP adapter",
  "Hosted alpha runbook",
  "API reference",
];

const forbiddenPattern = new RegExp(
  [
    ["ka", "iros"].join(""),
    ["KA", "IROS"].join(""),
    "Ryan",
    "Colin",
    "DNP",
    "/home/yin",
    "DreamSiteBuilders",
    "\u03ba\u03b1\u03b9\u03c1\u03cc\u03c2",
    "ancient Greek",
    "coordinate\\.dev",
    "coordinate</Link>",
    ">coordinate<",
    "no MCP/A2A protocol adapter yet",
  ].join("|"),
  "im"
);
const scanRoots = [
  "README.md",
  "docs",
  "examples",
  "scripts",
  "src",
  "prisma",
  "package.json",
  "schemas",
  "tests",
  "outputs",
  ".env.example",
  ".env.postgres.example",
  ".github",
];
const ignoredDirectories = new Set(["node_modules", ".next", ".next.bak-20260506-181612", ".git"]);

for (const file of requiredFiles) {
  if (!existsSync(resolve(root, file))) failures.push(`Missing required file: ${file}`);
}

const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
for (const script of requiredScripts) {
  if (!packageJson.scripts?.[script]) failures.push(`Missing package script: ${script}`);
}

const readme = readFileSync(resolve(root, "README.md"), "utf8");
for (const phrase of requiredReadmePhrases) {
  if (!readme.includes(phrase)) failures.push(`README missing phrase: ${phrase}`);
}

for (const file of listScanFiles()) {
  const text = readFileSync(resolve(root, file), "utf8");
  if (forbiddenPattern.test(text)) failures.push(`Forbidden private/stale string found in: ${file}`);
}

if (failures.length > 0) {
  console.error("Demo readiness failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      ok: true,
      checkedFileCount: requiredFiles.length,
      checkedScriptCount: requiredScripts.length,
    },
    null,
    2
  )
);

function listScanFiles() {
  return scanRoots.flatMap((entry) => walk(entry));
}

function walk(entry) {
  const path = resolve(root, entry);
  if (!existsSync(path)) return [];

  const stat = statSync(path);
  if (stat.isDirectory()) {
    if (ignoredDirectories.has(entry.split("/").pop() || "")) return [];
    return readdirSync(path).flatMap((child) => walk(`${entry}/${child}`));
  }

  if (!stat.isFile()) return [];
  if (entry.endsWith(".tsbuildinfo")) return [];
  if (entry === "scripts/check-demo-readiness.mjs") return [];
  if (isLikelyBinary(entry)) return [];
  return [entry];
}

function isLikelyBinary(entry) {
  return /\.(png|jpg|jpeg|gif|webp|ico|pdf|sqlite|db)$/i.test(entry);
}
