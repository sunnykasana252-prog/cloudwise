import Link from "next/link";
import HowWeDecideSection from "@/components/HowWeDecideSection";

export const metadata = {
  title: "How We Decide — CloudWise",
  description:
    "Transparent rule-based logic explaining how CloudWise recommends IaaS, PaaS, SaaS and Public, Private, Hybrid, or Community Cloud.",
};

export default function HowWeDecidePage() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
              Transparent Rule Engine
            </span>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How CloudWise Recommends Your Architecture
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
              CloudWise uses clear, auditable engineering rules rather than
              opaque heuristics. Every recommendation shows the exact rule and
              workload factors behind the decision.
            </p>
          </div>
          <Link
            href="/advisor"
            className="inline-flex w-fit items-center justify-center rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700"
          >
            Open Workload Advisor
          </Link>
        </div>
      </section>

      <HowWeDecideSection />
    </div>
  );
}
