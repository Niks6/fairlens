import AuditWizard from "../components/audit/AuditWizard";

export default function NewAudit() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">New fairness audit</h1>
      <p className="mt-1 text-sm text-slate-600">
        Upload a CSV, map protected attributes, and run the FairLens bias engine.
      </p>
      <div className="mt-8">
        <AuditWizard />
      </div>
    </div>
  );
}
