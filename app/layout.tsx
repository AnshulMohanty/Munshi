import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Munshi — voice-first court clerk",
  description:
    "Speak like you would to your munshi. Munshi drafts court-ready Hindi documents, guards every limitation date, and keeps your clients informed in their own language.",
};

export const viewport: Viewport = {
  themeColor: "#0b0b0d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="desk grain">{children}</body>
    </html>
  );
}
