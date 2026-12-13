import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

// GET /api/bridges — List user's bridges
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bridges = await prisma.bridge.findMany({
    where: {
      members: { some: { userId: session.user.id } },
    },
    include: {
      members: {
        include: {
          bridge: false,
        },
      },
      _count: { select: { tickets: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  // Resolve member user info
  const bridgesWithUsers = await Promise.all(
    bridges.map(async (bridge) => {
      const memberUserIds = bridge.members.map((m) => m.userId);
      const users = await prisma.user.findMany({
        where: { id: { in: memberUserIds } },
        select: { id: true, name: true, image: true, github: true },
      });
      return {
        ...bridge,
        members: bridge.members.map((m) => ({
          ...m,
          user: users.find((u) => u.id === m.userId),
        })),
      };
    }),
  );

  return NextResponse.json(bridgesWithUsers);
}

// POST /api/bridges — Create bridge
const createBridgeSchema = z.object({
  name: z.string().min(1).max(200),
  memberIds: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimit = checkRateLimit(req, {
    bucket: "api:bridges:create",
    identifier: session.user.id,
    limit: 20,
    windowMs: 60_000,
  });
  if (rateLimit) return rateLimit;

  try {
    const body = await req.json();
    const data = createBridgeSchema.parse(body);

    const ownerId = session.user.id;
    const invited = [...new Set(data.memberIds.filter((id) => id !== ownerId))];
    if (invited.length) {
      const friends = await prisma.friendship.findMany({
        where: {
          status: "ACCEPTED",
          OR: [
            { requesterId: ownerId, receiverId: { in: invited } },
            { receiverId: ownerId, requesterId: { in: invited } },
          ],
        },
        select: { requesterId: true, receiverId: true },
      });
      const accepted = new Set(
        friends.map((f) =>
          f.requesterId === ownerId ? f.receiverId : f.requesterId,
        ),
      );
      if (invited.some((id) => !accepted.has(id))) {
        return NextResponse.json(
          { error: "Bridge members must be accepted friends" },
          { status: 403 },
        );
      }
    }
    const allMemberIds = [ownerId, ...invited];

    const bridge = await prisma.bridge.create({
      data: {
        name: data.name,
        members: {
          create: allMemberIds.map((userId, i) => ({
            userId,
            role: i === 0 ? "OWNER" : "MEMBER",
          })),
        },
      },
      include: {
        members: true,
      },
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "bridge.create",
      entityType: "bridge",
      entityId: bridge.id,
      metadata: { name: bridge.name, invitedMembers: data.memberIds.length },
      req,
    });

    return NextResponse.json(bridge, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: e.issues },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
