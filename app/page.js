import Link from "next/link";
import HealthBadge from "@/components/HealthBadge";
import {
  ABES_RATE_CARD,
  APP_INFO,
  SYSTEM_PARAMETERS,
} from "@/lib/config";

const PHASES = [
  { phase: "Phase 1", title: "Foundation & Health Check", status: "Done" },
  { phase: "Phase 2", title: "Workload Form & Recommendation Engine", status: "Done" },
  { phase: "Phase 3", title: "Monthly Cost Comparison", status: "Done" },
  { phase: "Phase 4", title: "24-Hour Elasticity Simulator", status: "Done" },
  { phase: "Phase 5", title: "Neon PostgreSQL & Saved Scenarios", status: "Done" },
  { phase: "Phase 6", title: "Side-by-Side Scenario Comparison", status: "Active" },
  { phase: "Phase 7", title: "Deployment & Final Verification", status: "Planned" },
];

export default function Home() {
  const iaasTiers = Object.values(ABES_RATE_CARD.iaas);

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
              Phase 6 • Side-by-Side Scenario Comparison
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Make smarter cloud architecture &amp; cost decisions.
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              {APP_INFO.name} helps startups evaluate IaaS, PaaS, and SaaS
              models, pick the right deployment topology, compare monthly costs
              using the {APP_INFO.rateCardName}, and simulate 24-hour elastic
              scaling.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/advisor"
                className="inline-flex items-center justify-center rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700"
              >
                Launch Workload Advisor
              </Link>
              <Link
                href="/elasticity"
                className="inline-flex items-center justify-center rounded-xl border border-indigo-300 bg-indigo-50 px-5 py-2.5 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-100"
              >
                24h Elasticity Simulator
              </Link>
              <Link
                href="/scenarios"
                className="inline-flex items-center justify-center rounded-xl border border-emerald-300 bg-emerald-50 px-5 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100"
              >
                Saved Scenarios
              </Link>
              <Link
                href="/compare"
                className="inline-flex items-center justify-center rounded-xl border border-amber-300 bg-amber-50 px-5 py-2.5 text-sm font-semibold text-amber-900 transition hover:bg-amber-100"
              >
                Compare Scenarios
              </Link>
              <Link
                href="/how-we-decide"
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                How We Decide
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm lg:w-72">
            <p className="font-semibold text-slate-900">Scaling Formula</p>
            <p className="mt-1.5 font-mono text-xs leading-relaxed text-slate-700">
              instances = max(1, ceil(RPS / (capacity × 0.70)))
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Centralized in <code className="font-mono">lib/config.js</code>
            </p>
          </div>
        </div>
      </section>

      {/* Live API Health Check */}
      <HealthBadge />

      {/* Central Config & Rate Card Overview */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Fixed System Parameters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-semibold text-slate-900">
            Fixed System Parameters
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Core rules applied across the cost and elasticity engines.
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-500">
                Target Utilisation
              </dt>
              <dd className="mt-1 text-2xl font-bold text-slate-900">
                {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}%
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-500">
                Minimum Instances
              </dt>
              <dd className="mt-1 text-2xl font-bold text-slate-900">
                {SYSTEM_PARAMETERS.minInstances} / hour
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-500">
                Scale-Up Delay
              </dt>
              <dd className="mt-1 text-2xl font-bold text-slate-900">
                {SYSTEM_PARAMETERS.scaleUpDelayHours} hour
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-500">
                Billing Month
              </dt>
              <dd className="mt-1 text-2xl font-bold text-slate-900">
                {SYSTEM_PARAMETERS.hoursPerMonth} hrs
              </dd>
            </div>
          </dl>
        </div>

        {/* Fictional ABES Cloud Rate Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {APP_INFO.rateCardName}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Fictional pricing used for transparent cost simulation.
              </p>
            </div>
            <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
              Simulated
            </span>
          </div>

          <div className="mt-5 space-y-2.5 text-sm">
            {iaasTiers.map((tier) => (
              <div
                key={tier.id}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5"
              >
                <span className="font-medium text-slate-800">{tier.name}</span>
                <span className="font-mono text-xs text-slate-600 sm:text-sm">
                  {ABES_RATE_CARD.currencySymbol}
                  {tier.hourlyRateInr}/hr • {tier.capacityRps} req/s
                </span>
              </div>
            ))}

            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5">
              <span className="font-medium text-slate-800">
                {ABES_RATE_CARD.reservedIaas.name}
              </span>
              <span className="font-mono text-xs text-slate-600 sm:text-sm">
                {Math.round(ABES_RATE_CARD.reservedIaas.discountRate * 100)}%
                off • {ABES_RATE_CARD.reservedIaas.billedHoursPerMonth} hrs/mo
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5">
              <span className="font-medium text-slate-800">
                {ABES_RATE_CARD.paas.name}
              </span>
              <span className="font-mono text-xs text-slate-600 sm:text-sm">
                {ABES_RATE_CARD.currencySymbol}
                {ABES_RATE_CARD.paas.hourlyRateInr}/hr •{" "}
                {ABES_RATE_CARD.paas.capacityRpsPerInstance} req/s
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5">
              <span className="font-medium text-slate-800">
                {ABES_RATE_CARD.saas.name}
              </span>
              <span className="font-mono text-xs text-slate-600 sm:text-sm">
                {ABES_RATE_CARD.currencySymbol}
                {ABES_RATE_CARD.saas.monthlyRatePerUserInr}/user/mo • Unlimited
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5">
              <span className="font-medium text-slate-800">
                {ABES_RATE_CARD.onPremise.name}
              </span>
              <span className="font-mono text-xs text-slate-600 sm:text-sm">
                {ABES_RATE_CARD.currencySymbol}2,40,000 / 36 mo +{" "}
                {ABES_RATE_CARD.currencySymbol}3,000/mo
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Build Roadmap */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">
          Project Build Roadmap
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Incremental phases verified step by step.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PHASES.map((item) => {
            const isActive = item.status === "Active";
            const isDone = item.status === "Done";
            return (
              <div
                key={item.phase}
                className={`rounded-xl border p-3.5 ${
                  isActive
                    ? "border-sky-200 bg-sky-50/70"
                    : isDone
                      ? "border-emerald-200 bg-emerald-50/60"
                      : "border-slate-200 bg-slate-50/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                    {item.phase}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      isActive
                        ? "bg-sky-600 text-white"
                        : isDone
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium text-slate-900">
                  {item.title}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
