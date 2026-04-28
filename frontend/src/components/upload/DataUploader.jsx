import { useCallback, useState } from "react";
import { Upload } from "lucide-react";
import { cn } from "../../lib/utils";

export default function DataUploader({ onFile, className }) {
  const [drag, setDrag] = useState(false);

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDrag(false);
      const f = e.dataTransfer?.files?.[0];
      if (f && f.name.endsWith(".csv")) onFile(f);
    },
    [onFile]
  );

  return (
    <div
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 transition",
        drag ? "border-indigo-500 bg-indigo-50" : "border-slate-300 bg-white hover:border-indigo-400",
        className
      )}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      onClick={() => document.getElementById("csv-input")?.click()}
    >
      <Upload className="h-10 w-10 text-indigo-500" />
      <p className="mt-3 text-sm font-medium text-slate-800">Drop CSV here or click to browse</p>
      <p className="mt-1 text-xs text-slate-500">First row must be column headers.</p>
      <input
        id="csv-input"
        type="file"
        accept=".csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
    </div>
  );
}
