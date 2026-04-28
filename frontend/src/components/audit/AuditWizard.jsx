import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { startAudit } from "../../services/api";
import DataUploader from "../upload/DataUploader";
import MetricsPanel from "./MetricsPanel";
import BiasReport from "./BiasReport";
import BiasHeatmap from "./BiasHeatmap";
import FixEngine from "../fix/FixEngine";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Progress } from "../ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { downloadCertificate } from "../../services/api";

const STEPS = ["Upload", "Configure", "Running", "Results"];

export default function AuditWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [file, setFile] = useState(null);
  const [previewRows, setPreviewRows] = useState([]);
  const [columns, setColumns] = useState([]);
  const [bigQueryMode, setBigQueryMode] = useState(false);
  const [config, setConfig] = useState({
    labelColumn: "",
    protectedAttributes: [],
    useCase: "other",
    organizationName: "",
    favorableLabel: 1,
    proxyThreshold: 0.5,
  });
  const [auditResult, setAuditResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");

  const handleFileUpload = (uploadedFile) => {
    setFile(uploadedFile);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const lines = text.split("\n").filter(Boolean);
      const firstLine = lines[0] || "";
      const cols = firstLine.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      setColumns(cols);
      const rows = lines.slice(1, 6).map((line) => {
        const cells = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
        return cols.reduce((acc, col, i) => {
          acc[col] = cells[i] ?? "";
          return acc;
        }, {});
      });
      setPreviewRows(rows);
    };
    const chunk = uploadedFile.slice ? uploadedFile.slice(0, 256 * 1024) : uploadedFile;
    reader.readAsText(chunk);
    setStep(1);
  };

  useEffect(() => {
    if (step !== 2 || !loading) return;
    setProgress(10);
    setStatusMsg("Analyzing dataset…");
    const t1 = setTimeout(() => {
      setProgress(45);
      setStatusMsg("Running fairness metrics…");
    }, 400);
    const t2 = setTimeout(() => {
      setProgress(75);
      setStatusMsg("Generating AI report…");
    }, 1200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [step, loading]);

  const handleRunAudit = async () => {
    if (!file || !config.labelColumn || !config.protectedAttributes.length) {
      setError("Choose a label column and at least one protected attribute.");
      return;
    }
    setStep(2);
    setLoading(true);
    setError(null);
    setProgress(5);
    try {
      const result = await startAudit({
        file,
        protectedAttributes: config.protectedAttributes,
        labelColumn: config.labelColumn,
        favorableLabel: config.favorableLabel,
        useCase: config.useCase,
        organizationName: config.organizationName || "Your Organization",
        proxyThreshold: config.proxyThreshold,
      });
      setProgress(100);
      setAuditResult(result);
      setStep(3);
    } catch (e) {
      setError(e.response?.data?.detail || e.message || "Audit failed");
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const toggleProtected = (col) => {
    setConfig((c) => {
      const set = new Set(c.protectedAttributes);
      if (set.has(col)) set.delete(col);
      else set.add(col);
      return { ...c, protectedAttributes: [...set] };
    });
  };

  const scoreDisplay = auditResult?.fairness_score ?? 0;
  const score = Math.min(100, Math.max(0, scoreDisplay));
  const scoreColor =
    score >= 80 ? "text-emerald-600" : score >= 60 ? "text-amber-600" : "text-red-600";

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        {STEPS.map((s, i) => (
          <div
            key={s}
            className={`flex-1 rounded-lg px-2 py-2 text-center text-xs font-medium ${
              i === step ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-600"
            }`}
          >
            {s}
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {step === 0 && (
        <div className="space-y-4">
          <DataUploader onFile={handleFileUpload} />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={bigQueryMode}
              onChange={(e) => setBigQueryMode(e.target.checked)}
            />
            Connect to BigQuery (advanced — wire to backend dataset job)
          </label>
          {bigQueryMode && (
            <p className="text-xs text-amber-800">
              BigQuery connector is not wired in this demo UI; use CSV upload or call backend
              directly.
            </p>
          )}
        </div>
      )}

      {step === 1 && (
        <Card>
          <CardContent className="space-y-6 p-6">
            <div>
              <Label>Label column (outcome)</Label>
              <select
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={config.labelColumn}
                onChange={(e) => setConfig((c) => ({ ...c, labelColumn: e.target.value }))}
              >
                <option value="">Select…</option>
                {columns.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Protected attributes</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {columns
                  .filter((c) => c !== config.labelColumn)
                  .map((c) => (
                    <label key={c} className="flex items-center gap-1 text-sm">
                      <input
                        type="checkbox"
                        checked={config.protectedAttributes.includes(c)}
                        onChange={() => toggleProtected(c)}
                      />
                      {c}
                    </label>
                  ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Use case</Label>
                <div className="mt-2 flex flex-col gap-2 text-sm">
                  {["hiring", "loan", "medical", "other"].map((u) => (
                    <label key={u} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="usecase"
                        checked={config.useCase === u}
                        onChange={() => setConfig((c) => ({ ...c, useCase: u }))}
                      />
                      {u.charAt(0).toUpperCase() + u.slice(1)}
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <Label>Organization name</Label>
                  <Input
                    className="mt-1"
                    value={config.organizationName}
                    onChange={(e) => setConfig((c) => ({ ...c, organizationName: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Favorable label value</Label>
                  <Input
                    className="mt-1"
                    type="number"
                    value={config.favorableLabel}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, favorableLabel: Number(e.target.value) }))
                    }
                  />
                </div>
                <div>
                  <Label>Proxy correlation threshold (0–1)</Label>
                  <Input
                    className="mt-1"
                    type="number"
                    step="0.05"
                    min={0}
                    max={1}
                    value={config.proxyThreshold}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, proxyThreshold: Number(e.target.value) }))
                    }
                  />
                </div>
              </div>
            </div>
            {previewRows.length > 0 && (
              <div>
                <Label>Preview (first 5 rows)</Label>
                <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
                  <table className="min-w-full text-left text-xs">
                    <thead className="bg-slate-100">
                      <tr>
                        {columns.map((c) => (
                          <th key={c} className="px-2 py-1 font-medium">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row, i) => (
                        <tr key={i} className="border-t border-slate-100">
                          {columns.map((c) => (
                            <td key={c} className="px-2 py-1">
                              {row[c]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button onClick={handleRunAudit}>Run audit</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardContent className="space-y-4 p-8">
            <Progress value={progress} />
            <p className="text-sm text-slate-700">{statusMsg || "Working…"}</p>
            <p className="text-xs text-slate-500">Typical runtime: 30–60 seconds depending on size.</p>
          </CardContent>
        </Card>
      )}

      {step === 3 && auditResult && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Overall fairness score</p>
              <p className={`text-5xl font-bold ${scoreColor}`}>{score}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => downloadCertificate(auditResult.audit_id)}>Download certificate</Button>
              <Button variant="outline" onClick={() => navigate(`/audit/${auditResult.audit_id}`)}>
                Open saved audit
              </Button>
            </div>
          </div>

          <Tabs defaultValue="report">
            <TabsList>
              <TabsTrigger value="report">Gemini report</TabsTrigger>
              <TabsTrigger value="metrics">Technical metrics</TabsTrigger>
              <TabsTrigger value="fixes">Fix recommendations</TabsTrigger>
            </TabsList>
            <TabsContent value="report">
              <BiasReport report={auditResult.gemini_report} />
            </TabsContent>
            <TabsContent value="metrics">
              <MetricsPanel auditResults={auditResult.audit_results} />
              <div className="mt-8">
                <h3 className="mb-2 text-sm font-semibold text-slate-800">Intersectional heatmap</h3>
                <BiasHeatmap intersectionalData={auditResult.audit_results?.intersectional || {}} />
              </div>
            </TabsContent>
            <TabsContent value="fixes">
              <FixEngine
                auditId={auditResult.audit_id}
                labelColumn={config.labelColumn}
                protectedOptions={config.protectedAttributes}
                defaultFile={file}
              />
            </TabsContent>
          </Tabs>

          <Button variant="outline" onClick={() => window.location.reload()}>
            Start over
          </Button>
        </div>
      )}
    </div>
  );
}
