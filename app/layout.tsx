import type { Metadata } from "next";

import "@/app/globals.css";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "EZDoubleU",
  description: "World Cup 2026 AI match intelligence powered by API-Football and fallback demo data.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="bg-slate-50 text-slate-950">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
