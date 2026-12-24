import AdvisorWorkspace from "@/components/AdvisorWorkspace";

export const metadata = {
  title: "Workload Advisor — CloudWise",
  description:
    "Assess your startup or campus workload and get a rule-based cloud service and deployment model recommendation.",
};

export default function AdvisorPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <span className="inline-flex items-center rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
          Phase 2 • Workload &amp; Recommendation Engine
        </span>
        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Cloud Workload Advisor
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">
          Provide your application&apos;s user base, request rate, storage,
          data transfer, and compliance constraints. CloudWise evaluates your
          workload using transparent rules to recommend the right service and
          deployment model.
        </p>
      </section>

      <AdvisorWorkspace />
    </div>
  );
}
