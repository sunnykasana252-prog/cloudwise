"use client";

import Link from "next/link";
import {
  MAX_COMPARE_SCENARIOS,
  MIN_COMPARE_SCENARIOS,
} from "@/lib/scenarioComparison";

function formatDate(isoString) {
  if (!isoString) return "—";
  try {
    return new Date(isoString).toLocaleDateString("en-IN", {
      dateStyle: "medium",
    });
  } catch {
    return String(isoString);
  }
}

export default function ScenarioSelector({
  availableScenarios,
  selectedIds,
  loadingList,
  listError,
  selectionWarning,
  onToggleScenario,
  onRemoveSelected,
  onClearSelection,
  onRetryList,
}) {
  if (loadingList) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="space-y-3">
          <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
          <div className="grid gap-3 md:grid-cols-2">
            <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Loading saved scenarios from Neon PostgreSQL...
        </p>
      </section>
    );
  }

  if (listError) {
    return (
      <section
        role="alert"
        className="space-y-3 rounded-2xl border border-rose-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
              Unable to Load Scenarios
            </span>
            <h2 className="mt-2 text-lg font-bold text-slate-900">
              Database or API Error
            </h2>
            <p className="mt-1 text-sm text-slate-600">{listError}</p>
          </div>
          <button
            type="button"
            onClick={onRetryList}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Retry Loading
          </button>
        </div>
      </section>
    );
  }

  if (availableScenarios.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">
          No Saved Scenarios Found
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          You need at least {MIN_COMPARE_SCENARIOS} saved scenarios in Neon
          PostgreSQL before you can compare them side by side.
        </p>
        <Link
          href="/advisor"
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700"
        >
          Create Your First Scenario
        </Link>
      </section>
    );
  }

  const selectedLookup = new Map(
    availableScenarios.map((item) => [item.id, item])
  );

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            1. Select Scenarios to Compare
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Choose between {MIN_COMPARE_SCENARIOS} and {MAX_COMPARE_SCENARIOS}{" "}
            saved scenarios ({selectedIds.length} of {MAX_COMPARE_SCENARIOS}{" "}
            selected).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear Selection
            </button>
          )}
          <Link
            href="/advisor"
            className="rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700"
          >
            + Assess New Workload
          </Link>
        </div>
      </div>

      {availableScenarios.length === 1 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Only 1 saved scenario exists right now. Create and save at least one
          more workload scenario in the{" "}
          <Link href="/advisor" className="font-semibold underline">
            Workload Advisor
          </Link>{" "}
          to compare scenarios side by side.
        </div>
      )}

      {selectionWarning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900"
        >
          {selectionWarning}
        </div>
      )}

      {/* Active Selected Pills */}
      {selectedIds.length > 0 && (
        <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5">
          <p className="text-xs font-bold uppercase tracking-wide text-sky-800">
            Selected Scenarios ({selectedIds.length})
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {selectedIds.map((id) => {
              const item = selectedLookup.get(id);
              return (
                <div
                  key={id}
                  className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-xs shadow-2xs"
                >
                  <span className="font-semibold text-slate-900">
                    {item ? item.scenarioName : `Scenario ${id.slice(0, 8)}…`}
                  </span>
                  <Link
                    href={`/scenarios/${id}`}
                    className="text-[11px] font-medium text-sky-700 hover:underline"
                  >
                    Details
                  </Link>
                  <button
                    type="button"
                    onClick={() => onRemoveSelected(id)}
                    aria-label={`Remove ${item ? item.scenarioName : id}`}
                    className="rounded px-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Scenario Cards Grid */}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {availableScenarios.map((scenario) => {
          const isSelected = selectedIds.includes(scenario.id);
          const atLimitAndNotSelected =
            !isSelected && selectedIds.length >= MAX_COMPARE_SCENARIOS;

          return (
            <div
              key={scenario.id}
              className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                isSelected
                  ? "border-sky-500 bg-sky-50/60 ring-1 ring-sky-300"
                  : "border-slate-200 bg-slate-50/50 hover:border-slate-300"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleScenario(scenario.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    <div>
                      <span className="block text-sm font-bold text-slate-900">
                        {scenario.scenarioName}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {scenario.workloadName}
                      </span>
                    </div>
                  </label>
                  {isSelected && (
                    <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                      Selected
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="rounded bg-white px-2 py-0.5 font-semibold text-sky-800 ring-1 ring-sky-200">
                    {scenario.hostingType}
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 font-semibold text-indigo-800 ring-1 ring-indigo-200">
                    {scenario.deploymentType}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-medium ${
                      scenario.hasCostData
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-200/70 text-slate-600"
                    }`}
                  >
                    {scenario.hasCostData ? "Cost ✓" : "No Cost"}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-medium ${
                      scenario.hasElasticityData
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-200/70 text-slate-600"
                    }`}
                  >
                    {scenario.hasElasticityData ? "Elasticity ✓" : "No Elasticity"}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500">
                <span>Updated {formatDate(scenario.updatedAt)}</span>
                <div className="flex items-center gap-3">
                  <Link
                    href={`/scenarios/${scenario.id}`}
                    className="font-semibold text-sky-700 hover:underline"
                  >
                    View Details
                  </Link>
                  <button
                    type="button"
                    onClick={() => onToggleScenario(scenario.id)}
                    className={`font-semibold ${
                      isSelected
                        ? "text-rose-700 hover:underline"
                        : atLimitAndNotSelected
                          ? "text-slate-400"
                          : "text-sky-700 hover:underline"
                    }`}
                  >
                    {isSelected ? "Remove" : "Select"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
