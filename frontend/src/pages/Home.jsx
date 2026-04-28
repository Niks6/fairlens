import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 px-8 py-14 text-white shadow-lg">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">FairLens</h1>
        <p className="mt-3 max-w-2xl text-indigo-100">
          Audit datasets and models for bias, read plain-language findings, apply fixes, and monitor
          fairness over time — built for HR, compliance, and healthcare teams.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/audit/new">
            <Button className="bg-white text-indigo-700 hover:bg-indigo-50">Start an audit</Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="outline" className="border-white/40 text-white hover:bg-white/10">
              View dashboard
            </Button>
          </Link>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-3">
        {[
          {
            title: "Dataset audits",
            body: "Disparate impact, intersections, and proxy detection before you ship a model.",
          },
          {
            title: "AI narrative",
            body: "Gemini turns metrics into compliance-ready language with clear next steps.",
          },
          {
            title: "Remediation",
            body: "Reweight or resample, preview before/after scores, export a PDF certificate.",
          },
        ].map((c) => (
          <Card key={c.title}>
            <CardHeader>
              <CardTitle>{c.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600">{c.body}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
