import { Suspense } from "react";
import ScenarioComparison from "@/components/ScenarioComparison";

export const metadata = {
  title: "Compare Scenarios — CloudWise",
  description:
    "Compare 2 to 4 saved cloud workload scenarios side by side across architecture recommendations, monthly costs, and 24-hour elasticity metrics.",
};

export default function ComparePage() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <span className="inline-flex items-center rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
          Phase 6 • Side-by-Side Scenario Comparison
        </span>
        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Compare Saved Cloud Scenarios
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">
          Select 2 to 4 saved scenarios from Neon PostgreSQL to compare
          workload configurations, recommended cloud architectures, fictional
          ABES monthly cost estimates, and 24-hour elasticity performance side
          by side.
        </p>
      </section>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Loading scenario comparison...
          </div>
        }
      >
        <ScenarioComparison />
      </Suspense>
    </div>
  );
}
