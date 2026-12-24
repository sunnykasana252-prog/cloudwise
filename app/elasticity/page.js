import { Suspense } from "react";
import ElasticitySimulator from "@/components/ElasticitySimulator";

export const metadata = {
  title: "24-Hour Elasticity Simulator — CloudWise",
  description:
    "Simulate hourly autoscaling vs fixed peak provisioning over 24 hours, including scale-up delay SLA breaches and cost savings.",
};

export default function ElasticityPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <span className="inline-flex items-center rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
          Phase 4 • 24-Hour Elasticity &amp; Autoscaling Simulator
        </span>
        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          24-Hour Elasticity &amp; Autoscaling Simulator
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">
          Compare fixed peak provisioning against hourly autoscaling with a
          1-hour scale-up delay, 70% target utilisation, and minimum 1 instance
          per hour using the fictional ABES Cloud rate card.
        </p>
      </section>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Loading elasticity simulator...
          </div>
        }
      >
        <ElasticitySimulator />
      </Suspense>
    </div>
  );
}
