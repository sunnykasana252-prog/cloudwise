import { Suspense } from "react";
import ScenarioDetailView from "@/components/ScenarioDetailView";

export const metadata = {
  title: "Scenario Details — CloudWise",
  description:
    "Inspect saved workload inputs, recommendation reasons, cost estimates, and 24-hour elasticity simulation.",
};

async function ScenarioDetailContent({ params }) {
  const { id } = await params;
  return <ScenarioDetailView scenarioId={id} />;
}

export default function ScenarioDetailPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 shadow-xs">
          Loading scenario details...
        </div>
      }
    >
      <ScenarioDetailContent params={params} />
    </Suspense>
  );
}
