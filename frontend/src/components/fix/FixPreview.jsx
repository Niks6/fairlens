export default function FixPreview({ beforeScore, afterScore }) {
  if (beforeScore == null || afterScore == null) return null;
  const delta = (afterScore - beforeScore).toFixed(1);
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
      <p>
        <span className="font-medium">Before:</span> {beforeScore} →{" "}
        <span className="font-medium">After:</span> {afterScore}{" "}
        <span className={Number(delta) >= 0 ? "text-emerald-700" : "text-red-700"}>
          ({delta >= 0 ? "+" : ""}
          {delta})
        </span>
      </p>
    </div>
  );
}
