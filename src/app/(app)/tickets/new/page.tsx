import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { TicketForm } from "@/components/ticket-form";

export default async function NewTicketPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;
  const memberships = await prisma.bridgeMember.findMany({
    where: { userId },
    include: { bridge: { select: { id: true, name: true } } },
  });
  const bridgeIds = memberships.map((item) => item.bridgeId);
  const memberRows = bridgeIds.length
    ? await prisma.bridgeMember.findMany({
        where: { bridgeId: { in: bridgeIds } },
        select: { bridgeId: true, userId: true, role: true },
      })
    : [];
  const memberIds = Array.from(
    new Set(
      memberRows.map((item) => item.userId).filter((id) => id !== userId),
    ),
  );
  const users = memberIds.length
    ? await prisma.user.findMany({
        where: { id: { in: memberIds } },
        select: { id: true, name: true, github: true },
      })
    : [];
  const ownerIds = Array.from(
    new Set([...memberRows.map((row) => row.userId), userId]),
  );
  const agents = await prisma.agentProxy.findMany({
    where: { ownerId: { in: ownerIds }, canWorkPackets: true },
    select: { id: true, ownerId: true, name: true },
  });
  const labelFor = (id: string) => {
    const user = users.find((item) => item.id === id);
    return user?.name || user?.github || "Bridge member";
  };
  const privateRecipients = agents
    .filter((agent) => agent.ownerId === userId)
    .map((agent) => ({
      value: "AGENT:" + agent.id,
      id: agent.id,
      kind: "AGENT" as const,
      label: agent.name,
    }));
  const bridges = memberships.map(({ bridge }) => {
    const bridgeMembers = memberRows.filter(
      (row) => row.bridgeId === bridge.id,
    );
    const recipients = [
      ...bridgeMembers
        .filter((row) => row.userId !== userId)
        .map((row) => ({
          value: "HUMAN:" + row.userId,
          id: row.userId,
          kind: "HUMAN" as const,
          label: labelFor(row.userId),
        })),
      ...agents
        .filter((agent) =>
          bridgeMembers.some((row) => row.userId === agent.ownerId),
        )
        .map((agent) => ({
          value: "AGENT:" + agent.id,
          id: agent.id,
          kind: "AGENT" as const,
          label: agent.name,
        })),
    ];
    return { id: bridge.id, name: bridge.name, recipients };
  });
  return (
    <div className="pt-new max-w-3xl mx-auto">
      <div className="mb-6">
        <p className="text-sm text-[hsl(var(--muted-foreground))]">
          Tickets / New
        </p>
        <h1 className="text-2xl font-bold">Create a ticket</h1>
        <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
          Give a contributor the context they need to build an example without
          access to your repository.
        </p>
      </div>
      <TicketForm bridges={bridges} privateRecipients={privateRecipients} />
    </div>
  );
}
