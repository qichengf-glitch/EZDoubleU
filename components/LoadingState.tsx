export function LoadingState({ label = "Loading match intelligence..." }: { label?: string }) {
  return (
    <div className="panel flex min-h-[280px] items-center justify-center p-8">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 animate-pulse rounded-full border border-slate-200 bg-slate-50" />
        <p className="mt-4 text-sm text-slate-600">{label}</p>
      </div>
    </div>
  );
}
