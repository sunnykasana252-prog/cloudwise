"use client";

import Link from "next/link";
import { formatInr } from "@/lib/costCalculator";

function formatDateTime(isoString) {
  if (!isoString) return "Not available";
  try {
    return new Date(isoString).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return "Not available";
  }
}

function formatBool(val) {
  if (val === true) return "Yes";
  if (val === false) return "No";
  return "Not available";
}

function formatNum(val, suffix = "") {
  if (typeof val !== "number" || !Number.isFinite(val)) return "Not available";
  return `${val.toLocaleString("en-IN")}${suffix}`;
}

function formatMoney(val) {
  if (typeof val !== "number" || !Number.isFinite(val)) return "Not available";
  return `${formatInr(val)} / mo`;
}

function formatMoney24h(val) {
  if (typeof val !== "number" || !Number.isFinite(val)) return "Not available";
  return formatInr(val);
}

function rowHasDifference(values) {
  const present = values.filter((v) => v !== "Not available");
  if (present.length <= 1) return false;
  return new Set(present).size > 1;
}

export default function ComparisonTable({ scenarios, lowestCostScenarioIds = [] }) {
  const lowestSet = new Set(lowestCostScenarioIds);

  const sections = [
    {
      title: "1. Basic Information",
      rows: [
        {
          label: "Scenario Name",
          values: scenarios.map((s) => s.scenarioName),
        },
        {
          label: "Workload Name",
          values: scenarios.map((s) => s.workloadName),
        },
        {
          label: "Hosting Model",
          values: scenarios.map((s) => s.hostingType),
        },
        {
          label: "Deployment Model",
          values: scenarios.map((s) => s.deploymentType),
        },
        {
          label: "Created Date",
          values: scenarios.map((s) => formatDateTime(s.createdAt)),
        },
        {
          label: "Last Updated Date",
          values: scenarios.map((s) => formatDateTime(s.updatedAt)),
        },
      ],
    },
    {
      title: "2. Workload Configuration",
      rows: [
        {
          label: "Number of Users",
          values: scenarios.map((s) => formatNum(s.workload.users)),
        },
        {
          label: "Average Requests / Second",
          values: scenarios.map((s) => formatNum(s.workload.avgRps, " req/s")),
        },
        {
          label: "Peak Requests / Second",
          values: scenarios.map((s) => formatNum(s.workload.peakRps, " req/s")),
        },
        {
          label: "Storage Requirement",
          values: scenarios.map((s) => formatNum(s.workload.storageGb, " GB")),
        },
        {
          label: "Outbound Data Transfer",
          values: scenarios.map((s) =>
            formatNum(s.workload.outboundDataGb, " GB/mo")
          ),
        },
        {
          label: "OS-Level Control Required",
          values: scenarios.map((s) =>
            formatBool(s.workload.osControlRequired)
          ),
        },
        {
          label: "Data Must Remain on Campus",
          values: scenarios.map((s) => formatBool(s.workload.dataOnCampus)),
        },
        {
          label: "Application Type",
          values: scenarios.map((s) => s.workload.appType || "Not available"),
        },
      ],
    },
    {
      title: "3. Cloud Architecture Recommendation",
      rows: [
        {
          label: "Recommended Service Model",
          values: scenarios.map(
            (s) => s.recommendation.serviceModelCode || "Not available"
          ),
        },
        {
          label: "Recommended Deployment Model",
          values: scenarios.map(
            (s) => s.recommendation.deploymentModelCode || "Not available"
          ),
        },
        {
          label: "Matched Decision Rules",
          values: scenarios.map((s) => {
            const sr = s.recommendation.serviceModelRule;
            const dr = s.recommendation.deploymentModelRule;
            if (!sr && !dr) return "Not available";
            return [sr ? `Service ${sr}` : null, dr ? `Deployment ${dr}` : null]
              .filter(Boolean)
              .join(" • ");
          }),
        },
        {
          label: "Recommendation Reasons",
          values: scenarios.map((s) =>
            s.recommendation.reasons.length > 0
              ? s.recommendation.reasons.join(" | ")
              : "Not available"
          ),
        },
      ],
    },
    {
      title: "4. Cost Comparison (Fictional ABES Cloud Rate Card)",
      rows: [
        {
          label: "IaaS On-Demand Monthly Cost",
          values: scenarios.map((s) => formatMoney(s.cost.onDemandIaasInr)),
        },
        {
          label: "IaaS Reserved Monthly Cost",
          values: scenarios.map((s) => formatMoney(s.cost.reservedIaasInr)),
        },
        {
          label: "PaaS Monthly Cost",
          values: scenarios.map((s) => formatMoney(s.cost.paasInr)),
        },
        {
          label: "SaaS Monthly Cost (Per-User App)",
          values: scenarios.map((s) => formatMoney(s.cost.saasInr)),
        },
        {
          label: "On-Premise Monthly Cost",
          values: scenarios.map((s) => formatMoney(s.cost.onPremiseInr)),
        },
        {
          label: "Cheapest Comparable Option",
          values: scenarios.map((s) =>
            s.cost.cheapestOptionName && s.cost.cheapestMonthlyInr !== null
              ? `${s.cost.cheapestOptionName} (${formatInr(s.cost.cheapestMonthlyInr)}/mo)`
              : "Not available"
          ),
          highlightLowestCost: true,
        },
        {
          label: "Reserved vs On-Demand Savings",
          values: scenarios.map((s) =>
            formatMoney(s.cost.reservedVsOnDemandSavingsInr)
          ),
        },
      ],
    },
    {
      title: "5. Elasticity & Autoscaling Comparison (24h Simulation)",
      rows: [
        {
          label: "Fixed Provisioning Cost (24h)",
          values: scenarios.map((s) => formatMoney24h(s.elasticity.fixedCost)),
        },
        {
          label: "Autoscaling Cost (24h)",
          values: scenarios.map((s) =>
            formatMoney24h(s.elasticity.autoscalingCost)
          ),
        },
        {
          label: "Cost Savings (24h)",
          values: scenarios.map((s) => formatMoney24h(s.elasticity.costSaved)),
        },
        {
          label: "Savings Percentage",
          values: scenarios.map((s) =>
            formatNum(s.elasticity.savingsPercentage, "%")
          ),
        },
        {
          label: "Fixed Instance-Hours",
          values: scenarios.map((s) =>
            formatNum(s.elasticity.fixedInstanceHours, " hrs")
          ),
        },
        {
          label: "Autoscaling Instance-Hours",
          values: scenarios.map((s) =>
            formatNum(s.elasticity.autoscalingInstanceHours, " hrs")
          ),
        },
        {
          label: "SLA Breach Hours",
          values: scenarios.map((s) =>
            formatNum(s.elasticity.slaBreachHours, " hrs")
          ),
        },
        {
          label: "Average Utilization",
          values: scenarios.map((s) =>
            formatNum(s.elasticity.averageUtilization, "%")
          ),
        },
        {
          label: "Over-Provisioning",
          values: scenarios.map((s) =>
            formatNum(s.elasticity.overProvisioning, "%")
          ),
        },
      ],
    },
  ];

  return (
    <section
      aria-labelledby="comparison-table-heading"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="comparison-table-heading"
            className="text-xl font-bold text-slate-900"
          >
            Side-by-Side Comparison Matrix
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Rows marked with a badge indicate meaningful differences between
            the selected scenarios.
          </p>
        </div>
      </div>

      {/* Disclaimers */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
          <strong>Rate-Card Disclaimer:</strong> All ABES Cloud prices are
          fictional educational estimates, not real provider quotations. Storage
          and outbound transfer rates are not priced.
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-2.5 text-xs text-sky-900">
          <strong>SaaS Note:</strong> SaaS is billed per user for turnkey
          application software and is not directly equivalent to raw IaaS/PaaS
          infrastructure hosting.
        </div>
      </div>

      {/* Responsive Table with Horizontal Scroll */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-100/80">
              <th className="w-56 px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                Metric / Attribute
              </th>
              {scenarios.map((scenario) => {
                const isLowest = lowestSet.has(scenario.id);
                return (
                  <th
                    key={scenario.id}
                    className={`px-4 py-3.5 align-top ${
                      isLowest ? "bg-emerald-50/70" : ""
                    }`}
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-slate-900">
                          {scenario.scenarioName}
                        </span>
                        {isLowest && (
                          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Lowest Cost
                          </span>
                        )}
                      </div>
                      <Link
                        href={`/scenarios/${scenario.id}`}
                        className="text-xs font-medium text-sky-700 hover:underline"
                      >
                        Open Details &rarr;
                      </Link>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {sections.map((section) => (
              <FragmentGroup
                key={section.title}
                title={section.title}
                rows={section.rows}
                scenarios={scenarios}
                lowestSet={lowestSet}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FragmentGroup({ title, rows, scenarios, lowestSet }) {
  return (
    <>
      <tr className="bg-slate-50">
        <td
          colSpan={scenarios.length + 1}
          className="px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-slate-700"
        >
          {title}
        </td>
      </tr>
      {rows.map((row) => {
        const differs = rowHasDifference(row.values);
        return (
          <tr
            key={`${title}-${row.label}`}
            className={differs ? "bg-amber-50/20" : "bg-white"}
          >
            <th
              scope="row"
              className="px-4 py-3 align-top text-xs font-semibold text-slate-700"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span>{row.label}</span>
                {differs && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                    Differs
                  </span>
                )}
              </div>
            </th>
            {row.values.map((value, idx) => {
              const scenario = scenarios[idx];
              const isUnavailable = value === "Not available";
              const isLowestCell =
                row.highlightLowestCost && lowestSet.has(scenario.id);

              return (
                <td
                  key={`${scenario.id}-${row.label}`}
                  className={`px-4 py-3 align-top text-xs leading-relaxed ${
                    isLowestCell
                      ? "bg-emerald-50/70 font-bold text-emerald-950"
                      : isUnavailable
                        ? "italic text-slate-400"
                        : "text-slate-800"
                  }`}
                >
                  {value}
                </td>
              );
            })}
          </tr>
        );
      })}
    </>
  );
}
