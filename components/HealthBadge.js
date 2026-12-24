"use client";

import { useEffect, useState } from "react";

export default function HealthBadge() {
  const [state, setState] = useState({
    loading: true,
    ok: false,
    data: null,
    error: null,
  });

  async function fetchHealth() {
    const res = await fetch("/api/health", { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return res.json();
  }

  async function handleRecheck() {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await fetchHealth();
      setState({ loading: false, ok: data.status === "ok", data, error: null });
    } catch (err) {
      setState({
        loading: false,
        ok: false,
        data: null,
        error: err instanceof Error ? err.message : "Request failed",
      });
    }
  }

  useEffect(() => {
    let cancelled = false;

    fetchHealth()
      .then((data) => {
        if (!cancelled) {
          setState({
            loading: false,
            ok: data.status === "ok",
            data,
            error: null,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            loading: false,
            ok: false,
            data: null,
            error: err instanceof Error ? err.message : "Request failed",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
      <div className="flex items-center gap-3">
        <span
          className={`inline-flex h-2.5 w-2.5 rounded-full ${
            state.loading
              ? "animate-pulse bg-amber-400"
              : state.ok
                ? "bg-emerald-500"
                : "bg-rose-500"
          }`}
          aria-hidden="true"
        />
        <div className="text-sm">
          <span className="font-semibold text-slate-900">API Health: </span>
          {state.loading ? (
            <span className="text-slate-500">Checking /api/health...</span>
          ) : state.ok ? (
            <span className="font-medium text-emerald-700">
              Healthy (200 OK)
            </span>
          ) : (
            <span className="font-medium text-rose-700">
              Unavailable ({state.error})
            </span>
          )}
          {state.data?.timestamp && (
            <span className="ml-2 hidden text-xs text-slate-500 sm:inline">
              • Checked at {new Date(state.data.timestamp).toLocaleTimeString()}
            </span>
          )}
          {state.data?.database && (
            <span
              className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                state.data.database.connected
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : state.data.database.configured
                    ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                    : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
              }`}
            >
              DB:{" "}
              {state.data.database.connected
                ? "Connected"
                : state.data.database.configured
                  ? "Unavailable"
                  : "Not configured"}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <a
          href="/api/health"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-sky-700 hover:text-sky-900 hover:underline"
        >
          View JSON
        </a>
        <button
          type="button"
          onClick={handleRecheck}
          disabled={state.loading}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
        >
          {state.loading ? "Checking..." : "Re-check"}
        </button>
      </div>
    </div>
  );
}
