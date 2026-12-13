#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const tempDirectory = mkdtempSync(join(tmpdir(), "proofticket-handoff-"));
const databaseFile = join(tempDirectory, "handoff.db");
const env = { ...process.env, DATABASE_URL: "file:" + databaseFile };

try {
  execFileSync("npx", ["prisma", "db", "push", "--schema", "prisma/schema.prisma", "--skip-generate"], { stdio: "inherit", env });
  execFileSync("npx", ["tsx", "--test", "tests/handoff.test.ts"], { stdio: "inherit", env });
} finally {
  rmSync(tempDirectory, { recursive: true, force: true });
}
