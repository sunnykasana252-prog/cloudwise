import Link from "next/link";
import ScenariosList from "@/components/ScenariosList";

export const metadata = {
  title: "Saved Scenarios — CloudWise",
  description:
    "View, inspect, and manage cloud architecture scenarios stored in Neon PostgreSQL.",
};

export default function ScenariosPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
              Phase 5 • Neon PostgreSQL Persistence
            </span>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Saved Cloud Scenarios
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
              Revisit saved workload assessments, cloud recommendations, monthly
              cost comparisons, and 24-hour elasticity simulations persisted in
              Neon PostgreSQL.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/compare"
              className="inline-flex w-fit items-center justify-center rounded-xl border border-indigo-300 bg-indigo-50 px-5 py-2.5 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-100"
            >
              Compare Scenarios
            </Link>
            <Link
              href="/advisor"
              className="inline-flex w-fit items-center justify-center rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700"
            >
              New Workload Assessment
            </Link>
          </div>
        </div>
      </section>

      <ScenariosList />
    </div>
  );
}
