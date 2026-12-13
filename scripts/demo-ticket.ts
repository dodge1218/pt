import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

async function runDemo(solo: boolean) {
  const { prisma } = await import("../src/lib/prisma");
  const { createWorkPacket, transitionWorkPacket, exportWorkReceipt } = await import("../src/lib/handoff");
  try {
    const owner = { kind: "HUMAN", id: "maya" } as const;
    const contributor = solo
      ? { kind: "AGENT", id: "maya-agent" } as const
      : { kind: "HUMAN", id: "sam" } as const;
    await prisma.user.create({ data: { id: owner.id, name: "Maya" } });
    if (solo) {
      await prisma.agentProxy.create({
        data: { id: contributor.id, name: "Maya's agent", ownerId: owner.id, canWorkPackets: true },
      });
    } else {
      await prisma.user.create({ data: { id: contributor.id, name: "Sam" } });
      await prisma.bridge.create({
        data: {
          id: "sample-csv",
          name: "CSV export demo",
          members: { create: [{ userId: owner.id, role: "OWNER" }, { userId: contributor.id, role: "MEMBER" }] },
        },
      });
    }

    const title = "Export filtered rows as CSV";
    const acceptanceCriteria = [
      "Only matching rows appear in the file.",
      "Column order matches the table.",
      "Commas and quotes survive the export.",
    ];
    const { ticketId } = await createWorkPacket(owner.id, {
      title,
      description: "You should let me download just the rows I filtered.",
      goal: title,
      scope: "Build a CSV exporter against the sample table and send back a patch.",
      constraints: ["Use only the sample data.", "Leave the project repository untouched."],
      acceptanceCriteria,
      contextReferences: [{ uri: "example://filtered-table", label: "Sample table", visibility: "shared" }],
      outputFormat: "A patch and a test report",
      recipient: contributor,
      visibility: "PRIVATE",
      bridgeId: solo ? undefined : "sample-csv",
    }, "sample:create");
    await transitionWorkPacket({
      ticketId, actor: contributor, command: "claim", idempotencyKey: "sample:claim",
      input: { expectedRevision: 0 },
    });
    const reportedMetrics = {
      source: "Example usage report",
      turns: 6, elapsedSeconds: 754, inputTokens: 18240, outputTokens: 3860,
      cost: 1.84, currency: "USD", costBasis: solo ? "estimate" : "reported",
      checks: acceptanceCriteria.map((name, index) => ({
        name, outcome: "pass", evidence: "test://csv-export/" + (index + 1),
      })),
    };
    await transitionWorkPacket({
      ticketId, actor: contributor, command: "submit", idempotencyKey: "sample:submit",
      input: {
        expectedRevision: 1,
        runtime: "coding-cli",
        summary: "Added a download button that exports the filtered table as CSV.",
        done: "Built the exporter and checked the output against the sample table.",
        notDone: "No changes were made to the project repository.",
        outputReferences: [{ uri: "repo://exports/csv.patch", label: "CSV patch", visibility: "shared" }],
        evidenceReferences: [{ uri: "test://csv-export", label: "CSV export checks", visibility: "shared" }],
        provenance: { source: "Synthetic example. Usage, checks and artifacts are illustrative." },
        reportedMetrics,
      },
    });
    await transitionWorkPacket({
      ticketId, actor: owner, command: "review", idempotencyKey: "sample:review",
      input: {
        expectedRevision: 2, submissionVersion: 1, decision: "ACCEPT",
        rationale: "The sample export matches the filtered table, including quoted values.",
        criteriaResults: acceptanceCriteria.map((criterion) => ({ criterion, outcome: "accept" })),
        nextAction: solo ? "Maya can apply the patch." : "Maya can apply the patch and arrange reimbursement with Sam.",
        offerReimbursement: !solo,
      },
    });
    return await exportWorkReceipt(ticketId, owner);
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  // Set the database URL before importing the application's Prisma singleton.
  const dbDir = mkdtempSync(join(tmpdir(), "proofticket-db-"));
  try {
    process.env.DATABASE_URL = pathToFileURL(join(dbDir, "demo.db")).href;
    const prismaDir = dirname(require.resolve("prisma/package.json"));
    const cli = join(prismaDir, require("prisma/package.json").bin.prisma);
    execFileSync(process.execPath, [
      cli, "db", "push", "--schema", "prisma/schema.prisma", "--skip-generate",
    ], { stdio: ["ignore", "ignore", "inherit"] });

    const solo = process.argv.includes("--agent");
    const receipt = await runDemo(solo);
    const { ticket, packet, submissions, events } = JSON.parse(receipt);
    const metrics = submissions[0].reportedMetrics;
    const offer = events.at(-1)?.payload.reimbursementOffer;
    const validOffer = solo ? !offer : offer?.recipientUserId === "sam" && offer.amount === metrics.cost;
    if (packet.state !== "ACCEPTED" || !validOffer) {
      throw new Error("Unexpected review or reimbursement in sample receipt");
    }
    const path = join(mkdtempSync(join(tmpdir(), "proofticket-receipt-")), "receipt.json");
    writeFileSync(path, receipt, { flag: "wx" });
    console.log("Synthetic example · " + ticket.title);
    console.log("Maya assigned the ticket to " + (solo ? "her agent" : "Sam") + " and accepted version 1.");
    console.log(metrics.checks.length + " reported checks passed in " + metrics.turns + " turns over " + metrics.elapsedSeconds + " seconds.");
    console.log("Reported tokens · " + metrics.inputTokens + " in / " + metrics.outputTokens + " out");
    console.log(solo
      ? "Estimated cost · USD " + metrics.cost + ". No reimbursement offered."
      : "Reimbursement offered · " + offer.currency + " " + offer.amount + ". No payment was sent.");
    console.log("Receipt saved to " + path);
  } finally {
    rmSync(dbDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
