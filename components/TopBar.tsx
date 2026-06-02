"use client";

import { usePathname } from "next/navigation";

import { BrandTagline } from "@/components/BrandTagline";

function getPageTitle(pathname: string) {
  if (pathname === "/") return "Overview";
  if (pathname === "/matches") return "Matches";
  if (pathname.startsWith("/matches/")) return "Match Detail";
  if (pathname === "/signals") return "Signals";
  if (pathname === "/model-lab") return "Model Lab";
  if (pathname.startsWith("/players/")) return "Player Lens";

  return "EZDoubleU";
}

export function TopBar() {
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname);

  return (
    <header className="border-b border-slate-200/80 bg-white/70 px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
      <BrandTagline />
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{pageTitle}</h1>
    </header>
  );
}
