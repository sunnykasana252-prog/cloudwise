"use client";

import { useState } from "react";
import Link from "next/link";
import HowWeDecideSection from "@/components/HowWeDecideSection";
import CostComparisonSection from "@/components/CostComparisonSection";
import ElasticitySummarySection from "@/components/ElasticitySummarySection";

function ServiceIcon() {
  return (
    <svg
      className="h-6 w-6 text-sky-600"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"
      />
    </svg>
  );
}

function DeploymentIcon() {
  return (
    <svg
      className="h-6 w-6 text-indigo-600"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z"
      />
    </svg>
  );
}

export default function RecommendationResults({
  result,
  costResult,
  costLoading,
  costError,
  elasticityResult,
  elasticityLoading,
  elasticityError,
  savedScenario,
  saveLoading,
  saveError,
  onCalculateCosts,
  onGenerateElasticitySnapshot,
  onSaveScenario,
  onEditWorkload,
}) {
  const { serviceModel, deploymentModel, workloadSummary, engineType } = result;
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [scenarioName, setScenarioName] = useState(
    `${workloadSummary.workloadName} (${serviceModel.code})`
  );
  const [includeElasticity, setIncludeElasticity] = useState(true);
  const [localNameError, setLocalNameError] = useState(null);

  async function handleSaveSubmit(event) {
    event.preventDefault();
    const trimmed = scenarioName.trim();
    if (!trimmed) {
      setLocalNameError("Please enter a scenario name.");
      return;
    }
    if (trimmed.length < 2 || trimmed.length > 120) {
      setLocalNameError("Scenario name must be between 2 and 120 characters.");
      return;
    }
    setLocalNameError(null);

    const ok = await onSaveScenario(trimmed, { includeElasticity });
    if (ok) {
      setShowSaveForm(false);
    }
  }

  const elasticityHref = `/elasticity?hosting=${encodeURIComponent(
    serviceModel.code === "IaaS" ? "IaaS" : "PaaS"
  )}&avgRps=${encodeURIComponent(
    workloadSummary.avgRps
  )}&peakRps=${encodeURIComponent(
    workloadSummary.peakRps
  )}&name=${encodeURIComponent(workloadSummary.workloadName)}${
    savedScenario?.id
      ? `&scenarioId=${encodeURIComponent(savedScenario.id)}`
      : ""
  }`;

  return (
    <div className="space-y-6">
      {/* Top Result Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              {engineType}
            </span>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              Recommendation for {workloadSummary.workloadName}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Architecture selected from your workload requirements and data
              residency constraints.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onCalculateCosts}
              disabled={costLoading}
              className="inline-flex items-center justify-center rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60"
            >
              {costLoading
                ? "Calculating Costs..."
                : costResult
                  ? "Recalculate Cloud Costs"
                  : "Calculate Cloud Costs"}
            </button>

            <button
              type="button"
              onClick={() => setShowSaveForm((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
            >
              {savedScenario ? "Save Another Copy" : "Save Scenario"}
            </button>

            <Link
              href={elasticityHref}
              className="inline-flex items-center justify-center rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-100"
            >
              Simulate 24h Elasticity
            </Link>

            <button
              type="button"
              onClick={onEditWorkload}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-2xs transition hover:bg-slate-50"
            >
              Edit Workload &amp; Submit Again
            </button>
          </div>
        </div>

        {/* Save Scenario Form */}
        {showSaveForm && (
          <form
            onSubmit={handleSaveSubmit}
            className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="scenarioName"
                  className="block text-xs font-bold uppercase tracking-wide text-slate-700"
                >
                  Scenario Name
                </label>
                <input
                  id="scenarioName"
                  type="text"
                  maxLength={120}
                  value={scenarioName}
                  onChange={(e) => {
                    setScenarioName(e.target.value);
                    setLocalNameError(null);
                  }}
                  placeholder="e.g., Campus Portal Baseline"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={saveLoading || elasticityLoading}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saveLoading ? "Saving..." : "Confirm Save"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSaveForm(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeElasticity}
                  onChange={(e) => setIncludeElasticity(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                />
                <span>
                  Include 24h elasticity simulation snapshot (derived from your
                  avg/peak RPS)
                </span>
              </label>
              <span>
                Cost estimates:{" "}
                <strong>
                  {costResult ? "Included" : "Not calculated yet (optional)"}
                </strong>
              </span>
            </div>

            {(localNameError || saveError) && (
              <p
                role="alert"
                className="mt-2 text-xs font-medium text-rose-700"
              >
                {localNameError || saveError}
              </p>
            )}
          </form>
        )}

        {/* Saved Success Feedback */}
        {savedScenario && (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            <div>
              <span className="font-semibold">
                Saved &ldquo;{savedScenario.scenarioName}&rdquo;
              </span>{" "}
              to Neon PostgreSQL.
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-semibold">
              <Link
                href={`/scenarios/${savedScenario.id}`}
                className="text-emerald-800 underline hover:text-emerald-950"
              >
                View Scenario Details
              </Link>
              <Link
                href="/scenarios"
                className="text-sky-700 underline hover:text-sky-900"
              >
                All Saved Scenarios
              </Link>
            </div>
          </div>
        )}
      </section>

      {costError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {costError}
        </div>
      )}

      {elasticityError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {elasticityError}
        </div>
      )}

      {/* Recommended Service & Deployment Cards */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Service Model Card */}
        <div className="flex flex-col rounded-2xl border border-sky-200 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 ring-1 ring-sky-200">
                <ServiceIcon />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-sky-700">
                  Recommended Service Model
                </p>
                <h3 className="text-2xl font-bold text-slate-900">
                  {serviceModel.code}
                </h3>
                <p className="text-xs text-slate-500">{serviceModel.fullName}</p>
              </div>
            </div>
            <span className="rounded-md bg-sky-50 px-2.5 py-1 font-mono text-xs font-semibold text-sky-800 ring-1 ring-sky-200">
              Rule {serviceModel.matchedRuleId}
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            {serviceModel.summary}
          </p>

          <div className="mt-5">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Why {serviceModel.code} Was Chosen
            </h4>
            <ul className="mt-2 space-y-2 text-sm text-slate-700">
              {serviceModel.reasons.map((reason) => (
                <li
                  key={reason}
                  className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2"
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-600"
                    aria-hidden="true"
                  />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Key Advantages
            </h4>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
              {serviceModel.advantages.map((adv) => (
                <li key={adv}>{adv}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Deployment Model Card */}
        <div className="flex flex-col rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 ring-1 ring-indigo-200">
                <DeploymentIcon />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                  Recommended Deployment Model
                </p>
                <h3 className="text-2xl font-bold text-slate-900">
                  {deploymentModel.code}
                </h3>
                <p className="text-xs text-slate-500">Cloud Topology</p>
              </div>
            </div>
            <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-800 ring-1 ring-indigo-200">
              Rule {deploymentModel.matchedRuleId}
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            {deploymentModel.summary}
          </p>

          <div className="mt-5">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Why {deploymentModel.code} Was Chosen
            </h4>
            <ul className="mt-2 space-y-2 text-sm text-slate-700">
              {deploymentModel.reasons.map((reason) => (
                <li
                  key={reason}
                  className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2"
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600"
                    aria-hidden="true"
                  />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Key Advantages
            </h4>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
              {deploymentModel.advantages.map((adv) => (
                <li key={adv}>{adv}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Workload Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-lg font-bold text-slate-900">Workload Summary</h3>
        <p className="mt-1 text-sm text-slate-500">
          Inputs evaluated for this recommendation.
        </p>

        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">
              Application Type
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadSummary.appType}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">Users</dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadSummary.users.toLocaleString("en-IN")}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">
              Avg / Peak Traffic
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadSummary.avgRps} / {workloadSummary.peakRps} req/s
              {workloadSummary.burstRatio !== null &&
                ` (${workloadSummary.burstRatio}x)`}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">
              Storage &amp; Outbound Data
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadSummary.storageGb} GB / {workloadSummary.outboundDataGb} GB
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">
              OS-Level Control
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadSummary.osControlRequired ? "Yes (Required)" : "No"}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">
              Data Must Stay on Campus
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadSummary.dataOnCampus ? "Yes (On-Campus)" : "No"}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">
              Software Approach
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadSummary.softwareMode === "ready_made"
                ? "Ready-made software"
                : "Custom application code"}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="text-xs font-medium text-slate-500">
              Deployment Context
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {workloadSummary.deploymentContext === "shared_institutions"
                ? "Shared across institutions"
                : workloadSummary.deploymentContext === "hybrid_burst"
                  ? "Private core + public burst"
                  : "Single organization"}
            </dd>
          </div>
        </dl>
      </section>

      {/* Cost Comparison (Phase 3) */}
      {costResult ? (
        <CostComparisonSection costData={costResult} />
      ) : (
        <section className="rounded-2xl border border-dashed border-sky-300 bg-sky-50/50 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Compare Monthly Cloud Costs
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Estimate monthly compute costs across On-Demand IaaS, Reserved
                IaaS, PaaS, SaaS, and On-Premise using your submitted workload.
              </p>
            </div>
            <button
              type="button"
              onClick={onCalculateCosts}
              disabled={costLoading}
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60"
            >
              {costLoading ? "Calculating Costs..." : "Calculate Cloud Costs"}
            </button>
          </div>
        </section>
      )}

      {/* Optional 24h Elasticity Snapshot */}
      {elasticityResult ? (
        <section className="space-y-4 rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                24-Hour Elasticity Snapshot
              </span>
              <h3 className="mt-2 text-xl font-bold text-slate-900">
                Elasticity Simulation ({elasticityResult.pricing.hostingType})
              </h3>
            </div>
            <Link
              href={elasticityHref}
              className="text-xs font-semibold text-indigo-700 underline hover:text-indigo-900"
            >
              Customize hourly curve in Simulator
            </Link>
          </div>
          <ElasticitySummarySection
            simulation={elasticityResult}
            showExplanations={false}
          />
        </section>
      ) : (
        <section className="rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/40 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                24-Hour Elasticity Snapshot
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Generate a 24-hour autoscaling simulation from your avg/peak
                traffic so it can also be saved with this scenario.
              </p>
            </div>
            <button
              type="button"
              onClick={onGenerateElasticitySnapshot}
              disabled={elasticityLoading}
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-indigo-300 bg-white px-5 py-2.5 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-50 disabled:opacity-60"
            >
              {elasticityLoading
                ? "Generating Snapshot..."
                : "Run 24h Elasticity Snapshot"}
            </button>
          </div>
        </section>
      )}

      {/* How We Decide */}
      <HowWeDecideSection
        highlightServiceRuleId={serviceModel.matchedRuleId}
        highlightDeploymentRuleId={deploymentModel.matchedRuleId}
      />
    </div>
  );
}
