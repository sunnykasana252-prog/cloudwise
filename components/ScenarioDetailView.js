"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import CostComparisonSection from "@/components/CostComparisonSection";
import ElasticitySummarySection from "@/components/ElasticitySummarySection";
import HowWeDecideSection from "@/components/HowWeDecideSection";

function formatDateTime(isoString) {
  if (!isoString) return "—";
  try {
    return new Date(isoString).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return String(isoString);
  }
}

export default function ScenarioDetailView({ scenarioId }) {
  const router = useRouter();
  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchDetail() {
      setLoading(true);
      setErrorState(null);
      try {
        const res = await fetch(`/api/scenarios/${scenarioId}`, {
          cache: "no-store",
        });
        const payload = await res.json();

        if (!res.ok) {
          if (!cancelled) {
            setErrorState({
              status: res.status,
              message: payload.error || "Failed to load scenario details.",
            });
          }
          return;
        }

        if (!cancelled) {
          setScenario(payload.scenario);
          setDraftName(payload.scenario.scenarioName);
        }
      } catch {
        if (!cancelled) {
          setErrorState({
            status: 500,
            message: "Network error while loading scenario details.",
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchDetail();
    return () => {
      cancelled = true;
    };
  }, [scenarioId]);

  async function handleRenameSubmit(event) {
    event.preventDefault();
    const trimmed = draftName.trim();
    if (trimmed.length < 2 || trimmed.length > 120) {
      setActionFeedback({
        ok: false,
        message: "Scenario name must be between 2 and 120 characters.",
      });
      return;
    }

    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/scenarios/${scenarioId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioName: trimmed }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setActionFeedback({
          ok: false,
          message:
            payload.errors?.scenarioName ||
            payload.error ||
            "Failed to rename scenario.",
        });
        return;
      }

      setScenario(payload.scenario);
      setDraftName(payload.scenario.scenarioName);
      setEditingName(false);
      setActionFeedback({ ok: true, message: "Scenario name updated." });
    } catch {
      setActionFeedback({
        ok: false,
        message: "Network error while updating scenario name.",
      });
    } finally {
      setActionBusy(false);
    }
  }

  async function handleCalculateAndSaveCosts() {
    if (!scenario) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const costRes = await fetch("/api/calculate-cost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scenario.workloadData),
      });
      const costPayload = await costRes.json();
      if (!costRes.ok) {
        setActionFeedback({
          ok: false,
          message: costPayload.error || "Could not calculate costs.",
        });
        return;
      }

      const patchRes = await fetch(`/api/scenarios/${scenarioId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ costData: costPayload }),
      });
      const patchPayload = await patchRes.json();
      if (!patchRes.ok) {
        setActionFeedback({
          ok: false,
          message: patchPayload.error || "Could not save calculated costs.",
        });
        return;
      }

      setScenario(patchPayload.scenario);
      setActionFeedback({
        ok: true,
        message: "Cost comparison calculated and saved to this scenario.",
      });
    } catch {
      setActionFeedback({
        ok: false,
        message: "Network error while saving cost estimates.",
      });
    } finally {
      setActionBusy(false);
    }
  }

  async function handleDelete() {
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/scenarios/${scenarioId}`, {
        method: "DELETE",
      });
      const payload = await res.json();
      if (!res.ok) {
        setActionFeedback({
          ok: false,
          message: payload.error || "Failed to delete scenario.",
        });
        return;
      }
      router.push("/scenarios");
    } catch {
      setActionFeedback({
        ok: false,
        message: "Network error while deleting scenario.",
      });
    } finally {
      setActionBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 shadow-xs">
        Loading scenario details...
      </div>
    );
  }

  if (errorState) {
    return (
      <div
        role="alert"
        className="space-y-4 rounded-2xl border border-rose-200 bg-white p-6 shadow-xs"
      >
        <span className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
          {errorState.status === 404
            ? "Scenario Not Found (404)"
            : errorState.status === 400
              ? "Invalid Scenario ID (400)"
              : "Database Unavailable"}
        </span>
        <h1 className="text-xl font-bold text-slate-900">
          Unable to open scenario
        </h1>
        <p className="text-sm text-slate-600">{errorState.message}</p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/scenarios"
            className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            Back to Saved Scenarios
          </Link>
          <Link
            href="/advisor"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Open Workload Advisor
          </Link>
        </div>
      </div>
    );
  }

  const {
    workloadData,
    recommendationData,
    costData,
    elasticityData,
    createdAt,
    updatedAt,
  } = scenario;
  const { serviceModel, deploymentModel } = recommendationData;

  const elasticityLink = `/elasticity?hosting=${encodeURIComponent(
    serviceModel.code === "IaaS" ? "IaaS" : "PaaS"
  )}&avgRps=${encodeURIComponent(
    workloadData.avgRps
  )}&peakRps=${encodeURIComponent(
    workloadData.peakRps
  )}&name=${encodeURIComponent(
    workloadData.workloadName
  )}&scenarioId=${encodeURIComponent(scenario.id)}`;

  return (
    <div className="space-y-6">
      {/* 1. Scenario Information Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/scenarios"
                className="text-xs font-semibold text-sky-700 hover:underline"
              >
                &larr; Saved Scenarios
              </Link>
              <span className="text-slate-300">/</span>
              <span className="font-mono text-xs text-slate-500">
                {scenario.id}
              </span>
            </div>

            {editingName ? (
              <form
                onSubmit={handleRenameSubmit}
                className="mt-3 flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  maxLength={120}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-72 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
                />
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  Save Name
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingName(false);
                    setDraftName(scenario.scenarioName);
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {scenario.scenarioName}
                </h1>
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Rename
                </button>
              </div>
            )}

            <p className="mt-1 text-sm text-slate-600">
              Application:{" "}
              <span className="font-semibold text-slate-800">
                {scenario.workloadName}
              </span>{" "}
              • Recommended:{" "}
              <span className="font-semibold text-sky-700">
                {scenario.hostingType}
              </span>{" "}
              on{" "}
              <span className="font-semibold text-indigo-700">
                {scenario.deploymentType}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {confirmDelete ? (
              <>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={actionBusy}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {actionBusy ? "Deleting..." : "Confirm Delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  disabled={actionBusy}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Delete Scenario
              </button>
            )}
          </div>
        </div>

        {/* Timestamps */}
        <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <dt className="text-slate-500">Created At</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">
              {formatDateTime(createdAt)}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <dt className="text-slate-500">Last Updated At</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">
              {formatDateTime(updatedAt)}
            </dd>
          </div>
        </dl>

        {actionFeedback && (
          <div
            role={actionFeedback.ok ? "status" : "alert"}
            className={`mt-4 rounded-xl border px-4 py-2.5 text-xs font-medium ${
              actionFeedback.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {actionFeedback.message}
          </div>
        )}
      </section>

      {/* 2. Original Workload Inputs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">
          Original Workload Inputs
        </h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs text-slate-500">Application Type</dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadData.appType}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs text-slate-500">Number of Users</dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {Number(workloadData.users).toLocaleString("en-IN")}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs text-slate-500">Avg / Peak Traffic</dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadData.avgRps} / {workloadData.peakRps} req/s
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs text-slate-500">Storage / Outbound Data</dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadData.storageGb} GB / {workloadData.outboundDataGb} GB
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs text-slate-500">OS-Level Control</dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadData.osControlRequired ? "Yes" : "No"}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs text-slate-500">Data Must Stay on Campus</dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadData.dataOnCampus ? "Yes" : "No"}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs text-slate-500">Software Approach</dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadData.softwareMode === "ready_made"
                ? "Ready-made software"
                : "Custom application code"}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs text-slate-500">Deployment Context</dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadData.deploymentContext === "shared_institutions"
                ? "Shared across institutions"
                : workloadData.deploymentContext === "hybrid_burst"
                  ? "Private core + public burst"
                  : "Single organization"}
            </dd>
          </div>
        </dl>
      </section>

      {/* 3. Cloud Recommendation & Decision Factors */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-sky-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-sky-700">
                Recommended Service Model
              </p>
              <h2 className="text-2xl font-bold text-slate-900">
                {serviceModel.code}
              </h2>
              <p className="text-xs text-slate-500">{serviceModel.fullName}</p>
            </div>
            <span className="rounded-md bg-sky-50 px-2.5 py-1 font-mono text-xs font-semibold text-sky-800 ring-1 ring-sky-200">
              Rule {serviceModel.matchedRuleId}
            </span>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-slate-700">
            {serviceModel.reasons.map((reason) => (
              <li
                key={reason}
                className="rounded-lg bg-slate-50 px-3 py-2"
              >
                {reason}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                Recommended Deployment Model
              </p>
              <h2 className="text-2xl font-bold text-slate-900">
                {deploymentModel.code}
              </h2>
              <p className="text-xs text-slate-500">Cloud Topology</p>
            </div>
            <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-800 ring-1 ring-indigo-200">
              Rule {deploymentModel.matchedRuleId}
            </span>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-slate-700">
            {deploymentModel.reasons.map((reason) => (
              <li
                key={reason}
                className="rounded-lg bg-slate-50 px-3 py-2"
              >
                {reason}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4. Saved Cost Comparison */}
      {costData ? (
        <CostComparisonSection costData={costData} />
      ) : (
        <section className="rounded-2xl border border-dashed border-sky-300 bg-sky-50/40 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                No Cost Comparison Saved Yet
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Calculate monthly costs for this saved workload and attach the
                results to this scenario.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCalculateAndSaveCosts}
              disabled={actionBusy}
              className="shrink-0 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              {actionBusy ? "Calculating..." : "Calculate & Save Costs"}
            </button>
          </div>
        </section>
      )}

      {/* 5. Saved Elasticity Summary */}
      {elasticityData ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div>
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                Saved Elasticity Simulation
              </span>
              <h2 className="mt-2 text-xl font-bold text-slate-900">
                24-Hour Elasticity Summary ({elasticityData.pricing.hostingType})
              </h2>
            </div>
            <Link
              href={elasticityLink}
              className="rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
            >
              Re-simulate &amp; Update
            </Link>
          </div>
          <ElasticitySummarySection
            simulation={elasticityData}
            showExplanations={false}
          />
        </section>
      ) : (
        <section className="rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/40 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                No Elasticity Simulation Saved Yet
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Open the 24-Hour Elasticity Simulator with this scenario&apos;s
                traffic parameters and attach the simulation results.
              </p>
            </div>
            <Link
              href={elasticityLink}
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Simulate &amp; Attach Elasticity
            </Link>
          </div>
        </section>
      )}

      {/* Rules Reference */}
      <HowWeDecideSection
        highlightServiceRuleId={serviceModel.matchedRuleId}
        highlightDeploymentRuleId={deploymentModel.matchedRuleId}
      />
    </div>
  );
}
