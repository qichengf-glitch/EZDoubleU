import { formatPercent } from "@/lib/modelUtils";

export function TotalGoalsCard({
  totals,
}: {
  totals: {
    over05: number;
    over15: number;
    over25: number;
    over35: number;
  };
}) {
  const items = [
    { label: "Over 0.5", value: totals.over05 },
    { label: "Over 1.5", value: totals.over15 },
    { label: "Over 2.5", value: totals.over25 },
    { label: "Over 3.5", value: totals.over35 },
  ];

  return (
    <div className="panel p-5">
      <p className="eyebrow">Total Goals</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-600">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{formatPercent(item.value)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
