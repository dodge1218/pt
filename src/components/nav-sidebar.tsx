"use client";

import { Brand } from "./site-shell";
import {
  Users,
  Network,
  FileCheck,
  Globe,
  SquarePlus,
  FolderPlus,
  Folder,
  LayoutDashboard,
  Inbox,
  Bot,
  History,
  Settings,
  Menu,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface NavSidebarProps {
  pendingActions?: number;
  pendingDeliveries?: number;
}

export function NavSidebar({
  pendingActions = 0,
  pendingDeliveries = 0,
}: NavSidebarProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ticketScope = searchParams.get("scope") || "my";

  const items: NavItem[] = [
    { href: "/tickets?scope=my", label: "My tickets", icon: FileCheck },
    { href: "/tickets?scope=browse", label: "Browse tickets", icon: Globe },
    { href: "/tickets/new", label: "New ticket", icon: SquarePlus },
    { href: "/friends", label: "Friends", icon: Users },
    { href: "/bridges", label: "Shared bridges", icon: Network },
    { href: "/projects/new", label: "New project", icon: FolderPlus },
    { href: "/projects", label: "Projects", icon: Folder },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/inbox", label: "Inbox", icon: Inbox, badge: pendingDeliveries },
    {
      href: "/agent/queue",
      label: "Agent Queue",
      icon: Bot,
      badge: pendingActions,
    },
    { href: "/audit", label: "Audit Log", icon: History },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <aside className="pt-sidebar">
      <div>
        <Brand />
        <button
          type="button"
          aria-expanded={open}
          aria-label="Toggle navigation"
          onClick={() => setOpen(!open)}
        >
          <Menu size={20} />
        </button>
      </div>
      <nav aria-label="Workspace" data-open={open}>
        {items.map((item) => {
          const [itemPath, itemQuery] = item.href.split("?");
          const itemScope = new URLSearchParams(itemQuery || "").get("scope");
          const active = itemScope
            ? pathname === itemPath && ticketScope === itemScope
            : pathname === itemPath || pathname.startsWith(itemPath + "/");
          return (
            <Link
              key={item.href}
              onClick={() => setOpen(false)}
              aria-current={active ? "page" : undefined}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition ${
                active
                  ? "bg-[hsl(var(--primary))]/10 text-[hsl(var(--foreground))]"
                  : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--secondary))]"
              }`}
            >
              <item.icon size={17} aria-hidden="true" />
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="ml-auto bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
