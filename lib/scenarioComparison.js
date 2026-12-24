/**
 * Scenario Comparison Engine & Validation for CloudWise (Phase 6)
 * ---------------------------------------------------------------
 * Pure, deterministic helpers that validate scenario selections (2 to 4),
 * safely extract normalized comparison rows without crashing on incomplete or
 * malformed stored JSON, and generate tie-aware decision insights.
 */

import { isValidUuid } from "./scenarioValidation.js";

export const MIN_COMPARE_SCENARIOS = 2;
export const MAX_COMPARE_SCENARIOS = 4;

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toFiniteNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

/**
 * Validates an array of selected scenario IDs for comparison.
 * Checks type, UUID validity, duplicates, and 2..4 bounds.
 *
 * @param {string[]} ids
 * @returns {{ valid: boolean, error: string|null, uniqueIds: string[] }}
 */
export function validateComparisonSelection(ids) {
  if (!Array.isArray(ids)) {
    return {
      valid: false,
      error: "Selected scenarios must be provided as a list.",
      uniqueIds: [],
    };
  }

  const seen = new Set();
  const uniqueIds = [];

  for (const rawId of ids) {
    if (!isValidUuid(rawId)) {
      return {
        valid: false,
        error: `Invalid scenario ID detected: "${String(rawId)}".`,
        uniqueIds: [],
      };
    }
    const normalizedId = rawId.trim().toLowerCase();
    if (seen.has(normalizedId)) {
      return {
        valid: false,
        error: "Duplicate scenario selected. Please choose distinct scenarios.",
        uniqueIds: [],
      };
    }
    seen.add(normalizedId);
    uniqueIds.push(rawId.trim());
  }

  if (uniqueIds.length === 0) {
    return {
      valid: false,
      error: "Select at least 2 saved scenarios to compare.",
      uniqueIds,
    };
  }

  if (uniqueIds.length < MIN_COMPARE_SCENARIOS) {
    return {
      valid: false,
      error: `Select at least ${MIN_COMPARE_SCENARIOS} scenarios to compare (currently ${uniqueIds.length} selected).`,
      uniqueIds,
    };
  }

  if (uniqueIds.length > MAX_COMPARE_SCENARIOS) {
    return {
      valid: false,
      error: `You can compare at most ${MAX_COMPARE_SCENARIOS} scenarios at once (received ${uniqueIds.length}).`,
      uniqueIds: uniqueIds.slice(0, MAX_COMPARE_SCENARIOS),
    };
  }

  return { valid: true, error: null, uniqueIds };
}

function extractCostOptionTotal(costData, optionId) {
  if (!isPlainObject(costData) || !Array.isArray(costData.options)) {
    return null;
  }
  const match = costData.options.find(
    (opt) => isPlainObject(opt) && opt.id === optionId
  );
  return match ? toFiniteNumber(match.monthlyTotalInr) : null;
}

/**
 * Safely normalizes a saved scenario record into a predictable comparison model.
 * Never invents missing costs or simulation figures and tolerates incomplete JSON.
 */
export function normalizeScenarioForComparison(raw) {
  if (!isPlainObject(raw)) {
    return null;
  }

  const workload = isPlainObject(raw.workloadData) ? raw.workloadData : {};
  const rec = isPlainObject(raw.recommendationData)
    ? raw.recommendationData
    : {};
  const serviceModel = isPlainObject(rec.serviceModel) ? rec.serviceModel : {};
  const deploymentModel = isPlainObject(rec.deploymentModel)
    ? rec.deploymentModel
    : {};

  const costData = isPlainObject(raw.costData) ? raw.costData : null;
  const onDemandIaasInr = extractCostOptionTotal(costData, "on_demand_iaas");
  const reservedIaasInr = extractCostOptionTotal(costData, "reserved_iaas");
  const paasInr = extractCostOptionTotal(costData, "paas");
  const saasInr = extractCostOptionTotal(costData, "saas");
  const onPremiseInr = extractCostOptionTotal(costData, "on_premise");

  const cheapestObj =
    costData && isPlainObject(costData.cheapestOption)
      ? costData.cheapestOption
      : null;
  const cheapestMonthlyInr = cheapestObj
    ? toFiniteNumber(cheapestObj.monthlyTotalInr)
    : null;
  const cheapestOptionName =
    cheapestObj && typeof cheapestObj.name === "string"
      ? cheapestObj.name
      : null;

  const hasValidCostData =
    Boolean(costData) &&
    [
      onDemandIaasInr,
      reservedIaasInr,
      paasInr,
      saasInr,
      onPremiseInr,
      cheapestMonthlyInr,
    ].some((v) => v !== null);

  // Reserved IaaS savings vs On-Demand IaaS from stored estimates (never invented)
  const reservedVsOnDemandSavingsInr =
    onDemandIaasInr !== null && reservedIaasInr !== null
      ? Number((onDemandIaasInr - reservedIaasInr).toFixed(2))
      : null;

  const elasticity = isPlainObject(raw.elasticityData)
    ? raw.elasticityData
    : null;
  const elSummary =
    elasticity && isPlainObject(elasticity.summary) ? elasticity.summary : null;
  const elPricing =
    elasticity && isPlainObject(elasticity.pricing) ? elasticity.pricing : null;

  const fixedCost = elSummary ? toFiniteNumber(elSummary.fixedCost) : null;
  const autoscalingCost = elSummary
    ? toFiniteNumber(elSummary.autoscalingCost)
    : null;
  const costSaved = elSummary ? toFiniteNumber(elSummary.costSaved) : null;
  const savingsPercentage = elSummary
    ? toFiniteNumber(elSummary.savingsPercentage)
    : null;
  const fixedInstanceHours = elSummary
    ? toFiniteNumber(elSummary.fixedInstanceHours)
    : null;
  const autoscalingInstanceHours = elSummary
    ? toFiniteNumber(elSummary.autoscalingInstanceHours)
    : null;
  const slaBreachHours = elSummary
    ? toFiniteNumber(elSummary.slaBreachHours)
    : null;
  const averageUtilization = elSummary
    ? toFiniteNumber(elSummary.infrastructureUtilizationPercent)
    : null;
  const overProvisioning = elSummary
    ? toFiniteNumber(elSummary.overProvisioningPercentage)
    : null;

  const hasValidElasticityData =
    Boolean(elSummary) &&
    (fixedCost !== null ||
      autoscalingCost !== null ||
      slaBreachHours !== null);

  const serviceReasons = Array.isArray(serviceModel.reasons)
    ? serviceModel.reasons.filter((r) => typeof r === "string")
    : [];
  const deploymentReasons = Array.isArray(deploymentModel.reasons)
    ? deploymentModel.reasons.filter((r) => typeof r === "string")
    : [];

  return {
    id: typeof raw.id === "string" ? raw.id : "",
    scenarioName:
      typeof raw.scenarioName === "string" && raw.scenarioName.trim()
        ? raw.scenarioName.trim()
        : "Untitled Scenario",
    workloadName:
      typeof raw.workloadName === "string" && raw.workloadName.trim()
        ? raw.workloadName.trim()
        : typeof workload.workloadName === "string" && workload.workloadName.trim()
          ? workload.workloadName.trim()
          : "Not available",
    hostingType:
      typeof raw.hostingType === "string" && raw.hostingType.trim()
        ? raw.hostingType.trim()
        : typeof serviceModel.code === "string"
          ? serviceModel.code
          : "Not available",
    deploymentType:
      typeof raw.deploymentType === "string" && raw.deploymentType.trim()
        ? raw.deploymentType.trim()
        : typeof deploymentModel.code === "string"
          ? deploymentModel.code
          : "Not available",
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
    workload: {
      users: toFiniteNumber(workload.users),
      avgRps: toFiniteNumber(workload.avgRps),
      peakRps: toFiniteNumber(workload.peakRps),
      storageGb: toFiniteNumber(workload.storageGb),
      outboundDataGb: toFiniteNumber(workload.outboundDataGb),
      osControlRequired:
        typeof workload.osControlRequired === "boolean"
          ? workload.osControlRequired
          : null,
      dataOnCampus:
        typeof workload.dataOnCampus === "boolean"
          ? workload.dataOnCampus
          : null,
      appType:
        typeof workload.appType === "string" && workload.appType.trim()
          ? workload.appType.trim()
          : null,
    },
    recommendation: {
      serviceModelCode:
        typeof serviceModel.code === "string" ? serviceModel.code : null,
      serviceModelRule:
        typeof serviceModel.matchedRuleId === "string"
          ? serviceModel.matchedRuleId
          : null,
      deploymentModelCode:
        typeof deploymentModel.code === "string" ? deploymentModel.code : null,
      deploymentModelRule:
        typeof deploymentModel.matchedRuleId === "string"
          ? deploymentModel.matchedRuleId
          : null,
      reasons: [...serviceReasons, ...deploymentReasons],
    },
    cost: {
      available: hasValidCostData,
      onDemandIaasInr,
      reservedIaasInr,
      paasInr,
      saasInr,
      onPremiseInr,
      cheapestMonthlyInr,
      cheapestOptionName,
      reservedVsOnDemandSavingsInr,
    },
    elasticity: {
      available: hasValidElasticityData,
      hostingType:
        elPricing && typeof elPricing.hostingType === "string"
          ? elPricing.hostingType
          : null,
      fixedCost,
      autoscalingCost,
      costSaved,
      savingsPercentage,
      fixedInstanceHours,
      autoscalingInstanceHours,
      slaBreachHours,
      averageUtilization,
      overProvisioning,
    },
  };
}

function findExtremum(items, getter, mode = "min") {
  const valid = [];
  for (const item of items) {
    const val = getter(item);
    if (typeof val === "number" && Number.isFinite(val)) {
      valid.push({ item, value: val });
    }
  }
  if (valid.length === 0) return null;

  let targetValue = valid[0].value;
  for (const entry of valid) {
    if (mode === "min" && entry.value < targetValue) {
      targetValue = entry.value;
    } else if (mode === "max" && entry.value > targetValue) {
      targetValue = entry.value;
    }
  }

  const winners = valid
    .filter((entry) => entry.value === targetValue)
    .map((entry) => entry.item);

  return {
    value: targetValue,
    winners,
    isTie: winners.length > 1,
    comparableCount: valid.length,
  };
}

/**
 * Generates dynamic, tie-aware comparison insights from normalized scenarios.
 * Only produces metric insights when at least 2 scenarios have comparable data.
 */
export function buildComparisonInsights(normalizedScenarios) {
  const scenarios = Array.isArray(normalizedScenarios)
    ? normalizedScenarios.filter(Boolean)
    : [];

  if (scenarios.length < MIN_COMPARE_SCENARIOS) {
    return null;
  }

  const costScenarios = scenarios.filter(
    (s) => s.cost.available && s.cost.cheapestMonthlyInr !== null
  );
  const elasticityScenarios = scenarios.filter((s) => s.elasticity.available);

  const lowestCost =
    costScenarios.length >= 2
      ? findExtremum(costScenarios, (s) => s.cost.cheapestMonthlyInr, "min")
      : null;

  const highestCost =
    costScenarios.length >= 2
      ? findExtremum(costScenarios, (s) => s.cost.cheapestMonthlyInr, "max")
      : null;

  const greatestSavings =
    elasticityScenarios.length >= 2
      ? findExtremum(
          elasticityScenarios,
          (s) => s.elasticity.costSaved,
          "max"
        )
      : null;

  const lowestBreaches =
    elasticityScenarios.length >= 2
      ? findExtremum(
          elasticityScenarios,
          (s) => s.elasticity.slaBreachHours,
          "min"
        )
      : null;

  // Architecture differences
  const serviceModels = [
    ...new Set(
      scenarios.map((s) => s.hostingType).filter((v) => v !== "Not available")
    ),
  ];
  const deploymentModels = [
    ...new Set(
      scenarios.map((s) => s.deploymentType).filter((v) => v !== "Not available")
    ),
  ];

  // Workload difference explanations
  const workloadObservations = [];
  const usersList = scenarios
    .map((s) => ({ name: s.scenarioName, val: s.workload.users }))
    .filter((x) => x.val !== null);
  if (usersList.length >= 2) {
    const minU = Math.min(...usersList.map((x) => x.val));
    const maxU = Math.max(...usersList.map((x) => x.val));
    if (minU !== maxU) {
      workloadObservations.push(
        `User count varies from ${minU.toLocaleString("en-IN")} to ${maxU.toLocaleString("en-IN")} users, directly impacting per-seat SaaS cost.`
      );
    }
  }

  const peakList = scenarios
    .map((s) => ({ name: s.scenarioName, val: s.workload.peakRps }))
    .filter((x) => x.val !== null);
  if (peakList.length >= 2) {
    const minP = Math.min(...peakList.map((x) => x.val));
    const maxP = Math.max(...peakList.map((x) => x.val));
    if (minP !== maxP) {
      workloadObservations.push(
        `Peak traffic ranges from ${minP} to ${maxP} req/s, driving differences in required IaaS/PaaS instance counts.`
      );
    }
  }

  const osControls = scenarios
    .map((s) => s.workload.osControlRequired)
    .filter((v) => v !== null);
  if (osControls.includes(true) && osControls.includes(false)) {
    workloadObservations.push(
      "OS-level control differs across scenarios, separating IaaS requirements from PaaS/SaaS options."
    );
  }

  const campusFlags = scenarios
    .map((s) => s.workload.dataOnCampus)
    .filter((v) => v !== null);
  if (campusFlags.includes(true) && campusFlags.includes(false)) {
    workloadObservations.push(
      "On-campus data residency differs across scenarios, explaining Private/Hybrid vs Public Cloud recommendations."
    );
  }

  if (workloadObservations.length === 0) {
    workloadObservations.push(
      "Selected scenarios share similar core workload parameters; review traffic shapes or optional simulation settings for nuances."
    );
  }

  // Cost chart dataset (only for scenarios with cost data)
  const costChartData = costScenarios.map((s) => ({
    id: s.id,
    name: s.scenarioName,
    onDemandIaas: s.cost.onDemandIaasInr ?? 0,
    reservedIaas: s.cost.reservedIaasInr ?? 0,
    paas: s.cost.paasInr ?? 0,
    saas: s.cost.saasInr ?? 0,
    onPremise: s.cost.onPremiseInr ?? 0,
  }));

  return {
    totalSelected: scenarios.length,
    comparableCostCount: costScenarios.length,
    comparableElasticityCount: elasticityScenarios.length,
    hasIncompleteCostData: costScenarios.length < scenarios.length,
    hasIncompleteElasticityData: elasticityScenarios.length < scenarios.length,
    lowestCost,
    highestCost,
    allCostsEqual:
      lowestCost !== null &&
      highestCost !== null &&
      lowestCost.value === highestCost.value,
    greatestSavings,
    lowestBreaches,
    architecture: {
      serviceModels,
      deploymentModels,
      hasServiceDifferences: serviceModels.length > 1,
      hasDeploymentDifferences: deploymentModels.length > 1,
    },
    workloadObservations,
    costChartData,
    disclaimer:
      "Lowest comparable monthly cost does not mean an option is technically best—always weigh OS control, campus data residency, and SLA tolerances.",
  };
}
