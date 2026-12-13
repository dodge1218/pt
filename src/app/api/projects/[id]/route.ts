import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, image: true, github: true } },
      contributors: { select: { id: true, userId: true, role: true, joinedAt: true } },
    },
  });

  if (!project) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const isMember = project.ownerId === userId || project.contributors.some((member) => member.userId === userId);
  if (!isMember) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [friends, memberships] = await Promise.all([
    prisma.friendship.findMany({
      where: { status: "ACCEPTED", OR: [{ requesterId: userId }, { receiverId: userId }] },
      select: { requesterId: true, receiverId: true },
    }),
    prisma.bridgeMember.findMany({ where: { userId }, select: { bridgeId: true } }),
  ]);
  const friendIds = friends.map((friend) => friend.requesterId === userId ? friend.receiverId : friend.requesterId);
  const bridgeIds = memberships.map((membership) => membership.bridgeId);
  const visibleTickets = await prisma.ticket.findMany({
    where: {
      projectId: id,
      deletedAt: null,
      OR: [
        { visibility: "PUBLIC" },
        { authorId: userId },
        ...(friendIds.length ? [{ visibility: "FRIENDS" as const, authorId: { in: friendIds } }] : []),
        ...(bridgeIds.length ? [{ bridgeId: { in: bridgeIds } }] : []),
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { id: true, name: true, image: true, github: true } },
      _count: { select: { responses: true } },
    },
  });

  return NextResponse.json({
    ...project,
    tickets: visibleTickets,
    _count: { tickets: visibleTickets.length, contributors: project.contributors.length },
  });
}

const updateProjectSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().min(1).max(5000).optional(),
  status: z.enum(["ACTIVE", "COMPLETED", "ARCHIVED"]).optional(),
  repoUrl: z.string().url().optional().nullable(),
  websiteUrl: z.string().url().optional().nullable(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project || project.ownerId !== session.user.id) {
    return NextResponse.json({ error: "Not found or not owner" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const data = updateProjectSchema.parse(body);

    const updated = await prisma.project.update({
      where: { id },
      data,
    });

    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation failed", details: e.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project || project.ownerId !== session.user.id) {
    return NextResponse.json({ error: "Not found or not owner" }, { status: 404 });
  }

  await prisma.project.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
