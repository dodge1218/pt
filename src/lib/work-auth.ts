import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HandoffError } from "@/lib/handoff";

export async function resolveWorkActor(req: NextRequest) {
  const authorization = req.headers.get("authorization");
  if (authorization?.startsWith("Bearer ")) {
    const rawKey = authorization.slice("Bearer ".length).trim();
    const keyHash = createHash("sha256").update(rawKey).digest("hex");
    const agent = await prisma.agentProxy.findUnique({ where: { apiKey: keyHash } });
    if (!agent || !agent.canWorkPackets) throw new HandoffError("Invalid or unauthorized agent key", 401);
    return { kind: "AGENT" as const, id: agent.id };
  }
  const session = await auth();
  if (!session?.user?.id) throw new HandoffError("Unauthorized", 401);
  return { kind: "HUMAN" as const, id: session.user.id };
}
