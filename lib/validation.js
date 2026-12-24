/**
 * Input Validation for CloudWise Workload Assessment (Phase 2)
 * -----------------------------------------------------------
 * Validates both form submissions in the browser and JSON payloads in /api/recommend.
 * Returns normalized values when valid, or clear field-level error messages when invalid.
 */

export const APP_TYPES = [
  "Web application",
  "Mobile application",
  "E-commerce",
  "Educational platform",
  "Other",
];

export const SOFTWARE_MODES = [
  {
    id: "custom_code",
    label: "Custom application code",
    description: "We write/deploy our own code and want to focus on the app.",
  },
  {
    id: "ready_made",
    label: "Ready-made software",
    description: "We primarily want turnkey software with minimal management.",
  },
];

export const DEPLOYMENT_CONTEXTS = [
  {
    id: "standard",
    label: "Single organization",
    description: "Standard workload for one startup or organization.",
  },
  {
    id: "shared_institutions",
    label: "Shared across institutions",
    description:
      "Infrastructure shared by partner universities, labs, or institutions.",
  },
  {
    id: "hybrid_burst",
    label: "Private core + public burst",
    description:
      "Keep sensitive workloads private while bursting peak traffic to public cloud.",
  },
];

function isMissing(value) {
  return value === undefined || value === null || String(value).trim() === "";
}

function parseNonNegativeNumber(value, fieldLabel) {
  if (isMissing(value)) {
    return { error: `${fieldLabel} is required.` };
  }

  const parsed = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isFinite(parsed)) {
    return { error: `${fieldLabel} must be a valid number.` };
  }

  if (parsed < 0) {
    return { error: `${fieldLabel} cannot be negative.` };
  }

  return { value: parsed };
}

function parseBooleanInput(value, fieldLabel) {
  if (typeof value === "boolean") {
    return { value };
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "yes" || normalized === "true") {
      return { value: true };
    }
    if (normalized === "no" || normalized === "false") {
      return { value: false };
    }
  }

  return { error: `${fieldLabel} must be Yes or No.` };
}

/**
 * Validates and normalizes a workload assessment payload.
 *
 * @param {object} input - Raw form or API request body.
 * @returns {{ valid: boolean, errors: object, data: object|null }}
 */
export function validateWorkloadInput(input) {
  const errors = {};

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      valid: false,
      errors: { _form: "Workload data must be a valid JSON object." },
      data: null,
    };
  }

  // 1. Application / workload name
  const workloadName =
    typeof input.workloadName === "string" ? input.workloadName.trim() : "";
  if (!workloadName) {
    errors.workloadName = "Application / workload name is required.";
  } else if (workloadName.length > 100) {
    errors.workloadName =
      "Application / workload name must be 100 characters or fewer.";
  }

  // 2. Number of users (>= 1 whole number)
  const usersResult = parseNonNegativeNumber(input.users, "Number of users");
  let users = null;
  if (usersResult.error) {
    errors.users = usersResult.error;
  } else if (usersResult.value < 1) {
    errors.users = "Number of users must be at least 1.";
  } else if (!Number.isInteger(usersResult.value)) {
    errors.users = "Number of users must be a whole number.";
  } else {
    users = usersResult.value;
  }

  // 3. Average requests per second (>= 0)
  const avgRpsResult = parseNonNegativeNumber(
    input.avgRps,
    "Expected average requests per second"
  );
  const avgRps = avgRpsResult.error ? null : avgRpsResult.value;
  if (avgRpsResult.error) {
    errors.avgRps = avgRpsResult.error;
  }

  // 4. Peak requests per second (>= 0 and >= avgRps)
  const peakRpsResult = parseNonNegativeNumber(
    input.peakRps,
    "Peak requests per second"
  );
  const peakRps = peakRpsResult.error ? null : peakRpsResult.value;
  if (peakRpsResult.error) {
    errors.peakRps = peakRpsResult.error;
  } else if (avgRps !== null && peakRps < avgRps) {
    errors.peakRps =
      "Peak requests per second cannot be lower than average requests per second.";
  }

  // 5. Storage requirement in GB (>= 0)
  const storageResult = parseNonNegativeNumber(
    input.storageGb,
    "Storage requirement (GB)"
  );
  const storageGb = storageResult.error ? null : storageResult.value;
  if (storageResult.error) {
    errors.storageGb = storageResult.error;
  }

  // 6. Monthly outbound data transfer in GB (>= 0)
  const outboundResult = parseNonNegativeNumber(
    input.outboundDataGb,
    "Monthly outbound data transfer (GB)"
  );
  const outboundDataGb = outboundResult.error ? null : outboundResult.value;
  if (outboundResult.error) {
    errors.outboundDataGb = outboundResult.error;
  }

  // 7. OS-level control required (Yes / No)
  const osControlResult = parseBooleanInput(
    input.osControlRequired,
    "OS-level control required"
  );
  const osControlRequired = osControlResult.error ? null : osControlResult.value;
  if (osControlResult.error) {
    errors.osControlRequired = osControlResult.error;
  }

  // 8. Data must remain on campus (Yes / No)
  const campusResult = parseBooleanInput(
    input.dataOnCampus,
    "Data must remain on campus"
  );
  const dataOnCampus = campusResult.error ? null : campusResult.value;
  if (campusResult.error) {
    errors.dataOnCampus = campusResult.error;
  }

  // 9. Application type
  const appType = typeof input.appType === "string" ? input.appType.trim() : "";
  if (!appType) {
    errors.appType = "Application type is required.";
  } else if (!APP_TYPES.includes(appType)) {
    errors.appType = `Application type must be one of: ${APP_TYPES.join(", ")}.`;
  }

  // Optional supporting context fields (safe defaults when omitted)
  const allowedSoftwareModes = SOFTWARE_MODES.map((m) => m.id);
  const softwareMode = isMissing(input.softwareMode)
    ? "custom_code"
    : String(input.softwareMode).trim();
  if (!allowedSoftwareModes.includes(softwareMode)) {
    errors.softwareMode = `Software mode must be one of: ${allowedSoftwareModes.join(", ")}.`;
  }

  const allowedContexts = DEPLOYMENT_CONTEXTS.map((c) => c.id);
  const deploymentContext = isMissing(input.deploymentContext)
    ? "standard"
    : String(input.deploymentContext).trim();
  if (!allowedContexts.includes(deploymentContext)) {
    errors.deploymentContext = `Deployment context must be one of: ${allowedContexts.join(", ")}.`;
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, data: null };
  }

  return {
    valid: true,
    errors: {},
    data: {
      workloadName,
      users,
      avgRps,
      peakRps,
      storageGb,
      outboundDataGb,
      osControlRequired,
      dataOnCampus,
      appType,
      softwareMode,
      deploymentContext,
    },
  };
}
