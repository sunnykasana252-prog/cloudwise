import { DECISION_RULES_GUIDE } from "@/lib/recommendationEngine";

export default function HowWeDecideSection({
  highlightServiceRuleId = null,
  highlightDeploymentRuleId = null,
}) {
  return (
    <section
      aria-labelledby="how-we-decide-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="how-we-decide-heading"
            className="text-xl font-bold text-slate-900"
          >
            How We Decide
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Every recommendation comes from transparent, deterministic rules—never
            random outputs or black-box AI guesses.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          {DECISION_RULES_GUIDE.engineType}
        </span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Service Model Rules */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-sky-700">
            1. Service Model Rules (IaaS / PaaS / SaaS)
          </h3>
          <div className="space-y-3">
            {DECISION_RULES_GUIDE.serviceRules.map((rule) => {
              const isMatched = highlightServiceRuleId === rule.id;
              return (
                <div
                  key={rule.id}
                  className={`rounded-xl border p-4 transition ${
                    isMatched
                      ? "border-sky-300 bg-sky-50/80 ring-1 ring-sky-200"
                      : "border-slate-200 bg-slate-50/70"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-700">
                      Rule {rule.id}
                    </span>
                    <div className="flex items-center gap-2">
                      {isMatched && (
                        <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                          Matched
                        </span>
                      )}
                      <span className="rounded-md bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-900 ring-1 ring-slate-200">
                        &rarr; {rule.outcome}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    If {rule.condition}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {rule.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Deployment Model Rules */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-indigo-700">
            2. Deployment Model Rules (Public / Private / Hybrid / Community)
          </h3>
          <div className="space-y-3">
            {DECISION_RULES_GUIDE.deploymentRules.map((rule) => {
              const isMatched = highlightDeploymentRuleId === rule.id;
              return (
                <div
                  key={rule.id}
                  className={`rounded-xl border p-4 transition ${
                    isMatched
                      ? "border-indigo-300 bg-indigo-50/80 ring-1 ring-indigo-200"
                      : "border-slate-200 bg-slate-50/70"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-700">
                      Rule {rule.id}
                    </span>
                    <div className="flex items-center gap-2">
                      {isMatched && (
                        <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                          Matched
                        </span>
                      )}
                      <span className="rounded-md bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-900 ring-1 ring-slate-200">
                        &rarr; {rule.outcome}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    If {rule.condition}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {rule.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Supporting Factors */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <h3 className="text-sm font-semibold text-slate-900">
          3. Supporting Workload Factors Considered
        </h3>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600">
          {DECISION_RULES_GUIDE.supportingFactors.map((factor) => (
            <li key={factor}>{factor}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
