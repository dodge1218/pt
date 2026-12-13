import { prisma } from "@/lib/prisma";

export async function getProjectForViewerWithVisibleTickets(projectId: string, userId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      owner: { select: { id: true, name: true, image: true, github: true } },
      contributors: true,
    },
  });
  if (!project || (project.ownerId !== userId && !project.contributors.some((contributor) => contributor.userId === userId))) {
    return null;
  }

  const [friendships, memberships] = await Promise.all([
    prisma.friendship.findMany({
      where: { status: "ACCEPTED", OR: [{ requesterId: userId }, { receiverId: userId }] },
      select: { requesterId: true, receiverId: true },
    }),
    prisma.bridgeMember.findMany({ where: { userId }, select: { bridgeId: true } }),
  ]);
  const friendIds = friendships.map((friendship) => friendship.requesterId === userId ? friendship.receiverId : friendship.requesterId);
  const bridgeIds = memberships.map((membership) => membership.bridgeId);
  const tickets = await prisma.ticket.findMany({
    where: {
      projectId,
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
  return { ...project, tickets };
}
