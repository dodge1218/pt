import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { createWorkPacket, HandoffError } from "@/lib/handoff";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Human sign-in required to create a work packet" }, { status: 401 });
  const limited = checkRateLimit(req, { bucket: "api:work-packets:create", identifier: session.user.id, limit: 30, windowMs: 60_000 });
  if (limited) return limited;
  try {
    const idempotencyKey = req.headers.get("idempotency-key") || "";
    const packet = await createWorkPacket(session.user.id, await req.json(), idempotencyKey);
    return NextResponse.json({ packet }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

function handleError(error: unknown) {
  if (error instanceof HandoffError) return NextResponse.json({ error: error.message }, { status: error.status });
  if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  console.error("Work packet creation failed", error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
