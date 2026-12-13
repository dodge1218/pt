import { SiteHeader, SiteFooter } from "@/components/site-shell";

export const metadata = {
  title: "Try a handoff — ProofTicket",
  description:
    "Follow a suggestion through the build, review and reimbursement offer.",
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pt-site">
      <SiteHeader />
      <main className="pt-band pt-demo">
        <div className="pt-width">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
