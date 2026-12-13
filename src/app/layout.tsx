import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--pt-sans" });

export const metadata: Metadata = {
  title: "ProofTicket — Turn suggestions into working contributions",
  description:
    "Collaborate without a repo invite. Review a contributor’s patch or prototype, see the reported checks and token costs, and offer reimbursement.",
  metadataBase: new URL("https://prooft.vercel.app"),
  openGraph: {
    title: "ProofTicket — Turn suggestions into working contributions",
    description:
      "Collaborate without a repo invite. Review a contributor’s patch or prototype, see the reported checks and token costs, and offer reimbursement.",
    url: "https://prooft.vercel.app",
    siteName: "ProofTicket",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ProofTicket — Turn suggestions into working contributions",
    description:
      "Collaborate without a repo invite. Review a contributor’s patch or prototype, see the reported checks and token costs, and offer reimbursement.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className + " " + inter.variable}>{children}</body>
    </html>
  );
}
