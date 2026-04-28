import { useMemo } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

/** Diverging: #16A34A above avg, #DC2626 below, neutral near avg. */
function mixColor(rate, avg, minR, maxR) {
  if (rate == null || Number.isNaN(rate)) return "#e2e8f0";
  const green = [22, 163, 74];
  const red = [220, 38, 38];
  const neutral = [245, 158, 11];
  const hi = Math.max(1e-6, maxR - avg);
  const lo = Math.max(1e-6, avg - minR);
  if (rate >= avg) {
    const t = Math.min(1, (rate - avg) / hi);
    return `rgb(${lerp(neutral[0], green[0], t)},${lerp(neutral[1], green[1], t)},${lerp(neutral[2], green[2], t)})`;
  }
  const t = Math.min(1, (avg - rate) / lo);
  return `rgb(${lerp(neutral[0], red[0], t)},${lerp(neutral[1], red[1], t)},${lerp(neutral[2], red[2], t)})`;
}

export default function BiasHeatmap({ intersectionalData }) {
  const matrices = useMemo(() => {
    const out = [];
    for (const [pairKey, block] of Object.entries(intersectionalData || {})) {
      const gm = block?.group_metrics || {};
      const rates = Object.values(gm)
        .map((s) => s?.positive_rate)
        .filter((x) => typeof x === "number");
      const minR = rates.length ? Math.min(...rates) : 0;
      const maxR = rates.length ? Math.max(...rates) : 1;
      const avg = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : 0.5;

      const map = new Map();
      const rowSet = new Set();
      const colSet = new Set();
      for (const label of Object.keys(gm)) {
        const parts = label.split(" × ").map((s) => s.trim());
        if (parts.length === 2) {
          const [r, c] = parts;
          rowSet.add(r);
          colSet.add(c);
          map.set(`${r}||${c}`, gm[label]);
        }
      }
      const rows = [...rowSet].sort();
      const cols = [...colSet].sort();
      if (rows.length && cols.length) out.push({ pairKey, rows, cols, map, avg, minR, maxR });
    }
    return out;
  }, [intersectionalData]);

  if (!matrices.length) {
    return (
      <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
        Select at least two protected attributes to see an intersectional heatmap.
      </p>
    );
  }

  return (
    <Tooltip.Provider>
      <div className="space-y-8">
        {matrices.map(({ pairKey, rows, cols, map, avg, minR, maxR }) => (
          <div key={pairKey}>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
              {pairKey.replace("_x_", " × ")}
            </p>
            <div
              className="inline-grid gap-1"
              style={{ gridTemplateColumns: `auto repeat(${cols.length}, minmax(4rem, 1fr))` }}
            >
              <div />
              {cols.map((c) => (
                <div key={c} className="px-1 text-center text-xs font-medium text-slate-600">
                  {c}
                </div>
              ))}
              {rows.map((r) => [
                <div key={`${pairKey}-${r}-lab`} className="pr-2 text-right text-xs font-medium text-slate-600">
                  {r}
                </div>,
                ...cols.map((c) => {
                  const cell = map.get(`${r}||${c}`);
                  const pr = cell?.positive_rate;
                  const bg = mixColor(pr, avg, minR, maxR);
                  return (
                    <Tooltip.Root key={`${pairKey}-${r}-${c}`} delayDuration={100}>
                      <Tooltip.Trigger asChild>
                        <button
                          type="button"
                          className="h-10 rounded-md border border-slate-200 text-xs font-semibold text-white shadow-inner transition hover:ring-2 hover:ring-indigo-400"
                          style={{ backgroundColor: bg }}
                        >
                          {typeof pr === "number" ? `${(pr * 100).toFixed(0)}%` : "—"}
                        </button>
                      </Tooltip.Trigger>
                      <Tooltip.Content
                        className="rounded-md bg-slate-900 px-2 py-1 text-xs text-white shadow"
                        sideOffset={4}
                      >
                        {typeof pr === "number" ? `Positive rate: ${(pr * 100).toFixed(1)}%` : "No data"}
                        {cell?.count != null ? ` · n=${cell.count}` : ""}
                        <Tooltip.Arrow className="fill-slate-900" />
                      </Tooltip.Content>
                    </Tooltip.Root>
                  );
                }),
              ])}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Colors diverge from the average positive rate ({(avg * 100).toFixed(1)}%): greener above
              average, redder below.
            </p>
          </div>
        ))}
      </div>
    </Tooltip.Provider>
  );
}
