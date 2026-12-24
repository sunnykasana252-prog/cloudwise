"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import ScenarioSelector from "@/components/ScenarioSelector";
import ComparisonInsights from "@/components/ComparisonInsights";
import ComparisonTable from "@/components/ComparisonTable";
import {
  MAX_COMPARE_SCENARIOS,
  MIN_COMPARE_SCENARIOS,
  buildComparisonInsights,
  normalizeScenarioForComparison,
  validateComparisonSelection,
} from "@/lib/scenarioComparison";
import { isValidUuid } from "@/lib/scenarioValidation";

function parseInitialIdsFromSearchParams(searchParams) {
  const raw = searchParams.get("ids");
  if (!raw) return { ids: [], initialWarning: null };

  const parts = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const validUnique = [];
  const seen = new Set();
  const warnings = [];

  for (const part of parts) {
    if (!isValidUuid(part)) {
      warnings.push(`Ignored invalid scenario ID "${part}".`);
      continue;
    }
    const lower = part.toLowerCase();
    if (seen.has(lower)) {
      warnings.push("Removed duplicate scenario ID from comparison link.");
      continue;
    }
    if (validUnique.length >= MAX_COMPARE_SCENARIOS) {
      warnings.push(
        `Limited initial selection to ${MAX_COMPARE_SCENARIOS} scenarios.`
      );
      break;
    }
    seen.add(lower);
    validUnique.push(part);
  }

  return {
    ids: validUnique,
    initialWarning: warnings.length > 0 ? warnings.join(" ") : null,
  };
}

export default function ScenarioComparison() {
  const searchParams = useSearchParams();
  const parsedInit = useMemo(
    () => parseInitialIdsFromSearchParams(searchParams),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [availableScenarios, setAvailableScenarios] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState(null);

  const [selectedIds, setSelectedIds] = useState(parsedInit.ids);
  const [selectionWarning, setSelectionWarning] = useState(
    parsedInit.initialWarning
  );

  const [detailsById, setDetailsById] = useState({});
  const [detailErrors, setDetailErrors] = useState({});
  const [loadingDetails, setLoadingDetails] = useState(false);

  async function fetchScenariosList() {
    const res = await fetch("/api/scenarios?limit=50", { cache: "no-store" });
    const payload = await res.json();
    return { ok: res.ok, payload };
  }

  async function handleRetryList() {
    setLoadingList(true);
    setListError(null);
    try {
      const { ok, payload } = await fetchScenariosList();
      if (!ok) {
        setListError(
          payload.error || "Failed to load saved scenarios from Neon."
        );
        setAvailableScenarios([]);
        return;
      }
      setAvailableScenarios(
        Array.isArray(payload.scenarios) ? payload.scenarios : []
      );
    } catch {
      setListError("Network error while contacting /api/scenarios.");
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    fetchScenariosList()
      .then(({ ok, payload }) => {
        if (cancelled) return;
        if (!ok) {
          setListError(
            payload.error || "Failed to load saved scenarios from Neon."
          );
          setAvailableScenarios([]);
        } else {
          setAvailableScenarios(
            Array.isArray(payload.scenarios) ? payload.scenarios : []
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setListError("Network error while contacting /api/scenarios.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingList(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch full details for selected IDs when 2..4 valid IDs are selected
  useEffect(() => {
    let cancelled = false;

    const validation = validateComparisonSelection(selectedIds);
    if (!validation.valid) {
      return;
    }

    const idsToFetch = validation.uniqueIds.filter((id) => !detailsById[id]);
    if (idsToFetch.length === 0) {
      return;
    }

    Promise.resolve().then(() => {
      if (!cancelled) setLoadingDetails(true);
    });

    Promise.all(
      idsToFetch.map(async (id) => {
        try {
          const res = await fetch(`/api/scenarios/${id}`, {
            cache: "no-store",
          });
          const payload = await res.json();
          if (!res.ok || !payload?.scenario) {
            return {
              id,
              ok: false,
              error:
                res.status === 404
                  ? "This scenario was deleted or no longer exists."
                  : payload?.error || "Failed to load scenario details.",
            };
          }
          const normalized = normalizeScenarioForComparison(payload.scenario);
          if (!normalized) {
            return {
              id,
              ok: false,
              error: "Stored scenario JSON is malformed and cannot be compared.",
            };
          }
          return { id, ok: true, scenario: normalized };
        } catch {
          return {
            id,
            ok: false,
            error: "Network error while loading scenario details.",
          };
        }
      })
    ).then((results) => {
      if (cancelled) return;
      setDetailsById((prev) => {
        const next = { ...prev };
        for (const r of results) {
          if (r.ok) next[r.id] = r.scenario;
        }
        return next;
      });
      setDetailErrors((prev) => {
        const next = { ...prev };
        for (const r of results) {
          if (r.ok) {
            delete next[r.id];
          } else {
            next[r.id] = r.error;
          }
        }
        return next;
      });
      setLoadingDetails(false);
    });

    return () => {
      cancelled = true;
    };
  }, [selectedIds, detailsById]);

  function handleToggleScenario(id) {
    setSelectionWarning(null);
    if (!isValidUuid(id)) {
      setSelectionWarning("Invalid scenario ID selected.");
      return;
    }

    setSelectedIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_COMPARE_SCENARIOS) {
        setSelectionWarning(
          `You can compare at most ${MAX_COMPARE_SCENARIOS} scenarios at once. Remove one before adding another.`
        );
        return prev;
      }
      return [...prev, id];
    });
  }

  function handleRemoveSelected(id) {
    setSelectionWarning(null);
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    setDetailErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function handleClearSelection() {
    setSelectionWarning(null);
    setSelectedIds([]);
    setDetailErrors({});
  }

  const selectionValidation = validateComparisonSelection(selectedIds);
  const loadedScenarios = selectedIds
    .map((id) => detailsById[id])
    .filter(Boolean);
  const failedSelectedEntries = selectedIds
    .filter((id) => detailErrors[id])
    .map((id) => ({ id, error: detailErrors[id] }));

  const insights =
    loadedScenarios.length >= MIN_COMPARE_SCENARIOS
      ? buildComparisonInsights(loadedScenarios)
      : null;

  const lowestCostIds = insights?.lowestCost
    ? insights.lowestCost.winners.map((w) => w.id)
    : [];

  return (
    <div className="space-y-6">
      <ScenarioSelector
        availableScenarios={availableScenarios}
        selectedIds={selectedIds}
        loadingList={loadingList}
        listError={listError}
        selectionWarning={selectionWarning}
        onToggleScenario={handleToggleScenario}
        onRemoveSelected={handleRemoveSelected}
        onClearSelection={handleClearSelection}
        onRetryList={handleRetryList}
      />

      {/* Selection Guidance when fewer than 2 selected */}
      {!loadingList &&
        !listError &&
        availableScenarios.length >= MIN_COMPARE_SCENARIOS &&
        selectedIds.length > 0 &&
        !selectionValidation.valid && (
          <div
            role="status"
            className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-900"
          >
            {selectionValidation.error}
          </div>
        )}

      {/* Per-scenario load error (e.g. deleted after selection) */}
      {failedSelectedEntries.length > 0 && (
        <div
          role="alert"
          className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <p className="font-bold">
            Some selected scenarios could not be loaded:
          </p>
          <ul className="space-y-1.5 text-xs">
            {failedSelectedEntries.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  <code className="font-mono">{entry.id.slice(0, 8)}…</code>:{" "}
                  {entry.error}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveSelected(entry.id)}
                  className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Remove from Comparison
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Loading state while fetching full details */}
      {loadingDetails && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow-xs">
          Loading full scenario details for comparison...
        </div>
      )}

      {/* Comparison Dashboard */}
      {loadedScenarios.length >= MIN_COMPARE_SCENARIOS && (
        <>
          <ComparisonInsights insights={insights} />
          <ComparisonTable
            scenarios={loadedScenarios}
            lowestCostScenarioIds={lowestCostIds}
          />
        </>
      )}
    </div>
  );
}
