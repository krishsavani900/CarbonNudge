import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Carbon Nudge — Gamified Carbon Footprint Tracker",
  description:
    "Track your carbon footprint, earn XP, and receive AI-powered missions to drive real behavioral change. Join the fight against climate change — one nudge at a time.",
  keywords: ["carbon footprint", "sustainability", "climate", "gamification", "eco"],
  openGraph: {
    title: "Carbon Nudge",
    description: "AI-powered gamified carbon footprint platform.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#0A0F1E] text-white selection:bg-neon-green/30 selection:text-white">
        {/* Ambient background blobs */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-neon-green/5 blur-[120px]" />
          <div className="absolute top-1/2 -right-60 w-[500px] h-[500px] rounded-full bg-electric-teal/5 blur-[120px]" />
          <div className="absolute bottom-0 left-1/3 w-[400px] h-[400px] rounded-full bg-purple-600/5 blur-[100px]" />
        </div>

        <Navbar />
        <main className="relative flex-1 flex flex-col">
          {children}
        </main>
      </body>
    </html>
  );
}
