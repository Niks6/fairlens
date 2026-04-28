import { Button } from "../ui/button";

export default function ComplianceCert({ auditId, onDownload }) {
  if (!auditId) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-sm text-slate-700">Generate a PDF certificate for this audit.</p>
      <Button className="mt-3" onClick={() => onDownload?.(auditId)}>
        Download compliance certificate
      </Button>
    </div>
  );
}
