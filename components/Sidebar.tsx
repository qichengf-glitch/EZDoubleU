"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FlaskConical, Home, Radar, Trophy, UserRound } from "lucide-react";

import { BrandLogo } from "@/components/BrandLogo";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Overview", icon: Home },
  { href: "/matches", label: "Matches", icon: Trophy },
  { href: "/signals", label: "Signals", icon: Radar },
  { href: "/model-lab", label: "Model Lab", icon: FlaskConical },
  { href: "/players/102", label: "Player Lens", icon: UserRound },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="border-b border-slate-200/80 bg-white/80 px-4 py-4 backdrop-blur lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:border-b-0 lg:border-r lg:px-5">
      <div className="panel relative px-3 py-4 pt-6 sm:px-4">
        <div
          className="absolute inset-x-0 top-0 h-1"
          style={{ background: "linear-gradient(90deg, var(--wc-blue), var(--wc-green), var(--wc-red))" }}
        />
        <BrandLogo variant="full" />
      </div>

      <nav className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-1">
        {links.map((link) => {
          const Icon = link.icon;
          const active = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));

          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition",
                active
                  ? "border-slate-200 bg-white text-slate-950 shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
              )}
              style={
                active
                  ? {
                      borderColor: "color-mix(in srgb, var(--wc-blue) 24%, white)",
                      backgroundColor: "var(--wc-blue-soft)",
                      color: "var(--wc-blue)",
                    }
                  : undefined
              }
            >
              <Icon className="h-4 w-4" />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
