"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatInr, NOT_PRICED_STATUS } from "@/lib/costCalculator";

const BAR_COLORS = {
  on_demand_iaas: "#0284c7",
  reserved_iaas: "#0d9488",
  paas: "#4f46e5",
  saas: "#d97706",
  on_premise: "#475569",
};

export default function CostComparisonSection({ costData }) {
  const {
    options,
    cheapestOption,
    storageAndTransfer,
    workloadRequirements,
    costDriversExplanation,
    disclaimers,
    billingHoursPerMonth,
    targetUtilisationPercent,
  } = costData;

  const chartData = options.map((option) => ({
    id: option.id,
    name: option.name,
    monthlyTotalInr: option.monthlyTotalInr,
  }));

  return (
    <section
      id="cost-comparison"
      aria-labelledby="cost-comparison-heading"
      className="space-y-6"
    >
      {/* Section Header & Fictional Rate Card Disclaimer */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              Phase 3 • Monthly Cost Comparison
            </span>
            <h2
              id="cost-comparison-heading"
              className="mt-2 text-2xl font-bold text-slate-900"
            >
              Monthly Cost Comparison ({workloadRequirements.workloadName})
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Estimated monthly compute &amp; infrastructure costs across 5
              options using {workloadRequirements.peakRps} peak req/s,{" "}
              {workloadRequirements.users.toLocaleString("en-IN")} users,{" "}
              {targetUtilisationPercent}% target utilisation, and{" "}
              {billingHoursPerMonth} hours/month.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm sm:max-w-xs">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
              Lowest Comparable Cost
            </p>
            <p className="mt-1 text-lg font-bold text-emerald-950">
              {cheapestOption.name} — {formatInr(cheapestOption.monthlyTotalInr)}
              /mo
            </p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-800">
              {cheapestOption.note}
            </p>
          </div>
        </div>

        <div
          role="note"
          className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-900"
        >
          Disclaimer: {disclaimers.rateCard}
        </div>
      </div>

      {/* Cost Comparison Bar Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-lg font-bold text-slate-900">
          Monthly Cost Comparison Chart (INR)
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Visual comparison of comparable monthly compute and infrastructure
          estimates.
        </p>

        <div className="mt-5 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={chartData}
              margin={{ top: 12, right: 16, left: 12, bottom: 12 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="name"
                tick={{ fill: "#334155", fontSize: 12 }}
                axisLine={{ stroke: "#cbd5e1" }}
              />
              <YAxis
                tickFormatter={(value) => `₹${Number(value).toLocaleString("en-IN")}`}
                tick={{ fill: "#334155", fontSize: 12 }}
                axisLine={{ stroke: "#cbd5e1" }}
                width={85}
              />
              <Tooltip
                formatter={(value) => [formatInr(value), "Monthly Estimate"]}
                contentStyle={{
                  borderRadius: "12px",
                  borderColor: "#cbd5e1",
                  fontSize: "13px",
                }}
              />
              <Bar dataKey="monthlyTotalInr" radius={[8, 8, 0, 0]}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.id}
                    fill={BAR_COLORS[entry.id] || "#0284c7"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Five Comparison Cards */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {options.map((option) => {
          const isCheapest = option.id === cheapestOption.id;
          return (
            <article
              key={option.id}
              className={`flex flex-col rounded-2xl border bg-white p-5 shadow-xs ${
                isCheapest
                  ? "border-emerald-300 ring-2 ring-emerald-100"
                  : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {option.category}
                  </p>
                  <h3 className="text-lg font-bold text-slate-900">
                    {option.name}
                  </h3>
                </div>
                {isCheapest && (
                  <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Cheapest
                  </span>
                )}
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Monthly Estimated Cost
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatInr(option.monthlyTotalInr)}
                  <span className="text-sm font-normal text-slate-500">
                    {" "}
                    / month
                  </span>
                </p>
              </div>

              <dl className="mt-4 space-y-2 text-xs text-slate-700">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Compute / Infra Cost</dt>
                  <dd className="font-semibold text-slate-900">
                    {formatInr(option.computeCostInr)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Sizing / Instance Count</dt>
                  <dd className="text-right font-semibold text-slate-900">
                    {option.instanceCount !== null
                      ? `${option.instanceCount} × ${option.instanceType}`
                      : option.instanceType}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">
                    Storage ({workloadRequirements.storageGb} GB)
                  </dt>
                  <dd className="text-right font-medium text-amber-700">
                    {NOT_PRICED_STATUS}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">
                    Outbound ({workloadRequirements.outboundDataGb} GB)
                  </dt>
                  <dd className="text-right font-medium text-amber-700">
                    {NOT_PRICED_STATUS}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 rounded-lg bg-slate-50 px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-700">
                {option.formula}
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Pricing Assumptions
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600">
                  {option.assumptions.map((assumption) => (
                    <li key={assumption}>{assumption}</li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </div>

      {/* Cost Breakdown Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-lg font-bold text-slate-900">Cost Breakdown</h3>
        <p className="mt-1 text-sm text-slate-500">
          Side-by-side breakdown of compute, storage, and outbound data transfer
          pricing status.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-3 pr-4">Model</th>
                <th className="py-3 pr-4">Instances / Capacity</th>
                <th className="py-3 pr-4">Compute / Infra</th>
                <th className="py-3 pr-4">
                  Storage ({storageAndTransfer.storageGb} GB)
                </th>
                <th className="py-3 pr-4">
                  Outbound ({storageAndTransfer.outboundDataGb} GB)
                </th>
                <th className="py-3 text-right">Monthly Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {options.map((option) => {
                const isCheapest = option.id === cheapestOption.id;
                return (
                  <tr
                    key={option.id}
                    className={isCheapest ? "bg-emerald-50/50" : ""}
                  >
                    <td className="py-3 pr-4 font-semibold text-slate-900">
                      {option.name}
                      {isCheapest && (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Lowest
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {option.instanceCount !== null
                        ? `${option.instanceCount} × ${option.instanceType}`
                        : option.instanceType}
                    </td>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {formatInr(option.computeCostInr)}
                    </td>
                    <td className="py-3 pr-4 text-xs text-amber-700">
                      {storageAndTransfer.storageStatus}
                    </td>
                    <td className="py-3 pr-4 text-xs text-amber-700">
                      {storageAndTransfer.outboundDataStatus}
                    </td>
                    <td className="py-3 text-right font-bold text-slate-900">
                      {formatInr(option.monthlyTotalInr)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Why Costs Differ & Storage/Transfer Note */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Why Do These Monthly Costs Differ?
          </h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
            {costDriversExplanation.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Storage &amp; Outbound Data Transfer Status
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {storageAndTransfer.note}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="text-xs text-slate-500">Storage Requirement</dt>
              <dd className="mt-1 font-bold text-slate-900">
                {storageAndTransfer.storageGb} GB
              </dd>
              <dd className="mt-1 text-xs font-medium text-amber-700">
                {storageAndTransfer.storageStatus}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="text-xs text-slate-500">Monthly Outbound Data</dt>
              <dd className="mt-1 font-bold text-slate-900">
                {storageAndTransfer.outboundDataGb} GB
              </dd>
              <dd className="mt-1 text-xs font-medium text-amber-700">
                {storageAndTransfer.outboundDataStatus}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
