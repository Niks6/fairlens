import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

export default function MetricsPanel({ auditResults }) {
  const per = auditResults?.per_attribute || {};
  const chartData = Object.entries(per).map(([name, v]) => ({
    name,
    disparateImpact: v.disparate_impact_ratio ?? v.demographic_parity_ratio ?? 0,
    eeoc: v.eeoc_flag ? 1 : 0,
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Disparate impact by attribute</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          {chartData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 12 }} tickFormatter={(v) => v.toFixed(1)} />
                <Tooltip formatter={(v) => [Number(v).toFixed(3), "Ratio"]} />
                <Bar dataKey="disparateImpact" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-slate-600">No metrics to display.</p>
          )}
          <p className="mt-2 text-xs text-slate-500">
            Values below 0.8 relative to the highest group often warrant review (EEOC-style rule of
            thumb).
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Group breakdown</CardTitle>
        </CardHeader>
        <CardContent className="max-h-80 space-y-4 overflow-y-auto text-sm">
          {Object.entries(per).map(([attr, block]) => (
            <div key={attr}>
              <p className="font-semibold text-slate-800">{attr}</p>
              <ul className="mt-1 space-y-1 text-slate-600">
                {Object.entries(block.group_metrics || {}).map(([g, m]) => (
                  <li key={g}>
                    <span className="font-medium">{g}</span>: positive rate{" "}
                    {((m.positive_rate || 0) * 100).toFixed(1)}%, n={m.count}
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-slate-500">
                Severity: {block.severity} · EEOC flag: {block.eeoc_flag ? "yes" : "no"}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
