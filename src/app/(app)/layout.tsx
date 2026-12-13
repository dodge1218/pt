import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NavSidebar } from "@/components/nav-sidebar";
import { signOut } from "@/lib/auth";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  let pendingActions = 0;
  let pendingDeliveries = 0;
  if (session?.user?.id) {
    [pendingActions, pendingDeliveries] = await Promise.all([
      prisma.agentAction.count({
        where: {
          status: "PENDING",
          agentProxy: { ownerId: session.user.id },
        },
      }),
      prisma.smartDelivery.count({
        where: {
          userId: session.user.id,
          deliveredAt: { not: null },
          readAt: null,
          scheduledFor: { lte: new Date() },
        },
      }),
    ]);
  }

  return (
    <div className="pt-workspace flex min-h-screen bg-[hsl(var(--background))]">
      <NavSidebar
        pendingActions={pendingActions}
        pendingDeliveries={pendingDeliveries}
      />
      <div className="min-w-0 flex-1 flex flex-col">
        <header className="border-b border-[hsl(var(--border))] px-6 py-3 flex items-center justify-end">
          {session?.user && (
            <div className="flex items-center gap-4">
              <span className="text-sm text-[hsl(var(--muted-foreground))]">
                {session.user.name}
              </span>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/" });
                }}
              >
                <button
                  type="submit"
                  className="text-xs text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
                >
                  Sign out
                </button>
              </form>
            </div>
          )}
        </header>
        <main className="min-w-0 flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
