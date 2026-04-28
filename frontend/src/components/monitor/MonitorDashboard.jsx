import { useState } from "react";
import { useMonitor } from "../../hooks/useMonitor";
import LookerEmbed from "./LookerEmbed";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

export default function MonitorDashboard() {
  const { checkFairness, loading } = useMonitor();
  const [metric, setMetric] = useState("demographic_parity_ratio");
  const [threshold, setThreshold] = useState(0.8);
  const [current, setCurrent] = useState(0.75);
  const [useCase, setUseCase] = useState("hiring");
  const [alert, setAlert] = useState(null);

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Drift check (API)</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Metric name</Label>
            <Input className="mt-1" value={metric} onChange={(e) => setMetric(e.target.value)} />
          </div>
          <div>
            <Label>Threshold</Label>
            <Input
              className="mt-1"
              type="number"
              step="0.05"
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
            />
          </div>
          <div>
            <Label>Current value</Label>
            <Input
              className="mt-1"
              type="number"
              step="0.05"
              value={current}
              onChange={(e) => setCurrent(Number(e.target.value))}
            />
          </div>
          <div>
            <Label>Use case</Label>
            <Input className="mt-1" value={useCase} onChange={(e) => setUseCase(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <Button
              disabled={loading}
              onClick={async () => {
                const data = await checkFairness({
                  metric_name: metric,
                  threshold,
                  current_value: current,
                  use_case: useCase,
                });
                setAlert(data);
              }}
            >
              Run check
            </Button>
          </div>
          {alert && (
            <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
              <p className="font-medium">{alert.drift_detected ? "Drift detected" : "Within threshold"}</p>
              <p className="mt-1 text-slate-700">{alert.alert}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Embedded analytics</h2>
        <LookerEmbed />
      </div>
    </div>
  );
}
