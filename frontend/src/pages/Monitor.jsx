import MonitorDashboard from "../components/monitor/MonitorDashboard";

export default function Monitor() {
  return (
    <div>
      <h1 className="text-2xl font-bold">Monitoring</h1>
      <p className="mt-1 text-sm text-slate-600">Fairness drift checks and embedded analytics.</p>
      <div className="mt-8">
        <MonitorDashboard />
      </div>
    </div>
  );
}
