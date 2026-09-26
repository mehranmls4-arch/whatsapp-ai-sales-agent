import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NovaHome Sales — WhatsApp AI Sales Agent",
  description:
    "An AI sales agent that understands customer needs, recommends products, qualifies leads, updates your CRM, and hands conversations to humans when needed.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-paper text-ink">{children}</body>
    </html>
  );
}
