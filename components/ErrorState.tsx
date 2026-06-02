export function ErrorState({
  title = "Something broke in the signal feed.",
  description = "Try again in a moment. Fallback demo data should continue to keep the app usable.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="panel border-wc-red/20 bg-wc-red/5 p-8">
      <h3 className="text-lg font-semibold text-wc-red">{title}</h3>
      <p className="mt-2 text-sm text-wc-red/80">{description}</p>
    </div>
  );
}
