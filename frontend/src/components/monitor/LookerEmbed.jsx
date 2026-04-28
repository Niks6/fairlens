const url = import.meta.env.VITE_LOOKER_STUDIO_URL;

export default function LookerEmbed() {
  if (!url) {
    return (
      <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
        Set <code className="text-xs">VITE_LOOKER_STUDIO_URL</code> to embed a Looker Studio report.
      </p>
    );
  }
  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 shadow-sm">
      <iframe title="Looker Studio" src={url} className="h-full w-full" allowFullScreen />
    </div>
  );
}
