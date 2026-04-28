import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

export default function BiasReport({ report }) {
  if (!report) {
    return <p className="text-sm text-slate-600">No report available.</p>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Executive summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-slate-700">{report.executive_summary}</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {(report.findings || []).map((f, i) => (
          <Card key={i}>
            <CardHeader>
              <CardTitle className="text-base capitalize">{f.attribute}</CardTitle>
              <p className="text-xs font-semibold uppercase text-indigo-600">{f.severity}</p>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-700">
              <p>{f.plain_explanation}</p>
              <p className="text-slate-600">
                <span className="font-medium text-slate-800">Impact: </span>
                {f.real_world_impact}
              </p>
              <p className="text-slate-600">
                <span className="font-medium text-slate-800">Legal risk: </span>
                {f.legal_risk}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {(report.proxy_warnings || []).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Proxy warnings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(report.proxy_warnings || []).map((p, i) => (
              <div key={i} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
                <p className="font-medium text-amber-900">{p.column}</p>
                <p className="text-amber-800">{p.plain_explanation}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {report.positive_observations && (
        <Card>
          <CardHeader>
            <CardTitle>Positive observations</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-700">{report.positive_observations}</p>
          </CardContent>
        </Card>
      )}

      {report.next_steps && (
        <Card>
          <CardHeader>
            <CardTitle>Next steps</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-700">{report.next_steps}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
