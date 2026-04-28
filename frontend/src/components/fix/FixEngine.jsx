import { useEffect, useState } from "react";
import { applyFix, getFixRecommendations } from "../../services/api";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Label } from "../ui/label";
import FixPreview from "./FixPreview";

export default function FixEngine({ auditId, labelColumn, protectedOptions, defaultFile }) {
  const [file, setFile] = useState(defaultFile || null);
  const [protectedAttribute, setProtectedAttribute] = useState(protectedOptions?.[0] || "");
  const [fixType, setFixType] = useState("reweight");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [recs, setRecs] = useState([]);

  useEffect(() => {
    if ((protectedOptions || []).length && !protectedOptions.includes(protectedAttribute)) {
      setProtectedAttribute(protectedOptions[0]);
    }
  }, [protectedOptions, protectedAttribute]);

  useEffect(() => {
    if (!auditId) return;
    (async () => {
      try {
        const data = await getFixRecommendations(auditId);
        setRecs(data.recommendations || []);
      } catch {
        setRecs([]);
      }
    })();
  }, [auditId]);

  const onApply = async () => {
    if (!file || !auditId) {
      setError("Select the same CSV and ensure audit id is present.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await applyFix({
        file,
        protectedAttribute,
        labelColumn,
        fixType,
        auditId,
      });
      setResult(res);
    } catch (e) {
      setError(e.response?.data?.detail || e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {recs.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {recs.map((r, i) => (
            <Card key={i}>
              <CardHeader>
                <CardTitle className="text-base">{r.fix_name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm text-slate-700">
                <p>{r.what_it_does}</p>
                <p className="text-xs text-slate-500">
                  Difficulty: {r.difficulty} · {r.expected_improvement}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Apply a fix (demo)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Re-upload same CSV</Label>
            <input
              type="file"
              accept=".csv"
              className="mt-1 block w-full text-sm"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>
          <div>
            <Label>Protected attribute</Label>
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={protectedAttribute}
              onChange={(e) => setProtectedAttribute(e.target.value)}
            >
              {(protectedOptions || []).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="fix"
                checked={fixType === "reweight"}
                onChange={() => setFixType("reweight")}
              />
              Reweight (balanced sample)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="fix"
                checked={fixType === "resample"}
                onChange={() => setFixType("resample")}
              />
              Resample (SMOTE / oversample)
            </label>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button disabled={loading} onClick={onApply}>
            {loading ? "Applying…" : "Apply fix & measure"}
          </Button>
          {result && (
            <div className="space-y-3">
              <FixPreview beforeScore={result.before_score} afterScore={result.after_score} />
              <p className="text-sm text-slate-700">{result.plain_explanation}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
