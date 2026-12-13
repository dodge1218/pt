import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { queueResponseCreatedDeliveries } from "@/lib/ticket-delivery";
import { checkRateLimit } from "@/lib/rate-limit";
import { redactRecord } from "@/lib/redact";
import { z } from "zod";
import { canAccessTicket } from "@/lib/ticket-access";

// ============================================
// POST /api/tickets/:id/responses — Respond to ticket
// ============================================

const createResponseSchema = z.object({
  content: z.string().min(1).max(10000),
  position: z.enum(["AGREE", "DISAGREE", "COUNTER_PROPOSAL", "NEUTRAL", "QUESTION"]).default("NEUTRAL"),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: ticketId } = await params;
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimit = checkRateLimit(req, {
    bucket: "api:responses:create",
    identifier: session.user.id,
    limit: 60,
    windowMs: 60_000,
  });
  if (rateLimit) return rateLimit;

  // Verify ticket exists and user has access
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId, deletedAt: null },
  });
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  if (!(await canAccessTicket(ticket, session.user.id))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const data = createResponseSchema.parse(body);
    const safeData = redactRecord(data);

    const response = await prisma.response.create({
      data: {
        content: safeData.content,
        position: data.position,
        authorId: session.user.id,
        ticketId,
      },
      include: {
        author: {
          select: { id: true, name: true, image: true, github: true },
        },
      },
    });

    await queueResponseCreatedDeliveries({
      responseId: response.id,
      responderId: session.user.id,
      ticketId,
      ticketTitle: ticket.title,
      ticketAuthorId: ticket.authorId,
      bridgeId: ticket.bridgeId,
      content: response.content,
    });

    return NextResponse.json(response, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation failed", details: e.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ============================================
// GET /api/tickets/:id/responses — List responses
// ============================================

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: ticketId } = await params;
  const session = await auth();
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId, deletedAt: null },
    select: { authorId: true, visibility: true, bridgeId: true },
  });
  if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  if (ticket.visibility !== "PUBLIC" && !session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session?.user?.id && !(await canAccessTicket(ticket, session.user.id))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const responses = await prisma.response.findMany({
    where: { ticketId, deletedAt: null },
    include: {
      author: {
        select: { id: true, name: true, image: true, github: true },
      },
      comments: {
        where: { deletedAt: null },
        include: {
          author: {
            select: { id: true, name: true, image: true, github: true },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(responses);
}
