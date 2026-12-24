"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  HOUR_LABELS,
  SUPPORTED_HOSTING_TYPES,
  TRAFFIC_PRESETS,
  simulateElasticity,
  validateElasticityInput,
} from "@/lib/elasticitySimulator";
import ElasticitySummarySection from "@/components/ElasticitySummarySection";

export function buildAdvisorCurve(avgRps, peakRps) {
  const weights = [
    0.25, 0.2, 0.2, 0.2, 0.25, 0.35, 0.5, 0.7, 0.85, 0.92, 1.0, 0.95, 0.85,
    0.8, 0.82, 0.88, 0.95, 1.0, 0.9, 0.75, 0.6, 0.45, 0.35, 0.28,
  ];
  const minLoad = Math.max(0, Math.round(avgRps * 0.45));
  return weights.map((w) => {
    const val = minLoad + (peakRps - minLoad) * w;
    return Math.round(val);
  });
}

function getInitialSetup(searchParams) {
  const rawHosting = searchParams.get("hosting");
  const hostingType = rawHosting === "IaaS" ? "IaaS" : "PaaS";

  const rawAvg = Number(searchParams.get("avgRps"));
  const rawPeak = Number(searchParams.get("peakRps"));
  const workloadName = searchParams.get("name");
  const scenarioId = searchParams.get("scenarioId");

  if (
    Number.isFinite(rawAvg) &&
    Number.isFinite(rawPeak) &&
    rawAvg >= 0 &&
    rawPeak >= rawAvg &&
    searchParams.has("peakRps")
  ) {
    const traffic = buildAdvisorCurve(rawAvg, rawPeak);
    return {
      hostingType,
      presetId: "custom",
      trafficStrings: traffic.map(String),
      importedWorkloadName: workloadName || null,
      scenarioId: scenarioId || null,
    };
  }

  const defaultPreset = TRAFFIC_PRESETS[0];
  return {
    hostingType,
    presetId: defaultPreset.id,
    trafficStrings: defaultPreset.traffic.map(String),
    importedWorkloadName: workloadName || null,
    scenarioId: scenarioId || null,
  };
}

export default function ElasticitySimulator() {
  const searchParams = useSearchParams();
  const initial = getInitialSetup(searchParams);

  const [hostingType, setHostingType] = useState(initial.hostingType);
  const [presetId, setPresetId] = useState(initial.presetId);
  const [trafficStrings, setTrafficStrings] = useState(initial.trafficStrings);
  const [importedName] = useState(initial.importedWorkloadName);
  const [scenarioId] = useState(initial.scenarioId);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [loading, setLoading] = useState(false);

  const [savingToScenario, setSavingToScenario] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(null);

  const [simulation, setSimulation] = useState(() =>
    simulateElasticity({
      hostingType: initial.hostingType,
      traffic: initial.trafficStrings.map(Number),
    })
  );

  useEffect(() => {
    let cancelled = false;
    const numericTraffic = initial.trafficStrings.map(Number);

    fetch("/api/simulate-elasticity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hostingType: initial.hostingType,
        traffic: numericTraffic,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!cancelled && payload?.status === "ok") {
          setSimulation(payload);
        }
      })
      .catch(() => {
        // Keep initial computed simulation on transient error
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handlePresetChange(newPresetId) {
    setPresetId(newPresetId);
    setErrors({});
    setApiError(null);
    const preset = TRAFFIC_PRESETS.find((item) => item.id === newPresetId);
    if (preset) {
      setTrafficStrings(preset.traffic.map(String));
    }
  }

  function handleHourChange(hourIndex, rawValue) {
    const next = [...trafficStrings];
    next[hourIndex] = rawValue;
    setTrafficStrings(next);
    if (presetId !== "custom") {
      setPresetId("custom");
    }
    if (errors.traffic || errors.hourlyTraffic?.[hourIndex]) {
      setErrors((prev) => {
        const nextErrors = { ...prev };
        delete nextErrors.traffic;
        if (nextErrors.hourlyTraffic) {
          const nextHourly = { ...nextErrors.hourlyTraffic };
          delete nextHourly[hourIndex];
          nextErrors.hourlyTraffic = nextHourly;
        }
        return nextErrors;
      });
    }
    if (apiError) setApiError(null);
  }

  function handleRestorePreset() {
    const targetPreset =
      TRAFFIC_PRESETS.find((item) => item.id === presetId) || TRAFFIC_PRESETS[0];
    setPresetId(targetPreset.id);
    setTrafficStrings(targetPreset.traffic.map(String));
    setErrors({});
    setApiError(null);
  }

  async function handleRunSimulation(event) {
    event.preventDefault();
    setApiError(null);
    setSaveFeedback(null);

    const check = validateElasticityInput({
      hostingType,
      traffic: trafficStrings,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const response = await fetch("/api/simulate-elasticity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hostingType: check.data.hostingType,
          traffic: check.data.traffic,
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        if (payload.errors) {
          setErrors(payload.errors);
        }
        setApiError(payload.error || "Simulation failed. Please check inputs.");
        return;
      }

      setSimulation(payload);
    } catch {
      setApiError(
        "Network error while contacting /api/simulate-elasticity. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveToScenario() {
    if (!scenarioId) return;
    setSavingToScenario(true);
    setSaveFeedback(null);

    try {
      const response = await fetch(`/api/scenarios/${scenarioId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elasticityData: simulation }),
      });
      const payload = await response.json();

      if (!response.ok) {
        setSaveFeedback({
          ok: false,
          message:
            payload.error ||
            "Could not save elasticity simulation to scenario.",
        });
        return;
      }

      setSaveFeedback({
        ok: true,
        message: "Elasticity simulation saved to your scenario.",
      });
    } catch {
      setSaveFeedback({
        ok: false,
        message: "Network error while saving elasticity simulation.",
      });
    } finally {
      setSavingToScenario(false);
    }
  }

  const activePreset = TRAFFIC_PRESETS.find((p) => p.id === presetId);
  const { pricing } = simulation;

  return (
    <div className="space-y-6">
      {importedName && (
        <div className="flex flex-col gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Pre-loaded 24-hour curve and hosting model from{" "}
            <span className="font-semibold">{importedName}</span>. Adjust any
            hourly RPS values or presets below and rerun the simulation.
          </p>
          {scenarioId && (
            <button
              type="button"
              onClick={handleSaveToScenario}
              disabled={savingToScenario}
              className="shrink-0 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
            >
              {savingToScenario ? "Saving..." : "Attach Simulation to Scenario"}
            </button>
          )}
        </div>
      )}

      {!importedName && scenarioId && (
        <div className="flex flex-col gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Linked to saved scenario{" "}
            <code className="font-mono text-xs">{scenarioId}</code>.
          </p>
          <button
            type="button"
            onClick={handleSaveToScenario}
            disabled={savingToScenario}
            className="shrink-0 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
          >
            {savingToScenario ? "Saving..." : "Attach Simulation to Scenario"}
          </button>
        </div>
      )}

      {saveFeedback && (
        <div
          role={saveFeedback.ok ? "status" : "alert"}
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            saveFeedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{saveFeedback.message}</span>
          {saveFeedback.ok && scenarioId && (
            <Link
              href={`/scenarios/${scenarioId}`}
              className="text-xs font-semibold underline"
            >
              View Saved Scenario
            </Link>
          )}
        </div>
      )}

      {/* Simulation Controls */}
      <form
        onSubmit={handleRunSimulation}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Simulation Controls
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Choose hosting type and a 24-hour traffic curve (00:00 to 23:00).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRestorePreset}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Restore Preset
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60"
            >
              {loading ? "Simulating..." : "Run Simulation"}
            </button>
          </div>
        </div>

        {/* Hosting Type & Preset Selectors */}
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              1. Hosting Type (Instance-Based)
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              {SUPPORTED_HOSTING_TYPES.map((type) => {
                const selected = hostingType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setHostingType(type);
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.hostingType;
                        return next;
                      });
                    }}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                      selected
                        ? "border-sky-600 bg-sky-600 text-white shadow-2xs"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
            {errors.hostingType && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.hostingType}
              </p>
            )}
            <p className="mt-2 text-xs text-slate-500">
              {pricing.tierSelectionReason}
            </p>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              2. 24-Hour Traffic Pattern Preset
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TRAFFIC_PRESETS.map((preset) => {
                const active = presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetChange(preset.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>
            {activePreset && (
              <p className="mt-2 text-xs text-slate-600">
                {activePreset.description}
              </p>
            )}
          </div>
        </div>

        {/* 24-Hour Editable Traffic Grid */}
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              3. Hourly Traffic Demand (RPS from 00:00 to 23:00)
            </p>
            <span className="text-xs text-slate-500">
              Editing any hour switches to Custom Traffic
            </span>
          </div>

          {(apiError || errors.traffic) && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800"
            >
              {apiError || errors.traffic}
            </div>
          )}

          <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {HOUR_LABELS.map((label, hourIdx) => {
              const hasErr = Boolean(errors.hourlyTraffic?.[hourIdx]);
              return (
                <div key={label} className="rounded-lg bg-slate-50 p-2">
                  <label
                    htmlFor={`hour-rps-${hourIdx}`}
                    className="block font-mono text-[11px] font-semibold text-slate-600"
                  >
                    {label}
                  </label>
                  <input
                    id={`hour-rps-${hourIdx}`}
                    type="number"
                    min="0"
                    step="any"
                    value={trafficStrings[hourIdx]}
                    onChange={(e) => handleHourChange(hourIdx, e.target.value)}
                    className={`mt-1 w-full rounded-md border bg-white px-2 py-1 font-mono text-xs text-slate-900 outline-none focus:ring-2 ${
                      hasErr
                        ? "border-rose-400 focus:ring-rose-200"
                        : "border-slate-300 focus:border-sky-500 focus:ring-sky-200"
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </form>

      <ElasticitySummarySection simulation={simulation} />
    </div>
  );
}
