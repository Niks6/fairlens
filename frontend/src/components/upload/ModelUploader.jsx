import { Cpu } from "lucide-react";

export default function ModelUploader({ onFile }) {
  return (
    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 hover:border-indigo-400">
      <Cpu className="h-8 w-8 text-slate-500" />
      <p className="mt-2 text-sm font-medium text-slate-800">Upload .pkl / .joblib model</p>
      <input
        type="file"
        accept=".pkl,.joblib"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
    </label>
  );
}
