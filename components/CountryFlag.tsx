import Image from "next/image";

import { getFlagByCountryNameOrCode } from "@/lib/countryMapping";
import { cn } from "@/lib/utils";

export function CountryFlag({
  country,
  code,
  flagEmoji,
  logo,
  className,
}: {
  country: string;
  code?: string;
  flagEmoji?: string;
  logo?: string;
  className?: string;
}) {
  const emoji = flagEmoji ?? getFlagByCountryNameOrCode(country, code);

  if (emoji === "🏳️" && logo) {
    return (
      <span
        className={cn(
          "relative inline-flex h-[1em] w-[1em] overflow-hidden rounded-full border border-slate-200 bg-white align-[-0.12em]",
          className,
        )}
        role="img"
        aria-label={country}
      >
        <Image src={logo} alt={country} fill sizes="24px" className="object-contain p-[1px]" unoptimized />
      </span>
    );
  }

  return (
    <span className={cn("text-2xl leading-none", className)} role="img" aria-label={country}>
      {emoji}
    </span>
  );
}
