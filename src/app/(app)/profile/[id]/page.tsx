export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { ThinkingRadar } from "@/components/thinking-radar";
import Link from "next/link";
import { ProfileCard } from "@/components/profile-card";
import { buildProfileProofStats } from "@/lib/profile-proof";

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [user, publicTicketCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      include: {
        thinkingProfile: true,
        voiceProfile: true,
        interests: true,
        tickets: {
          where: { deletedAt: null, visibility: "PUBLIC" },
          orderBy: { createdAt: "desc" },
          take: 10,
          include: { _count: { select: { responses: true } } },
        },
        projects: {
          where: { status: "ACTIVE" },
          take: 10,
        },
        artifacts: {
          where: {
            kind: "CONTEXTCLAW_RECEIPT",
            ticket: { visibility: "PUBLIC", deletedAt: null },
          },
          select: {
            model: true,
            inputTokens: true,
            outputTokens: true,
            contextSavedTokens: true,
            costUsd: true,
          },
        },
      },
    }),
    prisma.ticket.count({
      where: { authorId: id, visibility: "PUBLIC", deletedAt: null },
    }),
  ]);

  if (!user) notFound();

  const proof = buildProfileProofStats({
    ticketCount: publicTicketCount,
    artifacts: user.artifacts,
    deliveryMode: user.deliveryMode,
    activeStart: user.activeStart,
    activeEnd: user.activeEnd,
  });

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <ProfileCard
          variant="full"
          user={user}
          proof={proof}
          ticketLabel="public tickets"
        />
      </div>

      {user.interests.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-semibold mb-2">Interests</h2>
          <div className="flex flex-wrap gap-1">
            {user.interests.map((i) => (
              <span key={i.id} className="px-2 py-0.5 rounded-full bg-[hsl(var(--secondary))] text-xs">{i.name}</span>
            ))}
          </div>
        </div>
      )}

      {user.thinkingProfile && (
        <div className="mb-8">
          <h2 className="text-sm font-semibold mb-3">Thinking Profile</h2>
          <div className="p-4 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] flex items-center justify-center">
            <ThinkingRadar
              size={220}
              breadthScore={user.thinkingProfile.breadthScore}
              depthScore={user.thinkingProfile.depthScore}
              synthesisScore={user.thinkingProfile.synthesisScore}
              velocityScore={user.thinkingProfile.velocityScore}
              strategicAlignment={user.thinkingProfile.strategicAlignment}
            />
          </div>
        </div>
      )}

      {user.projects.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-semibold mb-3">Projects</h2>
          <div className="space-y-2">
            {user.projects.map((p) => (
              <Link key={p.id} href={`/projects/${p.id}`} className="block p-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] hover:border-[hsl(var(--primary))] transition">
                <h3 className="font-medium text-sm">{p.name}</h3>
                <p className="text-xs text-[hsl(var(--muted-foreground))] line-clamp-1">{p.description}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {user.tickets.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold mb-3">Public Tickets</h2>
          <div className="space-y-2">
            {user.tickets.map((t) => (
              <Link key={t.id} href={`/tickets/${t.id}`} className="block p-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] hover:border-[hsl(var(--primary))] transition">
                <h3 className="font-medium text-sm">{t.title}</h3>
                <span className="text-xs text-[hsl(var(--muted-foreground))]">{t._count.responses} responses</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
