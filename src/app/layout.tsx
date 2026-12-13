import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ProofTicket — portable work handoffs with reviewable receipts",
  description: "Carry a bounded assignment, evidence, and human review across people and coding-agent sessions.",
  metadataBase: new URL("https://prooft.vercel.app"),
  openGraph: {
    title: "ProofTicket — portable work handoffs with reviewable receipts",
    description: "Carry a bounded assignment, evidence, and human review across people and coding-agent sessions.",
    url: "https://prooft.vercel.app",
    siteName: "ProofTicket",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ProofTicket — portable work handoffs with reviewable receipts",
    description: "Carry a bounded assignment, evidence, and human review across people and coding-agent sessions.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="dark"><body className={inter.className}>{children}</body></html>;
}
