"use client";

import { useState } from "react";
import {
  APP_TYPES,
  DEPLOYMENT_CONTEXTS,
  SOFTWARE_MODES,
  validateWorkloadInput,
} from "@/lib/validation";

export const INITIAL_FORM_VALUES = {
  workloadName: "",
  users: "",
  avgRps: "",
  peakRps: "",
  storageGb: "",
  outboundDataGb: "",
  osControlRequired: "no",
  dataOnCampus: "no",
  appType: "Web application",
  softwareMode: "custom_code",
  deploymentContext: "standard",
};

const SAMPLE_PRESETS = [
  {
    label: "Startup Web App (PaaS + Public)",
    values: {
      workloadName: "FinTrack Startup App",
      users: "1200",
      avgRps: "45",
      peakRps: "140",
      storageGb: "120",
      outboundDataGb: "350",
      osControlRequired: "no",
      dataOnCampus: "no",
      appType: "Web application",
      softwareMode: "custom_code",
      deploymentContext: "standard",
    },
  },
  {
    label: "Custom OS Backend (IaaS + Public)",
    values: {
      workloadName: "ML Inference API",
      users: "800",
      avgRps: "60",
      peakRps: "220",
      storageGb: "500",
      outboundDataGb: "600",
      osControlRequired: "yes",
      dataOnCampus: "no",
      appType: "Web application",
      softwareMode: "custom_code",
      deploymentContext: "standard",
    },
  },
  {
    label: "Campus Exam Portal (Private Cloud)",
    values: {
      workloadName: "University Exam Records",
      users: "4500",
      avgRps: "80",
      peakRps: "320",
      storageGb: "400",
      outboundDataGb: "200",
      osControlRequired: "no",
      dataOnCampus: "yes",
      appType: "Educational platform",
      softwareMode: "custom_code",
      deploymentContext: "standard",
    },
  },
  {
    label: "Shared College Consortium (Community)",
    values: {
      workloadName: "Inter-College Research Hub",
      users: "2500",
      avgRps: "35",
      peakRps: "110",
      storageGb: "750",
      outboundDataGb: "450",
      osControlRequired: "no",
      dataOnCampus: "no",
      appType: "Educational platform",
      softwareMode: "custom_code",
      deploymentContext: "shared_institutions",
    },
  },
];

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
      {message}
    </p>
  );
}

export default function WorkloadForm({
  values,
  onChange,
  onRecommendationSuccess,
}) {
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  function updateField(name, value) {
    onChange({ ...values, [name]: value });
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (apiError) setApiError(null);
  }

  function applyPreset(presetValues) {
    onChange(presetValues);
    setErrors({});
    setApiError(null);
  }

  function handleReset() {
    onChange(INITIAL_FORM_VALUES);
    setErrors({});
    setApiError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setApiError(null);

    const clientCheck = validateWorkloadInput(values);
    if (!clientCheck.valid) {
      setErrors(clientCheck.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = await response.json();

      if (!response.ok) {
        if (payload.errors) {
          setErrors(payload.errors);
        }
        setApiError(
          payload.error || "Could not evaluate workload. Please check inputs."
        );
        return;
      }

      onRecommendationSuccess(payload);
    } catch {
      setApiError(
        "Network error while contacting /api/recommend. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputBaseClass =
    "mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs outline-none transition focus:ring-2";

  function fieldClass(fieldName) {
    return `${inputBaseClass} ${
      errors[fieldName]
        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
        : "border-slate-300 focus:border-sky-500 focus:ring-sky-200"
    }`;
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Workload Assessment Form
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Enter your startup or campus workload details to get a rule-based
            cloud service and deployment recommendation.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="w-fit rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
        >
          Clear Form
        </button>
      </div>

      {/* Quick Presets */}
      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Quick Test Presets
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.values)}
              className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-xs font-medium text-sky-800 transition hover:bg-sky-100"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {apiError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {apiError}
        </div>
      )}

      {/* Core Required Inputs */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-1">
          <label
            htmlFor="workloadName"
            className="block text-sm font-semibold text-slate-800"
          >
            Application / Workload Name <span className="text-rose-600">*</span>
          </label>
          <input
            id="workloadName"
            name="workloadName"
            type="text"
            placeholder="e.g., Campus LMS Portal"
            value={values.workloadName}
            onChange={(e) => updateField("workloadName", e.target.value)}
            className={fieldClass("workloadName")}
          />
          <FieldError message={errors.workloadName} />
        </div>

        <div className="sm:col-span-1">
          <label
            htmlFor="appType"
            className="block text-sm font-semibold text-slate-800"
          >
            Application Type <span className="text-rose-600">*</span>
          </label>
          <select
            id="appType"
            name="appType"
            value={values.appType}
            onChange={(e) => updateField("appType", e.target.value)}
            className={fieldClass("appType")}
          >
            {APP_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <FieldError message={errors.appType} />
        </div>

        <div>
          <label
            htmlFor="users"
            className="block text-sm font-semibold text-slate-800"
          >
            Number of Users <span className="text-rose-600">*</span>
          </label>
          <input
            id="users"
            name="users"
            type="number"
            min="1"
            step="1"
            placeholder="e.g., 500"
            value={values.users}
            onChange={(e) => updateField("users", e.target.value)}
            className={fieldClass("users")}
          />
          <FieldError message={errors.users} />
        </div>

        <div>
          <label
            htmlFor="storageGb"
            className="block text-sm font-semibold text-slate-800"
          >
            Storage Requirement (GB) <span className="text-rose-600">*</span>
          </label>
          <input
            id="storageGb"
            name="storageGb"
            type="number"
            min="0"
            step="any"
            placeholder="e.g., 100"
            value={values.storageGb}
            onChange={(e) => updateField("storageGb", e.target.value)}
            className={fieldClass("storageGb")}
          />
          <FieldError message={errors.storageGb} />
        </div>

        <div>
          <label
            htmlFor="avgRps"
            className="block text-sm font-semibold text-slate-800"
          >
            Expected Average Requests / Second{" "}
            <span className="text-rose-600">*</span>
          </label>
          <input
            id="avgRps"
            name="avgRps"
            type="number"
            min="0"
            step="any"
            placeholder="e.g., 50"
            value={values.avgRps}
            onChange={(e) => updateField("avgRps", e.target.value)}
            className={fieldClass("avgRps")}
          />
          <FieldError message={errors.avgRps} />
        </div>

        <div>
          <label
            htmlFor="peakRps"
            className="block text-sm font-semibold text-slate-800"
          >
            Peak Requests / Second <span className="text-rose-600">*</span>
          </label>
          <input
            id="peakRps"
            name="peakRps"
            type="number"
            min="0"
            step="any"
            placeholder="e.g., 150"
            value={values.peakRps}
            onChange={(e) => updateField("peakRps", e.target.value)}
            className={fieldClass("peakRps")}
          />
          <FieldError message={errors.peakRps} />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="outboundDataGb"
            className="block text-sm font-semibold text-slate-800"
          >
            Monthly Outbound Data Transfer (GB){" "}
            <span className="text-rose-600">*</span>
          </label>
          <input
            id="outboundDataGb"
            name="outboundDataGb"
            type="number"
            min="0"
            step="any"
            placeholder="e.g., 250"
            value={values.outboundDataGb}
            onChange={(e) => updateField("outboundDataGb", e.target.value)}
            className={fieldClass("outboundDataGb")}
          />
          <FieldError message={errors.outboundDataGb} />
        </div>
      </div>

      {/* Yes/No Control & Residency Questions */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <fieldset className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <legend className="px-1 text-sm font-semibold text-slate-800">
            Operating-System-Level Control Required?{" "}
            <span className="text-rose-600">*</span>
          </legend>
          <p className="mt-1 text-xs text-slate-500">
            Select Yes if you need root access, custom OS packages, or kernel
            configuration.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {["yes", "no"].map((option) => {
              const selected = values.osControlRequired === option;
              return (
                <label
                  key={option}
                  className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm font-semibold capitalize transition ${
                    selected
                      ? "border-sky-600 bg-sky-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="osControlRequired"
                    value={option}
                    checked={selected}
                    onChange={(e) =>
                      updateField("osControlRequired", e.target.value)
                    }
                    className="sr-only"
                  />
                  {option}
                </label>
              );
            })}
          </div>
          <FieldError message={errors.osControlRequired} />
        </fieldset>

        <fieldset className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <legend className="px-1 text-sm font-semibold text-slate-800">
            Does Data Need to Remain on Campus?{" "}
            <span className="text-rose-600">*</span>
          </legend>
          <p className="mt-1 text-xs text-slate-500">
            Select Yes if regulations or campus policy restrict data off-site.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {["yes", "no"].map((option) => {
              const selected = values.dataOnCampus === option;
              return (
                <label
                  key={option}
                  className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm font-semibold capitalize transition ${
                    selected
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="dataOnCampus"
                    value={option}
                    checked={selected}
                    onChange={(e) => updateField("dataOnCampus", e.target.value)}
                    className="sr-only"
                  />
                  {option}
                </label>
              );
            })}
          </div>
          <FieldError message={errors.dataOnCampus} />
        </fieldset>
      </div>

      {/* Supporting Context (Optional) */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5">
        <p className="text-sm font-semibold text-slate-900">
          Workload Management &amp; Sharing Context
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          Helps distinguish SaaS vs PaaS and Community / Hybrid Cloud rules.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="softwareMode"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Software Approach
            </label>
            <select
              id="softwareMode"
              name="softwareMode"
              value={values.softwareMode}
              onChange={(e) => updateField("softwareMode", e.target.value)}
              className={fieldClass("softwareMode")}
            >
              {SOFTWARE_MODES.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.label}
                </option>
              ))}
            </select>
            {values.osControlRequired === "yes" && (
              <p className="mt-1.5 text-xs text-amber-700">
                Note: Since OS-level control is Yes, IaaS takes priority.
              </p>
            )}
            <FieldError message={errors.softwareMode} />
          </div>

          <div>
            <label
              htmlFor="deploymentContext"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Deployment Context
            </label>
            <select
              id="deploymentContext"
              name="deploymentContext"
              value={values.deploymentContext}
              onChange={(e) => updateField("deploymentContext", e.target.value)}
              className={fieldClass("deploymentContext")}
            >
              {DEPLOYMENT_CONTEXTS.map((ctx) => (
                <option key={ctx.id} value={ctx.id}>
                  {ctx.label}
                </option>
              ))}
            </select>
            <FieldError message={errors.deploymentContext} />
          </div>
        </div>
      </div>

      {/* Submit */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
        <p className="text-xs text-slate-500">
          Powered by CloudWise&apos;s deterministic rule-based engine.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center rounded-xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-300 disabled:opacity-60"
        >
          {submitting ? "Evaluating Workload..." : "Get Recommendation"}
        </button>
      </div>
    </form>
  );
}
