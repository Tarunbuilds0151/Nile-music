import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { PlayerProvider } from "@/context/PlayerContext";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nile Music — Liquid Glass Streaming",
  description:
    "Nile Music: Monochrome glassmorphic web music player with Audius streaming, 10-band Web Audio DSP, and synced lyrics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#050505] text-zinc-100 selection:bg-white/25 selection:text-white">
        <PlayerProvider>{children}</PlayerProvider>
      </body>
    </html>
  );
}
