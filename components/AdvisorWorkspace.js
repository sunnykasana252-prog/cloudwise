"use client";

import { useState } from "react";
import WorkloadForm, { INITIAL_FORM_VALUES } from "@/components/WorkloadForm";
import RecommendationResults from "@/components/RecommendationResults";
import { buildAdvisorCurve } from "@/components/ElasticitySimulator";

export default function AdvisorWorkspace() {
  const [formValues, setFormValues] = useState(INITIAL_FORM_VALUES);
  const [recommendation, setRecommendation] = useState(null);
  const [costResult, setCostResult] = useState(null);
  const [costLoading, setCostLoading] = useState(false);
  const [costError, setCostError] = useState(null);

  const [elasticityResult, setElasticityResult] = useState(null);
  const [elasticityLoading, setElasticityLoading] = useState(false);
  const [elasticityError, setElasticityError] = useState(null);

  const [saveLoading, setSaveLoading] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [savedScenario, setSavedScenario] = useState(null);

  async function handleCalculateCosts() {
    setCostError(null);
    setCostLoading(true);
    try {
      const response = await fetch("/api/calculate-cost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formValues),
      });
      const payload = await response.json();

      if (!response.ok) {
        setCostError(
          payload.error || "Could not calculate cloud costs. Please check inputs."
        );
        return;
      }

      setCostResult(payload);

      // If already saved in this session, also sync the newly calculated costs
      if (savedScenario?.id) {
        const patchRes = await fetch(`/api/scenarios/${savedScenario.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ costData: payload }),
        });
        if (patchRes.ok) {
          const patchPayload = await patchRes.json();
          if (patchPayload?.scenario) {
            setSavedScenario(patchPayload.scenario);
          }
        }
      }
    } catch {
      setCostError(
        "Network error while contacting /api/calculate-cost. Please try again."
      );
    } finally {
      setCostLoading(false);
    }
  }

  async function handleGenerateElasticitySnapshot() {
    if (!recommendation) return null;
    setElasticityError(null);
    setElasticityLoading(true);
    try {
      const hostingType =
        recommendation.serviceModel.code === "IaaS" ? "IaaS" : "PaaS";
      const avgRps = Number(recommendation.workloadSummary.avgRps) || 0;
      const peakRps = Number(recommendation.workloadSummary.peakRps) || 0;
      const traffic = buildAdvisorCurve(avgRps, peakRps);

      const response = await fetch("/api/simulate-elasticity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hostingType, traffic }),
      });
      const payload = await response.json();

      if (!response.ok) {
        setElasticityError(
          payload.error || "Could not generate 24h elasticity snapshot."
        );
        return null;
      }

      setElasticityResult(payload);

      if (savedScenario?.id) {
        const patchRes = await fetch(`/api/scenarios/${savedScenario.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ elasticityData: payload }),
        });
        if (patchRes.ok) {
          const patchPayload = await patchRes.json();
          if (patchPayload?.scenario) {
            setSavedScenario(patchPayload.scenario);
          }
        }
      }

      return payload;
    } catch {
      setElasticityError(
        "Network error while contacting /api/simulate-elasticity."
      );
      return null;
    } finally {
      setElasticityLoading(false);
    }
  }

  async function handleSaveScenario(scenarioName, { includeElasticity = false } = {}) {
    if (!recommendation) return false;
    setSaveError(null);
    setSaveLoading(true);

    try {
      let elasticityPayload = elasticityResult;
      if (includeElasticity && !elasticityPayload) {
        elasticityPayload = await handleGenerateElasticitySnapshot();
        if (!elasticityPayload) {
          setSaveLoading(false);
          return false;
        }
      }

      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioName,
          workloadData: recommendation.workloadSummary || formValues,
          recommendationData: recommendation,
          costData: costResult || null,
          elasticityData: elasticityPayload || null,
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        setSaveError(
          payload.errors?.scenarioName ||
            payload.error ||
            "Failed to save scenario."
        );
        return false;
      }

      setSavedScenario(payload.scenario);
      return true;
    } catch {
      setSaveError(
        "Network error while saving scenario. Please check your connection and database status."
      );
      return false;
    } finally {
      setSaveLoading(false);
    }
  }

  function handleRecommendationSuccess(data) {
    setRecommendation(data);
    setCostResult(null);
    setCostError(null);
    setElasticityResult(null);
    setElasticityError(null);
    setSavedScenario(null);
    setSaveError(null);
  }

  function handleEditWorkload() {
    setRecommendation(null);
    setCostResult(null);
    setCostError(null);
    setElasticityResult(null);
    setElasticityError(null);
    setSavedScenario(null);
    setSaveError(null);
  }

  if (recommendation) {
    return (
      <RecommendationResults
        result={recommendation}
        costResult={costResult}
        costLoading={costLoading}
        costError={costError}
        elasticityResult={elasticityResult}
        elasticityLoading={elasticityLoading}
        elasticityError={elasticityError}
        savedScenario={savedScenario}
        saveLoading={saveLoading}
        saveError={saveError}
        onCalculateCosts={handleCalculateCosts}
        onGenerateElasticitySnapshot={handleGenerateElasticitySnapshot}
        onSaveScenario={handleSaveScenario}
        onEditWorkload={handleEditWorkload}
      />
    );
  }

  return (
    <WorkloadForm
      values={formValues}
      onChange={setFormValues}
      onRecommendationSuccess={handleRecommendationSuccess}
    />
  );
}
