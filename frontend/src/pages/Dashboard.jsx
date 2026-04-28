import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listAudits } from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";

export default function Dashboard() {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await listAudits();
        setItems(Array.isArray(data) ? data : []);
      } catch (e) {
        setErr(e.response?.data?.detail || e.message);
      }
    })();
  }, []);

  if (err) {
    return <p className="text-sm text-red-600">{err}</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Link
          to="/audit/new"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          New audit
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {items.length === 0 && <p className="text-sm text-slate-600">No audits yet.</p>}
        {items.map((a) => (
          <Link key={a.id} to={`/audit/${a.id}`}>
            <Card className="transition hover:border-indigo-300 hover:shadow-md">
              <CardHeader>
                <CardTitle className="text-base">{a.organization}</CardTitle>
                <p className="text-xs text-slate-500">
                  {a.use_case} · {a.created_at?.slice(0, 10)} · score {a.fairness_score}
                </p>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600">{a.dataset_rows} rows</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
