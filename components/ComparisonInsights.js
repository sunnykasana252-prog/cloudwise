"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatInr } from "@/lib/costCalculator";

function joinWinnerNames(winners) {
  return winners.map((w) => w.scenarioName).join(" & ");
}

export default function ComparisonInsights({ insights }) {
  if (!insights) return null;

  const {
    totalSelected,
    comparableCostCount,
    comparableElasticityCount,
    hasIncompleteCostData,
    hasIncompleteElasticityData,
    lowestCost,
    highestCost,
    allCostsEqual,
    greatestSavings,
    lowestBreaches,
    architecture,
    workloadObservations,
    costChartData,
    disclaimer,
  } = insights;

  return (
    <section
      aria-labelledby="comparison-insights-heading"
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
            Decision Support Insights
          </span>
          <h2
            id="comparison-insights-heading"
            className="mt-2 text-xl font-bold text-slate-900"
          >
            Key Findings Across {totalSelected} Scenarios
          </h2>
        </div>

        {(hasIncompleteCostData || hasIncompleteElasticityData) && (
          <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
            Partial data: insights use only scenarios with available metrics.
          </span>
        )}
      </div>

      {/* Insight Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Lowest & Highest Comparable Cost */}
        {lowestCost ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
              {allCostsEqual
                ? "Equal Comparable Monthly Cost"
                : lowestCost.isTie
                  ? "Lowest Comparable Cost (Tie)"
                  : "Lowest Comparable Monthly Cost"}
            </p>
            <p className="mt-1.5 text-base font-bold text-slate-900">
              {joinWinnerNames(lowestCost.winners)}
            </p>
            <p className="mt-1 text-sm font-semibold text-emerald-900">
              {formatInr(lowestCost.value)} / month
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              {hasIncompleteCostData
                ? `Based on ${comparableCostCount} of ${totalSelected} scenarios with cost data.`
                : "Lowest among each scenario's cheapest comparable option."}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Monthly Cost Comparison
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-800">
              Not enough comparable cost data
            </p>
            <p className="mt-1 text-xs text-slate-500">
              At least 2 selected scenarios must include saved cost estimates to
              compare monthly costs.
            </p>
          </div>
        )}

        {highestCost && !allCostsEqual ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
              {highestCost.isTie
                ? "Highest Comparable Cost (Tie)"
                : "Highest Comparable Monthly Cost"}
            </p>
            <p className="mt-1.5 text-base font-bold text-slate-900">
              {joinWinnerNames(highestCost.winners)}
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {formatInr(highestCost.value)} / month
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              Reflects higher workload scale, peak RPS, or user count.
            </p>
          </div>
        ) : (
          lowestCost && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Highest vs Lowest Spread
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-800">
                All comparable scenarios have identical minimum monthly cost (
                {formatInr(lowestCost.value)}).
              </p>
            </div>
          )
        )}

        {/* Greatest Autoscaling Savings */}
        {greatestSavings ? (
          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-sky-800">
              {greatestSavings.isTie
                ? "Greatest Autoscaling Savings (Tie)"
                : "Greatest Autoscaling Savings"}
            </p>
            <p className="mt-1.5 text-base font-bold text-slate-900">
              {joinWinnerNames(greatestSavings.winners)}
            </p>
            <p className="mt-1 text-sm font-semibold text-sky-900">
              {formatInr(greatestSavings.value)} / 24h
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              {hasIncompleteElasticityData
                ? `Based on ${comparableElasticityCount} of ${totalSelected} scenarios with elasticity data.`
                : "Saved vs fixed peak provisioning over 24 hours."}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Autoscaling Savings
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-800">
              Not enough comparable elasticity data
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Attach 24-hour simulations to at least 2 selected scenarios to
              compare autoscaling savings.
            </p>
          </div>
        )}

        {/* Lowest SLA Breach Hours */}
        {lowestBreaches ? (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-indigo-800">
              {lowestBreaches.isTie
                ? "Lowest SLA Breach Hours (Tie)"
                : "Lowest SLA Breach Hours"}
            </p>
            <p className="mt-1.5 text-base font-bold text-slate-900">
              {joinWinnerNames(lowestBreaches.winners)}
            </p>
            <p className="mt-1 text-sm font-semibold text-indigo-900">
              {lowestBreaches.value}{" "}
              {lowestBreaches.value === 1 ? "hour" : "hours"} / 24h
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              Fewer delay-induced under-capacity hours during traffic ramps.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              SLA Breach Comparison
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-800">
              Not enough comparable elasticity data
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Requires at least 2 selected scenarios with saved 24-hour
              simulations.
            </p>
          </div>
        )}
      </div>

      {/* Architecture & Workload Driver Notes */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h3 className="text-sm font-bold text-slate-900">
            Recommended Architecture Differences
          </h3>
          <div className="mt-2 space-y-1.5 text-xs text-slate-700">
            <p>
              <strong>Service Models:</strong>{" "}
              {architecture.serviceModels.length > 0
                ? architecture.serviceModels.join(", ")
                : "Not available"}{" "}
              {architecture.hasServiceDifferences
                ? "(scenarios differ in OS/management needs)"
                : "(all selected scenarios share the same service model)"}
            </p>
            <p>
              <strong>Deployment Models:</strong>{" "}
              {architecture.deploymentModels.length > 0
                ? architecture.deploymentModels.join(", ")
                : "Not available"}{" "}
              {architecture.hasDeploymentDifferences
                ? "(scenarios differ in campus residency or sharing scope)"
                : "(all selected scenarios share the same deployment model)"}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h3 className="text-sm font-bold text-slate-900">
            Workload Factors Explaining Differences
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
            {workloadObservations.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Chart when >= 2 scenarios have cost data */}
      {costChartData.length >= 2 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="text-sm font-bold text-slate-900">
            Monthly Cost Comparison Chart (INR — Comparable Scenarios)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Compares On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise
            monthly estimates across scenarios with saved cost data.
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={costChartData}
                margin={{ top: 10, right: 16, left: 10, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fill: "#334155", fontSize: 11 }} />
                <YAxis
                  tickFormatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`}
                  tick={{ fill: "#334155", fontSize: 11 }}
                  width={80}
                />
                <Tooltip
                  formatter={(value) => formatInr(value)}
                  contentStyle={{
                    borderRadius: "10px",
                    borderColor: "#cbd5e1",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar
                  dataKey="onDemandIaas"
                  name="On-Demand IaaS"
                  fill="#0284c7"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="reservedIaas"
                  name="Reserved IaaS"
                  fill="#0d9488"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="paas"
                  name="PaaS"
                  fill="#4f46e5"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="saas"
                  name="SaaS"
                  fill="#d97706"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="onPremise"
                  name="On-Premise"
                  fill="#475569"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Crucial technical caveat */}
      <div
        role="note"
        className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-900"
      >
        Important: {disclaimer}
      </div>
    </section>
  );
}
