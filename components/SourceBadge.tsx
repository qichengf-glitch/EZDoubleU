import { DatabaseZap, Layers3 } from "lucide-react";

import { cn } from "@/lib/utils";

export function SourceBadge({
  source,
  label,
  className,
}: {
  source: "api-football" | "fallback";
  label?: string;
  className?: string;
}) {
  const isApi = source === "api-football";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
        isApi ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-700",
        className,
      )}
    >
      {isApi ? <DatabaseZap className="h-3.5 w-3.5" /> : <Layers3 className="h-3.5 w-3.5" />}
      {label ?? (isApi ? "API-Football" : "Fallback")}
    </span>
  );
}
