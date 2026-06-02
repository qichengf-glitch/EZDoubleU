"use client";

import { cn } from "@/lib/utils";

type BrandTaglineProps = {
  className?: string;
};

export function BrandTagline({ className }: BrandTaglineProps) {
  return (
    <p
      className={cn(
        "font-anton flex flex-nowrap items-center gap-x-1.5 text-[1.35rem] leading-none tracking-tight sm:text-[1.65rem]",
        className,
      )}
    >
      <span className="inline-flex items-center">
        <span className="text-wc-red">E</span>
        <span className="text-wc-red">Z</span>
        <span className="text-wc-blue">U</span>
        <span className="-ml-[0.06em] text-wc-green">U</span>
      </span>
      <span className="text-slate-500">-</span>
      <span className="text-[0.88em] lowercase text-slate-900">that&apos;s an easy dub.</span>
    </p>
  );
}
