import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getAudit } from "../services/api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import BiasReport from "../components/audit/BiasReport";
import MetricsPanel from "../components/audit/MetricsPanel";
import BiasHeatmap from "../components/audit/BiasHeatmap";
import FixEngine from "../components/fix/FixEngine";
import { Button } from "../components/ui/button";
import { downloadCertificate } from "../services/api";

export default function AuditResults() {
  const { auditId } = useParams();
  const [doc, setDoc] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const d = await getAudit(auditId);
        if (!cancelled) setDoc(d);
      } catch (e) {
        if (!cancelled) setErr(e.response?.data?.detail || "Failed to load audit");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [auditId]);

  if (err) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        {err}{" "}
        <Link to="/audit/new" className="font-medium underline">
          Start over
        </Link>
      </div>
    );
  }
  if (!doc) return <p className="text-sm text-slate-600">Loading audit…</p>;

  const score = Math.min(100, Math.max(0, doc.fairness_score ?? 0));
  const scoreColor = score >= 80 ? "text-emerald-600" : score >= 60 ? "text-amber-600" : "text-red-600";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Audit results</h1>
          <p className="text-sm text-slate-600">{doc.organization} · {doc.use_case}</p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-wide text-slate-500">Fairness score</p>
          <p className={`text-4xl font-bold ${scoreColor}`}>{score}</p>
        </div>
      </div>

      <Tabs defaultValue="report">
        <TabsList>
          <TabsTrigger value="report">Gemini report</TabsTrigger>
          <TabsTrigger value="metrics">Technical metrics</TabsTrigger>
          <TabsTrigger value="fixes">Fixes</TabsTrigger>
        </TabsList>
        <TabsContent value="report">
          <BiasReport report={doc.gemini_report} />
        </TabsContent>
        <TabsContent value="metrics">
          <MetricsPanel auditResults={doc.audit_results} />
          <div className="mt-8">
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Intersectional view</h3>
            <BiasHeatmap intersectionalData={doc.audit_results?.intersectional || {}} />
          </div>
        </TabsContent>
        <TabsContent value="fixes">
          <FixEngine
            auditId={doc.id}
            labelColumn={doc.label_column}
            protectedOptions={doc.protected_attributes || []}
          />
        </TabsContent>
      </Tabs>

      <div className="flex gap-3">
        <Button onClick={() => downloadCertificate(doc.id)}>Download certificate (PDF)</Button>
        <Link to="/audit/new">
          <Button variant="outline">New audit</Button>
        </Link>
      </div>
    </div>
  );
}
