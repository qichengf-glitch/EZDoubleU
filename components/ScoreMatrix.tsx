import { formatPercent } from "@/lib/modelUtils";

export function ScoreMatrix({
  scores,
}: {
  scores: {
    score: string;
    probability: number;
  }[];
}) {
  return (
    <div className="panel p-5">
      <p className="eyebrow">Correct Score Probability</p>
      <div className="mt-4 space-y-3">
        {scores.map((score) => (
          <div key={score.score}>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-900">{score.score}</span>
              <span className="text-slate-600">{formatPercent(score.probability)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-wc-blue to-wc-green" style={{ width: `${score.probability * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
