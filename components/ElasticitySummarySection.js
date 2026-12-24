"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatInr } from "@/lib/costCalculator";

const EXPLANATIONS = [
  {
    title: "What is Fixed Provisioning?",
    body: "Fixed provisioning keeps enough instances running 24 hours a day to handle your highest peak hour. It avoids scaling delays and SLA breaches, but instances sit idle when traffic drops at night.",
  },
  {
    title: "What is Autoscaling?",
    body: "Autoscaling adjusts the number of running instances over the day as incoming requests rise and fall, while never dropping below the configured minimum of 1 instance.",
  },
  {
    title: "Why Can Scaling Delay Cause SLA Breaches?",
    body: "New instances take time to boot and become ready (simulated as a 1-hour delay here). When traffic spikes suddenly, available capacity lags behind demand for an hour, causing an SLA breach.",
  },
  {
    title: "Why Does Autoscaling Reduce Costs?",
    body: "Instead of paying for peak capacity during quiet overnight or off-peak hours, you only pay for the instance-hours actually provisioned across the 24-hour curve.",
  },
  {
    title: "Why is Autoscaling Not Always Cheaper?",
    body: "If traffic stays flat and high all day—or if hourly rates are compared against discounted Reserved Instances—autoscaling yields little or no savings, and scale-down lag can still leave extra instances running briefly.",
  },
  {
    title: "What is Over-Provisioning?",
    body: "Over-provisioning measures instance-hours where actual running instances exceed what that hour's traffic strictly required—for example, during low traffic at minimum 1 instance or right after a peak while waiting to scale down.",
  },
];

export default function ElasticitySummarySection({
  simulation,
  showExplanations = true,
}) {
  const { summary, pricing, parameters, hourlyResults, assumptions } =
    simulation;
  const savingsPositive = summary.costSaved >= 0;

  return (
    <div className="space-y-6">
      {/* Disclaimer */}
      <div
        role="note"
        className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs font-medium text-amber-900"
      >
        Simulated Estimates: Uses the fictional ABES Cloud rate card (
        {pricing.instanceTier} at ₹{pricing.hourlyRateInr}/hour) and a
        deterministic {parameters.scaleUpDelayHours}-hour scaling delay. Not
        connected to AWS, Azure, Google Cloud, or real SLA monitoring.
      </div>

      {/* Summary Cards */}
      <section aria-label="Simulation Summary Metrics" className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Fixed Provisioning Cost (24h)
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatInr(summary.fixedCost)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {summary.fixedInstances} fixed instance(s) × 24 hrs ={" "}
              {summary.fixedInstanceHours} instance-hours
            </p>
          </div>

          <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wide text-sky-700">
              Autoscaling Cost (24h)
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatInr(summary.autoscalingCost)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {summary.autoscalingInstanceHours} autoscaled instance-hours at ₹
              {pricing.hourlyRateInr}/hr
            </p>
          </div>

          <div
            className={`rounded-2xl border bg-white p-5 shadow-xs ${
              savingsPositive ? "border-emerald-200" : "border-amber-200"
            }`}
          >
            <p
              className={`text-xs font-bold uppercase tracking-wide ${
                savingsPositive ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {savingsPositive ? "Estimated Savings" : "Cost Difference"}
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatInr(summary.costSaved)}{" "}
              <span className="text-base font-semibold text-slate-600">
                ({summary.savingsPercentage}%)
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {savingsPositive
                ? "Saved over fixed peak provisioning in 24 hours"
                : "Autoscaling did not reduce cost vs fixed provisioning"}
            </p>
          </div>

          <div
            className={`rounded-2xl border bg-white p-5 shadow-xs ${
              summary.slaBreachHours > 0
                ? "border-rose-200"
                : "border-emerald-200"
            }`}
          >
            <p
              className={`text-xs font-bold uppercase tracking-wide ${
                summary.slaBreachHours > 0
                  ? "text-rose-700"
                  : "text-emerald-700"
              }`}
            >
              SLA Breach Hours
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {summary.slaBreachHours}{" "}
              <span className="text-base font-normal text-slate-600">
                / 24 hrs
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Duration: {summary.slaBreachDuration}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Peak Required Instances
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {summary.peakRequiredInstances}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Max demand: {summary.maxTrafficRps} req/s ({pricing.instanceTier})
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Autoscaling Instance-Hours
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {summary.autoscalingInstanceHours}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              vs {summary.fixedInstanceHours} fixed instance-hours
            </p>
          </div>
        </div>

        {/* Efficiency & Over-Provisioning Metrics */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700">
            Efficiency &amp; Utilization Metrics
          </h3>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="text-xs text-slate-500">
                Average Required Instances
              </dt>
              <dd className="mt-1 text-lg font-bold text-slate-900">
                {summary.averageRequiredInstances}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="text-xs text-slate-500">
                Average Provisioned Instances
              </dt>
              <dd className="mt-1 text-lg font-bold text-slate-900">
                {summary.averageProvisionedInstances}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="text-xs text-slate-500">
                Infrastructure Utilization
              </dt>
              <dd className="mt-1 text-lg font-bold text-slate-900">
                {summary.infrastructureUtilizationPercent}%
              </dd>
              <dd className="text-[11px] text-slate-500">
                Demand / total provisioned effective capacity
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="text-xs text-slate-500">Over-Provisioning</dt>
              <dd className="mt-1 text-lg font-bold text-slate-900">
                {summary.overProvisioningPercentage}%{" "}
                <span className="text-xs font-normal text-slate-500">
                  ({summary.excessInstanceHours} excess hrs)
                </span>
              </dd>
              <dd className="text-[11px] text-slate-500">
                Excess instance-hours / autoscaled instance-hours
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 24-Hour Traffic & Scaling Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-lg font-bold text-slate-900">
          24-Hour Traffic &amp; Instance Scaling Chart
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Compares hourly traffic (RPS, left axis) against required vs actual
          autoscaled instances (right axis) with a 1-hour scaling delay.
        </p>

        <div className="mt-5 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart
              data={hourlyResults}
              margin={{ top: 10, right: 16, left: 4, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="hourLabel"
                tick={{ fill: "#475569", fontSize: 11 }}
                interval={2}
              />
              <YAxis
                yAxisId="rps"
                tick={{ fill: "#0369a1", fontSize: 11 }}
                label={{
                  value: "Traffic (RPS)",
                  angle: -90,
                  position: "insideLeft",
                  style: { fill: "#0369a1", fontSize: 11 },
                }}
              />
              <YAxis
                yAxisId="instances"
                orientation="right"
                allowDecimals={false}
                tick={{ fill: "#4338ca", fontSize: 11 }}
                label={{
                  value: "Instances",
                  angle: 90,
                  position: "insideRight",
                  style: { fill: "#4338ca", fontSize: 11 },
                }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  borderColor: "#cbd5e1",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Area
                yAxisId="rps"
                type="monotone"
                dataKey="trafficRps"
                name="Traffic Demand (RPS)"
                stroke="#0284c7"
                fill="#bae6fd"
                fillOpacity={0.45}
                strokeWidth={2}
              />
              <Line
                yAxisId="instances"
                type="stepAfter"
                dataKey="requiredInstances"
                name="Required Instances"
                stroke="#059669"
                strokeWidth={2.2}
                dot={{ r: 2.5 }}
              />
              <Line
                yAxisId="instances"
                type="stepAfter"
                dataKey="actualInstances"
                name="Actual Provisioned Instances"
                stroke="#dc2626"
                strokeWidth={2.2}
                strokeDasharray="5 3"
                dot={{ r: 2.5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Hourly Breakdown Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-lg font-bold text-slate-900">
          Hourly Breakdown (00:00 – 23:00)
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Available capacity uses {parameters.targetUtilisationPercent}% target
          utilisation ({pricing.effectiveCapacityPerInstance} req/s per{" "}
          {pricing.instanceTier} instance).
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wide text-slate-500">
                <th className="py-3 pr-4">Hour</th>
                <th className="py-3 pr-4 text-right">Traffic (RPS)</th>
                <th className="py-3 pr-4 text-right">Required Instances</th>
                <th className="py-3 pr-4 text-right">Actual Instances</th>
                <th className="py-3 pr-4 text-right">Available Capacity</th>
                <th className="py-3">SLA Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {hourlyResults.map((row) => (
                <tr
                  key={row.hour}
                  className={row.slaBreach ? "bg-rose-50/70" : ""}
                >
                  <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-slate-800">
                    {row.hourLabel}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono text-xs text-slate-900">
                    {row.trafficRps}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-semibold text-slate-900">
                    {row.requiredInstances}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-semibold text-slate-900">
                    {row.actualInstances}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono text-xs text-slate-700">
                    {row.availableCapacity} req/s
                  </td>
                  <td className="py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        row.slaBreach
                          ? "bg-rose-100 text-rose-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {row.slaStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Explanations & Assumptions */}
      {showExplanations && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-lg font-bold text-slate-900">
            Understanding Elasticity &amp; Autoscaling
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Key concepts demonstrated by this 24-hour simulation.
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {EXPLANATIONS.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <h4 className="text-sm font-bold text-slate-900">
                  {item.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.body}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Simulation Assumptions
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
              {assumptions.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
