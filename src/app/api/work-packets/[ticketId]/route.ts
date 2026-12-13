import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { exportWorkReceipt, getWorkPacket, HandoffError, transitionWorkPacket } from "@/lib/handoff";
import { resolveWorkActor } from "@/lib/work-auth";
import type { HandoffCommandName } from "@/lib/handoff";

const commands = new Set<HandoffCommandName>(["claim", "clarify", "answer", "handoff", "submit", "review", "abandon"]);

type RouteContext = { params: Promise<{ ticketId: string }> };

export async function GET(req: NextRequest, { params }: RouteContext) {
  try {
    const actor = await resolveWorkActor(req);
    const limited = checkRateLimit(req, { bucket: "api:work-packets:read", identifier: actor.id, limit: 120, windowMs: 60_000 });
    if (limited) return limited;
    const { ticketId } = await params;
    if (req.nextUrl.searchParams.get("format") === "receipt") {
      const receipt = await exportWorkReceipt(ticketId, actor);
      return new NextResponse(receipt, {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": "attachment; filename=\"proofticket-receipt.json\"",
          "Cache-Control": "no-store",
        },
      });
    }
    return NextResponse.json({ packet: await getWorkPacket(ticketId, actor) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const actor = await resolveWorkActor(req);
    const limited = checkRateLimit(req, { bucket: "api:work-packets:write", identifier: actor.id, limit: 60, windowMs: 60_000 });
    if (limited) return limited;
    const { ticketId } = await params;
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid command" }, { status: 400 });
    const command = (body as Record<string, unknown>).command;
    const idempotencyKey = (body as Record<string, unknown>).idempotencyKey;
    if (typeof command !== "string" || !commands.has(command as HandoffCommandName) || typeof idempotencyKey !== "string") {
      return NextResponse.json({ error: "command and idempotencyKey are required" }, { status: 400 });
    }
    const input = Object.fromEntries(Object.entries(body as Record<string, unknown>).filter(([key]) => key !== "command" && key !== "idempotencyKey"));
    const result = await transitionWorkPacket({
      ticketId,
      actor,
      command: command as HandoffCommandName,
      idempotencyKey,
      input,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleError(error);
  }
}

function handleError(error: unknown) {
  if (error instanceof HandoffError) return NextResponse.json({ error: error.message }, { status: error.status });
  if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  console.error("Work packet request failed", error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
