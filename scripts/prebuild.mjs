#!/usr/bin/env node

import { spawnSync } from "node:child_process";

run("node", ["scripts/preflight.mjs"]);

const databaseUrl = process.env.DATABASE_URL || "";
const schemaArgs = databaseUrl.startsWith("postgresql://") || databaseUrl.startsWith("postgres://")
  ? ["--schema", "prisma/schema.postgres.prisma"]
  : [];

run("npx", ["prisma", "generate", ...schemaArgs]);

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env,
  });

  if (result.status !== 0) process.exit(result.status || 1);
}
