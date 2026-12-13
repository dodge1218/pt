#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { loadLocalEnv } from "./lib/env.mjs";
import { fromGateLedger } from "../src/lib/work-metrics";
import type { WorkActor } from "../src/lib/handoff";

let prisma: (typeof import("../src/lib/prisma"))["prisma"];
let handoff: typeof import("../src/lib/handoff");

async function main() {
  loadLocalEnv();
  ({ prisma } = await import("../src/lib/prisma"));
  handoff = await import("../src/lib/handoff");
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.command) {
    printHelp();
    return;
  }
  const allowedCommands = new Set(["create", "inspect", "export", "claim", "clarify", "answer", "handoff", "submit", "review", "abandon"]);
  if (typeof args.command !== "string" || !allowedCommands.has(args.command)) {
    throw new handoff.HandoffError("Unknown work-packet command");
  }
  if ("gate-ledger" in args && args.command !== "submit") {
    throw new handoff.HandoffError("--gate-ledger is only available for submit");
  }
  const actor = await resolveActor(args);
  if (args.command === "create") {
    if (actor.kind !== "HUMAN") throw new handoff.HandoffError("Only a human owner can create a work packet", 403);
    const idempotencyValue = args["idempotency-key"];
    const idempotencyKey = typeof idempotencyValue === "string" ? idempotencyValue : "";
    const packet = await handoff.createWorkPacket(actor.id, readInput(args), idempotencyKey);
    writeOutput(JSON.stringify({ ticketId: packet.ticketId, packetId: packet.id, state: packet.state, revision: packet.revision }, null, 2) + "\n", args.output);
    return;
  }

  const ticketId = required(args, "ticket-id");
  if (args.command === "inspect") {
    const packet = await handoff.getWorkPacket(ticketId, actor);
    writeOutput(JSON.stringify(packet, null, 2) + "\n", args.output);
    return;
  }
  if (args.command === "export") {
    writeOutput(await handoff.exportWorkReceipt(ticketId, actor), args.output);
    return;
  }

  const idempotencyValue = args["idempotency-key"];
  const idempotencyKey = typeof idempotencyValue === "string" ? idempotencyValue : "";
  if (!idempotencyKey) throw new handoff.HandoffError("Set --idempotency-key so a retry cannot create a second event");
  const result = await handoff.transitionWorkPacket({
    ticketId,
    actor,
    command: args.command as import("../src/lib/handoff").HandoffCommandName,
    idempotencyKey,
    input: readInput(args),
  });
  writeOutput(JSON.stringify({
    ticketId,
    packetId: result.packet.id,
    state: result.packet.state,
    revision: result.packet.revision,
    currentSubmission: result.packet.currentSubmission,
    idempotent: Boolean(result.idempotent),
    expired: Boolean(result.expired),
  }, null, 2) + "\n", args.output);
}

function parseArgs(values: string[]) {
  const result: Record<string, string | boolean> = {};
  let index = 0;
  if (values[0] && !values[0].startsWith("-")) result.command = values[index++];
  while (index < values.length) {
    const key = values[index++];
    if (!key.startsWith("--")) throw new handoff.HandoffError("Unexpected argument: " + key);
    const name = key.slice(2);
    const next = values[index];
    if (!next || next.startsWith("--")) result[name] = true;
    else result[name] = values[index++];
  }
  return result;
}

function readInput(args: Record<string, string | boolean>) {
  const input = readCommand(args);
  if (!("gate-ledger" in args)) return input;
  const file = required(args, "gate-ledger");
  const metrics = input?.reportedMetrics ?? {};
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      typeof metrics !== "object" || Array.isArray(metrics) ||
      Object.keys(metrics).some((key) => !["elapsedSeconds", "checks"].includes(key))) {
    throw new handoff.HandoffError("With --gate-ledger, only elapsedSeconds and checks can be added to reportedMetrics");
  }
  try {
    const aggregate = JSON.parse(readFileSync(file, "utf8"));
    const imported = fromGateLedger(aggregate);
    const supplemental = Object.keys(metrics).sort();
    const source = supplemental.length
      ? imported.source + "; self-reported " + supplemental.join(", ")
      : imported.source;
    return { ...input, reportedMetrics: { ...metrics, ...imported, source } };
  } catch {
    throw new handoff.HandoffError("Could not read a gate-ledger --json summary. Use an aggregate JSON file, never a transcript.");
  }
}

function readCommand(args: Record<string, string | boolean>) {
  const inputPath = args["input-file"];
  if (typeof inputPath === "string") return JSON.parse(readFileSync(inputPath, "utf8"));
  const inputText = readFileSync(0, "utf8");
  if (!inputText.trim()) throw new handoff.HandoffError("Pass --input-file or pipe a JSON input");
  return JSON.parse(inputText);
}

async function resolveActor(args: Record<string, string | boolean>): Promise<WorkActor> {
  if (args["actor-email"] || args["agent-key"]) {
    throw new handoff.HandoffError("Do not pass actor identities or API keys as command arguments; use the local operator env setting or agent key env setting");
  }
  const rawKey = process.env.PROOFTICKET_AGENT_API_KEY;
  if (rawKey) {
    const keyHash = createHash("sha256").update(rawKey).digest("hex");
    const agent = await prisma.agentProxy.findUnique({ where: { apiKey: keyHash } });
    if (!agent || !agent.canWorkPackets) throw new handoff.HandoffError("Agent key is invalid or lacks work-packet permission", 401);
    return { kind: "AGENT", id: agent.id };
  }
  assertLocalDatabase();
  const email = process.env.PROOFTICKET_LOCAL_OPERATOR_EMAIL?.toLowerCase();
  if (!email) throw new handoff.HandoffError("Set PROOFTICKET_LOCAL_OPERATOR_EMAIL for a local trusted operator; agents may use PROOFTICKET_AGENT_API_KEY");
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) throw new handoff.HandoffError("Actor email does not match a local user", 404);
  return { kind: "HUMAN", id: user.id };
}

function assertLocalDatabase() {
  const value = process.env.DATABASE_URL || "";
  try {
    const url = new URL(value);
    if (url.protocol === "file:" && (!url.hostname || url.hostname === "localhost")) return;
    const hostname = url.hostname.toLowerCase();
    if (["localhost", "127.0.0.1", "::1"].includes(hostname)) return;
  } catch {
    // Fail closed below.
  }
  throw new handoff.HandoffError("Human CLI actions are limited to a local SQLite file or loopback Postgres database; hosted review requires an authenticated app session");
}

function required(args: Record<string, string | boolean>, name: string) {
  const value = args[name];
  if (typeof value !== "string" || !value) throw new handoff.HandoffError("Missing --" + name);
  return value;
}

function writeOutput(value: string, file?: string | boolean) {
  if (typeof file === "string") writeFileSync(file, value, { encoding: "utf8", flag: "w" });
  else process.stdout.write(value);
}

function printHelp() {
  console.log([
    "ProofTicket portable work packet CLI",
    "",
    "Commands: create, inspect, claim, clarify, answer, handoff, submit, review, abandon, export",
    "",
    "Human CLI actions require PROOFTICKET_LOCAL_OPERATOR_EMAIL and a local SQLite/loopback Postgres database.",
    "Agent actions require PROOFTICKET_AGENT_API_KEY for an enabled agent.",
    "Pass command JSON with --input-file FILE (or stdin) and --ticket-id ID for existing packets.",
    "On submit, --gate-ledger FILE imports a gate-ledger --json summary. Only elapsedSeconds and checks may supplement it.",
    "On review, the ticket owner may set offerReimbursement: true for a qualifying private acceptance. No payment is sent.",
    "Every create and state transition requires a stable --idempotency-key. Inspect before using expectedRevision.",
    "",
    "Example:",
    "  npm run proofticket:work -- create --idempotency-key demo:create:001 --input-file examples/five-minute-demo/handoff-packet.json",
  ].join("\n"));
}

main()
  .catch((error) => {
    if (handoff && error instanceof handoff.HandoffError) {
      console.error(error.message);
      process.exitCode = error.status === 409 ? 2 : 1;
    } else {
      console.error(error);
      process.exitCode = 1;
    }
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
