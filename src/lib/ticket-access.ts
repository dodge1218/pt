import { prisma } from "@/lib/prisma";

export async function canAccessTicket(ticket: {
  authorId: string;
  visibility: "PRIVATE" | "FRIENDS" | "PUBLIC";
  bridgeId: string | null;
}, userId: string) {
  if (ticket.visibility === "PUBLIC" || ticket.authorId === userId) return true;

  if (ticket.bridgeId) {
    const membership = await prisma.bridgeMember.findUnique({
      where: { userId_bridgeId: { userId, bridgeId: ticket.bridgeId } },
      select: { id: true },
    });
    if (membership) return true;
  }

  if (ticket.visibility === "FRIENDS") {
    const friendship = await prisma.friendship.findFirst({
      where: {
        status: "ACCEPTED",
        OR: [
          { requesterId: ticket.authorId, receiverId: userId },
          { requesterId: userId, receiverId: ticket.authorId },
        ],
      },
      select: { id: true },
    });
    if (friendship) return true;
  }

  return false;
}
