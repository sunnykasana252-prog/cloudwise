"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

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

export default function ScenariosList() {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  async function fetchScenariosPayload() {
    const response = await fetch("/api/scenarios", { cache: "no-store" });
    const payload = await response.json();
    return { ok: response.ok, payload };
  }

  async function loadScenarios() {
    setLoading(true);
    setDbError(null);
    setDeleteError(null);

    try {
      const { ok, payload } = await fetchScenariosPayload();
      if (!ok) {
        setDbError({
          code: payload.code || "ERROR",
          message:
            payload.error || "Unable to load saved scenarios from the database.",
        });
        setScenarios([]);
        return;
      }

      setScenarios(Array.isArray(payload.scenarios) ? payload.scenarios : []);
    } catch {
      setDbError({
        code: "NETWORK_ERROR",
        message: "Network error while contacting /api/scenarios.",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    fetchScenariosPayload()
      .then(({ ok, payload }) => {
        if (cancelled) return;
        if (!ok) {
          setDbError({
            code: payload.code || "ERROR",
            message:
              payload.error ||
              "Unable to load saved scenarios from the database.",
          });
          setScenarios([]);
        } else {
          setScenarios(
            Array.isArray(payload.scenarios) ? payload.scenarios : []
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDbError({
            code: "NETWORK_ERROR",
            message: "Network error while contacting /api/scenarios.",
          });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDelete(id) {
    setDeletingId(id);
    setDeleteError(null);

    try {
      const response = await fetch(`/api/scenarios/${id}`, {
        method: "DELETE",
      });
      const payload = await response.json();

      if (!response.ok) {
        setDeleteError(payload.error || "Failed to delete scenario.");
        return;
      }

      setScenarios((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
    } catch {
      setDeleteError("Network error while deleting scenario.");
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <p className="text-sm font-medium text-slate-600">
          Loading saved scenarios from Neon PostgreSQL...
        </p>
      </div>
    );
  }

  if (dbError) {
    return (
      <div
        role="alert"
        className="space-y-4 rounded-2xl border border-rose-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
              Database Unavailable
            </span>
            <h2 className="mt-2 text-lg font-bold text-slate-900">
              Could not load saved scenarios
            </h2>
            <p className="mt-1 text-sm text-slate-600">{dbError.message}</p>
          </div>
          <button
            type="button"
            onClick={loadScenarios}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Retry
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
          <p className="font-semibold text-slate-800">
            How to connect Neon PostgreSQL locally:
          </p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4">
            <li>Create a free Neon PostgreSQL project in the Neon console.</li>
            <li>
              Copy your connection string into{" "}
              <code className="font-mono">.env.local</code> as{" "}
              <code className="font-mono">DATABASE_URL=...</code>.
            </li>
            <li>Restart the Next.js server and refresh this page.</li>
          </ol>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Shared Scope Notice */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-900">
        Phase 5 Note: Saved scenarios are stored in Neon PostgreSQL without user
        login/authentication yet, so all scenarios in this workspace are shared.
      </div>

      {deleteError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {deleteError}
        </div>
      )}

      {scenarios.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">
            No saved scenarios yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Evaluate a workload in the Workload Advisor, optionally calculate
            cloud costs or run an elasticity snapshot, and click{" "}
            <strong>Save Scenario</strong> to store it in Neon PostgreSQL.
          </p>
          <Link
            href="/advisor"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700"
          >
            Open Workload Advisor
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {scenarios.map((scenario) => {
            const confirming = confirmDeleteId === scenario.id;
            const deleting = deletingId === scenario.id;

            return (
              <article
                key={scenario.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {scenario.scenarioName}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Workload:{" "}
                        <span className="font-semibold text-slate-700">
                          {scenario.workloadName}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-md bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 ring-1 ring-sky-200">
                        {scenario.hostingType}
                      </span>
                      <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800 ring-1 ring-indigo-200">
                        {scenario.deploymentType}
                      </span>
                    </div>
                  </div>

                  {/* Availability badges */}
                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-medium ${
                        scenario.hasCostData
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {scenario.hasCostData
                        ? "Cost Data Included"
                        : "No Cost Data"}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-medium ${
                        scenario.hasElasticityData
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {scenario.hasElasticityData
                        ? "Elasticity Data Included"
                        : "No Elasticity Data"}
                    </span>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Created</dt>
                      <dd className="mt-0.5 font-medium text-slate-800">
                        {formatDateTime(scenario.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Last Updated</dt>
                      <dd className="mt-0.5 font-medium text-slate-800">
                        {formatDateTime(scenario.updatedAt)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <Link
                    href={`/scenarios/${scenario.id}`}
                    className="inline-flex items-center justify-center rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-700"
                  >
                    View Details
                  </Link>

                  {confirming ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDelete(scenario.id)}
                        disabled={deleting}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        {deleting ? "Deleting..." : "Confirm Delete"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={deleting}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(scenario.id)}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      Delete Scenario
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
