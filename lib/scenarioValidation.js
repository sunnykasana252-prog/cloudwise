/**
 * Validation & Normalization for Saved Scenarios (Phase 5)
 * ---------------------------------------------------------
 * Protects all Scenario API routes from malformed JSON, oversized payloads,
 * invalid UUIDs, invalid scenario names, and arbitrary column updates.
 */

import { validateWorkloadInput } from "./validation.js";

export const MAX_SCENARIO_BODY_BYTES = 256 * 1024; // 256 KB
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_SERVICE_MODELS = ["IaaS", "PaaS", "SaaS"];
const ALLOWED_DEPLOYMENT_MODELS = [
  "Public Cloud",
  "Private Cloud",
  "Hybrid Cloud",
  "Community Cloud",
];

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function isValidUuid(id) {
  return typeof id === "string" && UUID_REGEX.test(id.trim());
}

export function validateScenarioName(rawName) {
  if (typeof rawName !== "string") {
    return { error: "Scenario name is required." };
  }

  const trimmed = rawName.trim();
  if (!trimmed) {
    return { error: "Scenario name cannot be empty." };
  }
  if (trimmed.length < 2) {
    return { error: "Scenario name must be at least 2 characters long." };
  }
  if (trimmed.length > 120) {
    return { error: "Scenario name must be 120 characters or fewer." };
  }
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return { error: "Scenario name contains invalid control characters." };
  }

  return { value: trimmed };
}

function validateRecommendationData(rec) {
  if (!isPlainObject(rec)) {
    return { error: "Recommendation data must be a valid object." };
  }

  const hostingType = rec.serviceModel?.code;
  const deploymentType = rec.deploymentModel?.code;

  if (!ALLOWED_SERVICE_MODELS.includes(hostingType)) {
    return {
      error: "Recommendation data is missing a valid service model (IaaS, PaaS, or SaaS).",
    };
  }
  if (!ALLOWED_DEPLOYMENT_MODELS.includes(deploymentType)) {
    return {
      error: "Recommendation data is missing a valid deployment model.",
    };
  }

  return {
    value: {
      engineType: rec.engineType || "Rule-Based Recommendation Engine (Deterministic)",
      serviceModel: rec.serviceModel,
      deploymentModel: rec.deploymentModel,
      workloadSummary: rec.workloadSummary || null,
    },
    hostingType,
    deploymentType,
  };
}

function validateOptionalCostData(costData) {
  if (costData === undefined || costData === null) {
    return { value: null };
  }
  if (
    !isPlainObject(costData) ||
    !Array.isArray(costData.options) ||
    !isPlainObject(costData.cheapestOption)
  ) {
    return { error: "Cost data must be a valid cost comparison result object." };
  }
  return { value: costData };
}

function validateOptionalElasticityData(elasticityData) {
  if (elasticityData === undefined || elasticityData === null) {
    return { value: null };
  }
  if (
    !isPlainObject(elasticityData) ||
    !Array.isArray(elasticityData.hourlyResults) ||
    !isPlainObject(elasticityData.summary)
  ) {
    return {
      error: "Elasticity data must be a valid 24-hour simulation result object.",
    };
  }
  return { value: elasticityData };
}

/**
 * Parses and enforces size limit on incoming JSON requests.
 */
export async function parseBoundedJsonBody(request) {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredSize = Number(contentLengthHeader);
    if (Number.isFinite(declaredSize) && declaredSize > MAX_SCENARIO_BODY_BYTES) {
      return {
        error: "Request payload exceeds the 256 KB size limit.",
        status: 413,
      };
    }
  }

  let rawText;
  try {
    rawText = await request.text();
  } catch {
    return { error: "Unable to read request body.", status: 400 };
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_SCENARIO_BODY_BYTES) {
    return {
      error: "Request payload exceeds the 256 KB size limit.",
      status: 413,
    };
  }

  try {
    const parsed = JSON.parse(rawText);
    return { data: parsed };
  } catch {
    return { error: "Invalid JSON request body.", status: 400 };
  }
}

/**
 * Validates POST /api/scenarios payload.
 */
export function validateCreateScenarioPayload(body) {
  const errors = {};
  if (!isPlainObject(body)) {
    return {
      valid: false,
      errors: { _form: "Scenario payload must be a JSON object." },
      data: null,
    };
  }

  const nameCheck = validateScenarioName(body.scenarioName);
  if (nameCheck.error) {
    errors.scenarioName = nameCheck.error;
  }

  const workloadCheck = validateWorkloadInput(body.workloadData);
  if (!workloadCheck.valid) {
    errors.workloadData = "Valid workload inputs are required.";
    errors.workloadErrors = workloadCheck.errors;
  }

  const recCheck = validateRecommendationData(body.recommendationData);
  if (recCheck.error) {
    errors.recommendationData = recCheck.error;
  }

  const costCheck = validateOptionalCostData(body.costData);
  if (costCheck.error) {
    errors.costData = costCheck.error;
  }

  const elasticityCheck = validateOptionalElasticityData(body.elasticityData);
  if (elasticityCheck.error) {
    errors.elasticityData = elasticityCheck.error;
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, data: null };
  }

  return {
    valid: true,
    errors: {},
    data: {
      scenarioName: nameCheck.value,
      workloadName: workloadCheck.data.workloadName,
      hostingType: recCheck.hostingType,
      deploymentType: recCheck.deploymentType,
      workloadData: workloadCheck.data,
      recommendationData: recCheck.value,
      costData: costCheck.value,
      elasticityData: elasticityCheck.value,
    },
  };
}

const ALLOWED_PATCH_KEYS = new Set([
  "scenarioName",
  "costData",
  "elasticityData",
]);

/**
 * Validates PATCH /api/scenarios/[id] payload.
 * Rejects arbitrary fields so only allowed columns can ever be updated.
 */
export function validatePatchScenarioPayload(body) {
  if (!isPlainObject(body)) {
    return {
      valid: false,
      errors: { _form: "Update payload must be a JSON object." },
      data: null,
    };
  }

  const keys = Object.keys(body);
  const disallowed = keys.filter((key) => !ALLOWED_PATCH_KEYS.has(key));
  if (disallowed.length > 0) {
    return {
      valid: false,
      errors: {
        _form: `Unsupported update field(s): ${disallowed.join(", ")}. Only scenarioName, costData, and elasticityData can be updated.`,
      },
      data: null,
    };
  }

  if (keys.length === 0) {
    return {
      valid: false,
      errors: {
        _form: "Provide at least one field to update (scenarioName, costData, or elasticityData).",
      },
      data: null,
    };
  }

  const errors = {};
  const updates = {};

  if ("scenarioName" in body) {
    const nameCheck = validateScenarioName(body.scenarioName);
    if (nameCheck.error) {
      errors.scenarioName = nameCheck.error;
    } else {
      updates.scenarioName = nameCheck.value;
    }
  }

  if ("costData" in body) {
    const costCheck = validateOptionalCostData(body.costData);
    if (costCheck.error) {
      errors.costData = costCheck.error;
    } else {
      updates.costData = costCheck.value;
    }
  }

  if ("elasticityData" in body) {
    const elasticityCheck = validateOptionalElasticityData(body.elasticityData);
    if (elasticityCheck.error) {
      errors.elasticityData = elasticityCheck.error;
    } else {
      updates.elasticityData = elasticityCheck.value;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, data: null };
  }

  return { valid: true, errors: {}, data: updates };
}
