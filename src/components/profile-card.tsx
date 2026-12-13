import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { ProfileProofStats } from "@/lib/profile-proof";

interface ProfileCardProps {
  user: {
    id: string;
    name: string | null;
    image: string | null;
    github: string | null;
    headline?: string | null;
    bio?: string | null;
    website?: string | null;
  };
  proof: ProfileProofStats;
  action?: ReactNode;
  variant?: "compact" | "full";
  ticketLabel?: string;
}

function formatUsd(value: number) {
  if (value === 0) return "$0.00";
  if (value < 0.01) return `$${value.toFixed(4)}`;
  return `$${value.toFixed(2)}`;
}

function MetricCell({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))]/50 px-3 py-2">
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[hsl(var(--muted-foreground))]">
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold text-[hsl(var(--foreground))]">
        {value}
      </div>
    </div>
  );
}

export function ProfileCard({
  user,
  proof,
  action,
  variant = "compact",
  ticketLabel = "tickets",
}: ProfileCardProps) {
  const isFull = variant === "full";

  return (
    <div
      className={cn(
        "rounded-xl border border-[hsl(var(--border))] bg-gradient-to-br from-[hsl(var(--card))] to-[hsl(var(--secondary))] shadow-[inset_0_1px_0_hsl(var(--foreground)/0.04)]",
        isFull ? "p-5" : "p-4"
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.22em] text-[hsl(var(--muted-foreground))]">
        <span>Proof Card</span>
        <span>{proof.receiptCount} receipts</span>
      </div>

      <div className="flex items-start gap-4">
        {user.image ? (
          <img
            src={user.image}
            alt=""
            className={cn(
              "rounded-xl border border-[hsl(var(--border))] object-cover",
              isFull ? "h-16 w-16" : "h-11 w-11"
            )}
          />
        ) : (
          <div
            className={cn(
              "flex items-center justify-center rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))]/60 font-semibold",
              isFull ? "h-16 w-16 text-xl" : "h-11 w-11 text-sm"
            )}
          >
            {(user.name || user.github || "?")[0]}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                href={`/profile/${user.id}`}
                className={cn(
                  "block truncate font-semibold hover:underline",
                  isFull ? "text-xl" : "text-sm"
                )}
              >
                {user.name || user.github || "Anonymous"}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[hsl(var(--muted-foreground))]">
                {user.github && <span>@{user.github}</span>}
                {proof.mostUsedModel && <span>model: {proof.mostUsedModel}</span>}
                {proof.activeWindow && <span>window: {proof.activeWindow}</span>}
              </div>
            </div>
            {action && <div className="shrink-0">{action}</div>}
          </div>

          {user.headline && (
            <p
              className={cn(
                "mt-2 text-[hsl(var(--foreground))]",
                isFull ? "text-sm" : "truncate text-xs"
              )}
            >
              {user.headline}
            </p>
          )}

          {isFull && user.bio && (
            <p className="mt-3 text-sm text-[hsl(var(--muted-foreground))]">
              {user.bio}
            </p>
          )}

          {isFull && user.website && (
            <a
              href={user.website}
              className="mt-3 inline-block text-xs text-[hsl(var(--primary))] hover:underline"
            >
              {user.website}
            </a>
          )}
        </div>
      </div>

      <div
        className={cn(
          "mt-4 grid gap-2",
          isFull ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"
        )}
      >
        <MetricCell label={ticketLabel} value={proof.ticketCount.toLocaleString()} />
        <MetricCell label="tokens" value={proof.totalTokens.toLocaleString()} />
        <MetricCell label="saved" value={proof.contextSavedTokens.toLocaleString()} />
        <MetricCell label="spend" value={formatUsd(proof.costUsd)} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))]/40 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
          input {proof.inputTokens.toLocaleString()}
        </span>
        <span className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))]/40 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
          output {proof.outputTokens.toLocaleString()}
        </span>
        {proof.deliveryMode && (
          <span className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))]/40 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
            {proof.deliveryMode}
          </span>
        )}
      </div>
    </div>
  );
}
