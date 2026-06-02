"use client";

import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col lg:flex-row">
        <Sidebar />
        <div className="flex min-h-screen flex-1 flex-col">
          <TopBar />
          <main className="flex-1 px-4 pb-10 pt-4 sm:px-6 lg:px-8">{children}</main>
          <footer className="border-t border-slate-200/80 px-4 py-4 text-sm text-slate-500 sm:px-6 lg:px-8">
            EZDoubleU provides sports analytics, fan sentiment, and AI-generated predictions for
            informational and entertainment purposes only. It does not accept, process, or facilitate
            wagers. Users are responsible for complying with local laws.
          </footer>
        </div>
      </div>
    </div>
  );
}
