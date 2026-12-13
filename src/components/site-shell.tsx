import Link from "next/link";
import { Github, ArrowUpRight } from "lucide-react";

export const repository = "https://github.com/dodge1218/pt";
export const guide =
  repository +
  "/tree/codex/proofticket-portable-handoff/examples/five-minute-demo";

export function Brand() {
  return (
    <Link className="pt-brand" href="/">
      <img width="35" height="35" alt="" src="/icon.svg" />
      ProofTicket
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="pt-head pt-width">
      <Brand />
      <nav aria-label="Main">
        <Link href="/demo">Walkthrough</Link>
        <Link href="/#local">Quickstart</Link>
        <a href={guide}>
          Docs <ArrowUpRight size={14} />
        </a>
      </nav>
      <a
        className="pt-git"
        aria-label="GitHub"
        href={repository + "/tree/codex/proofticket-portable-handoff"}
      >
        <Github size={18} />
        <span>GitHub</span>
      </a>
      <Link className="pt-btn pt-light" href="/login">
        Sign in
      </Link>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="pt-footer pt-width">
      <Brand />
      <span>Local prototype</span>
      <Link href="/demo">Walkthrough</Link>
      <a href={guide}>Docs</a>
      <a href={repository + "/tree/codex/proofticket-portable-handoff"}>
        GitHub
      </a>
    </footer>
  );
}
