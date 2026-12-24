/**
 * 24-Hour Elasticity & Autoscaling Simulator for CloudWise (Phase 4)
 * ------------------------------------------------------------------
 * Simulates hourly instance scaling across 24 hours (00:00 to 23:00) using
 * fixed system parameters and the Fictional ABES Cloud rate card from
 * lib/config.js, plus IaaS tier selection from lib/costCalculator.js.
 *
 * Disclaimer:
 * This is a simplified deterministic educational simulation using fictional
 * pricing—not a live cloud-provider autoscaling controller or SLA monitor.
 */

import {
  ABES_RATE_CARD,
  SYSTEM_PARAMETERS,
  calculateInstancesNeeded,
} from "@/lib/config";
import { selectIaasTierForPeakLoad } from "@/lib/costCalculator";

export const SUPPORTED_HOSTING_TYPES = ["IaaS", "PaaS"];

export const HOUR_LABELS = Array.from(
  { length: SYSTEM_PARAMETERS.hoursPerDay },
  (_, hour) => `${String(hour).padStart(2, "0")}:00`
);

export const TRAFFIC_PRESETS = [
  {
    id: "normal_day",
    name: "Normal Day",
    description: "Gentle overnight traffic with moderate daytime and evening load.",
    traffic: [
      20, 15, 15, 15, 18, 25, 40, 65, 85, 95, 105, 110, 100, 95, 90, 95, 105,
      110, 95, 80, 65, 50, 35, 25,
    ],
  },
  {
    id: "morning_peak",
    name: "Morning Peak",
    description: "Sharp morning rush between 08:00 and 11:00 (e.g., classes/logins).",
    traffic: [
      15, 12, 12, 15, 20, 45, 90, 150, 220, 210, 180, 130, 95, 80, 75, 70, 65,
      60, 55, 45, 35, 30, 22, 18,
    ],
  },
  {
    id: "evening_peak",
    name: "Evening Peak",
    description: "Low morning load with heavy evening surge from 18:00 to 22:00.",
    traffic: [
      30, 20, 15, 15, 15, 20, 30, 45, 60, 70, 75, 80, 85, 80, 85, 95, 120,
      165, 220, 260, 240, 190, 120, 55,
    ],
  },
  {
    id: "business_hours",
    name: "Business Hours",
    description: "Quiet off-hours and high steady demand from 09:00 to 18:00.",
    traffic: [
      15, 15, 12, 12, 12, 15, 25, 50, 95, 145, 160, 165, 155, 160, 165, 155,
      140, 120, 70, 40, 30, 25, 20, 15,
    ],
  },
  {
    id: "high_traffic_day",
    name: "High Traffic Day",
    description: "Heavy campaign/exam day peaking above single-instance capacity.",
    traffic: [
      80, 65, 60, 65, 85, 130, 210, 310, 420, 480, 520, 560, 540, 490, 460,
      480, 510, 550, 580, 520, 410, 300, 200, 120,
    ],
  },
  {
    id: "custom",
    name: "Custom Traffic",
    description: "Enter or edit all 24 hourly traffic values (00:00 to 23:00).",
    traffic: [
      30, 25, 20, 20, 25, 40, 60, 90, 120, 140, 150, 145, 130, 125, 130, 140,
      155, 170, 160, 130, 95, 70, 50, 35,
    ],
  },
];

function roundTwo(value) {
  return Number(Number(value).toFixed(2));
}

function normalizeHostingType(raw) {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === "iaas") return "IaaS";
  if (cleaned === "paas") return "PaaS";
  return null;
}

/**
 * Validates hosting type and the 24-hour traffic array.
 *
 * @param {object} input - Request payload { hostingType, traffic }
 * @returns {{ valid: boolean, errors: object, data: object|null }}
 */
export function validateElasticityInput(input) {
  const errors = {};

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      valid: false,
      errors: { _form: "Simulation request must be a valid JSON object." },
      data: null,
    };
  }

  const hostingType = normalizeHostingType(input.hostingType);
  if (!hostingType) {
    errors.hostingType = "Hosting type must be either IaaS or PaaS.";
  }

  if (!Array.isArray(input.traffic)) {
    errors.traffic = "Traffic must be an array of exactly 24 hourly RPS values.";
  } else if (input.traffic.length !== SYSTEM_PARAMETERS.hoursPerDay) {
    errors.traffic = `Traffic must contain exactly ${SYSTEM_PARAMETERS.hoursPerDay} hourly values (received ${input.traffic.length}).`;
  } else {
    const parsedTraffic = [];
    const hourlyErrors = {};

    input.traffic.forEach((rawValue, hourIndex) => {
      if (
        rawValue === undefined ||
        rawValue === null ||
        String(rawValue).trim() === ""
      ) {
        hourlyErrors[hourIndex] = `Hour ${HOUR_LABELS[hourIndex]} is required.`;
        return;
      }

      const num =
        typeof rawValue === "number"
          ? rawValue
          : Number(String(rawValue).trim());

      if (!Number.isFinite(num)) {
        hourlyErrors[hourIndex] =
          `Hour ${HOUR_LABELS[hourIndex]} must be a valid number.`;
        return;
      }

      if (num < 0) {
        hourlyErrors[hourIndex] =
          `Hour ${HOUR_LABELS[hourIndex]} cannot be negative.`;
        return;
      }

      parsedTraffic.push(num);
    });

    if (Object.keys(hourlyErrors).length > 0) {
      errors.hourlyTraffic = hourlyErrors;
      const firstError = Object.values(hourlyErrors)[0];
      errors.traffic = `Invalid hourly traffic value: ${firstError}`;
    } else if (!errors.hostingType) {
      return {
        valid: true,
        errors: {},
        data: {
          hostingType,
          traffic: parsedTraffic,
        },
      };
    }
  }

  return { valid: false, errors, data: null };
}

/**
 * Resolves instance tier, capacity, and hourly rate from lib/config.js
 * and Phase 3 sizing logic without duplicating rates.
 */
function resolveHostingSpec(hostingType, maxTrafficRps) {
  const targetUtil = SYSTEM_PARAMETERS.targetUtilisation;

  if (hostingType === "IaaS") {
    const iaasSelection = selectIaasTierForPeakLoad(maxTrafficRps);
    return {
      hostingType: "IaaS",
      instanceTier: iaasSelection.tier.name,
      capacityRpsPerInstance: iaasSelection.tier.capacityRps,
      effectiveCapacityPerInstance: iaasSelection.effectiveCapacityPerInstance,
      hourlyRateInr: iaasSelection.tier.hourlyRateInr,
      tierSelectionReason: iaasSelection.selectionReason,
    };
  }

  const paasCapacity = ABES_RATE_CARD.paas.capacityRpsPerInstance;
  const paasEffective = Number((paasCapacity * targetUtil).toFixed(6));

  return {
    hostingType: "PaaS",
    instanceTier: ABES_RATE_CARD.paas.name,
    capacityRpsPerInstance: paasCapacity,
    effectiveCapacityPerInstance: paasEffective,
    hourlyRateInr: ABES_RATE_CARD.paas.hourlyRateInr,
    tierSelectionReason: `${ABES_RATE_CARD.paas.name} provides ${paasCapacity} req/s max (${paasEffective} req/s effective at 70% target utilisation) at ₹${ABES_RATE_CARD.paas.hourlyRateInr}/hour.`,
  };
}

/**
 * Runs the 24-hour elasticity and autoscaling simulation.
 *
 * @param {{ hostingType: "IaaS"|"PaaS", traffic: number[] }} validatedInput
 * @returns {object} Hourly simulation data, summary metrics, pricing, and assumptions.
 */
export function simulateElasticity({ hostingType, traffic }) {
  const minInstances = SYSTEM_PARAMETERS.minInstances;
  const delayHours = SYSTEM_PARAMETERS.scaleUpDelayHours;
  const hoursPerDay = SYSTEM_PARAMETERS.hoursPerDay;

  const maxTrafficRps = Math.max(...traffic);
  const spec = resolveHostingSpec(hostingType, maxTrafficRps);

  // Step 1: Required instances for every hour (00:00 to 23:00)
  const requiredByHour = traffic.map((rps) =>
    calculateInstancesNeeded(rps, spec.capacityRpsPerInstance)
  );

  // Step 2: Fixed provisioning uses peak required instances for all 24 hours
  const fixedInstances = Math.max(minInstances, ...requiredByHour);
  const fixedInstanceHours = fixedInstances * hoursPerDay;
  const fixedCost = roundTwo(fixedInstanceHours * spec.hourlyRateInr);

  // Step 3: Autoscaling simulation with 1-hour scale-up/scale-down delay
  const hourlyResults = [];
  let autoscalingInstanceHours = 0;
  let excessInstanceHours = 0;
  let slaBreachHours = 0;
  let totalRequiredInstanceHours = 0;
  let totalDemandRpsHours = 0;
  let totalProvisionedEffectiveCapacity = 0;

  for (let hour = 0; hour < hoursPerDay; hour += 1) {
    const demandRps = traffic[hour];
    const requiredInstances = requiredByHour[hour];

    // Hour 00:00 starts at configured minimum instances; later hours use required[hour - delay]
    const actualInstances =
      hour < delayHours
        ? minInstances
        : Math.max(minInstances, requiredByHour[hour - delayHours]);

    const availableCapacity = roundTwo(
      actualInstances * spec.effectiveCapacityPerInstance
    );
    const slaBreach = availableCapacity < demandRps;
    const excessInstances = Math.max(0, actualInstances - requiredInstances);

    autoscalingInstanceHours += actualInstances;
    excessInstanceHours += excessInstances;
    totalRequiredInstanceHours += requiredInstances;
    totalDemandRpsHours += demandRps;
    totalProvisionedEffectiveCapacity += availableCapacity;
    if (slaBreach) {
      slaBreachHours += 1;
    }

    hourlyResults.push({
      hour,
      hourLabel: HOUR_LABELS[hour],
      trafficRps: demandRps,
      requiredInstances,
      actualInstances,
      fixedInstances,
      availableCapacity,
      slaBreach,
      slaStatus: slaBreach ? "SLA Breach" : "Healthy",
      excessInstances,
    });
  }

  // Step 4: Costs & efficiency metrics
  const autoscalingCost = roundTwo(autoscalingInstanceHours * spec.hourlyRateInr);
  const costSaved = roundTwo(fixedCost - autoscalingCost);
  const savingsPercentage =
    fixedCost > 0 ? roundTwo((costSaved / fixedCost) * 100) : 0;

  const peakRequiredInstances = Math.max(...requiredByHour);
  const averageRequiredInstances = roundTwo(
    totalRequiredInstanceHours / hoursPerDay
  );
  const averageProvisionedInstances = roundTwo(
    autoscalingInstanceHours / hoursPerDay
  );

  const infrastructureUtilizationPercent =
    totalProvisionedEffectiveCapacity > 0
      ? roundTwo((totalDemandRpsHours / totalProvisionedEffectiveCapacity) * 100)
      : 0;

  const overProvisioningPercentage =
    autoscalingInstanceHours > 0
      ? roundTwo((excessInstanceHours / autoscalingInstanceHours) * 100)
      : 0;

  return {
    pricing: {
      currency: ABES_RATE_CARD.currency,
      currencySymbol: ABES_RATE_CARD.currencySymbol,
      hostingType: spec.hostingType,
      instanceTier: spec.instanceTier,
      capacityRpsPerInstance: spec.capacityRpsPerInstance,
      effectiveCapacityPerInstance: spec.effectiveCapacityPerInstance,
      hourlyRateInr: spec.hourlyRateInr,
      tierSelectionReason: spec.tierSelectionReason,
    },
    parameters: {
      targetUtilisationPercent: Math.round(
        SYSTEM_PARAMETERS.targetUtilisation * 100
      ),
      minInstances,
      scaleUpDelayHours: delayHours,
      hoursSimulated: hoursPerDay,
    },
    summary: {
      maxTrafficRps,
      fixedInstances,
      fixedInstanceHours,
      autoscalingInstanceHours,
      fixedCost,
      autoscalingCost,
      costSaved,
      savingsPercentage,
      slaBreachHours,
      slaBreachMinutes: slaBreachHours * 60,
      slaBreachDuration: `${slaBreachHours} ${slaBreachHours === 1 ? "hour" : "hours"} (${slaBreachHours * 60} mins)`,
      peakRequiredInstances,
      averageRequiredInstances,
      averageProvisionedInstances,
      infrastructureUtilizationPercent,
      excessInstanceHours,
      overProvisioningPercentage,
    },
    hourlyResults,
    assumptions: [
      `Simplified deterministic simulation with a fixed ${delayHours}-hour delay for both scale-up and scale-down (not a real cloud-provider autoscaling controller).`,
      `Hour 00:00 always starts at the configured minimum of ${minInstances} instance.`,
      `Capacity checks use effective capacity at ${Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}% target utilisation (${spec.effectiveCapacityPerInstance} req/s per ${spec.instanceTier} instance).`,
      `Both fixed provisioning and autoscaling compare the exact same hosting tier (${spec.instanceTier} at ₹${spec.hourlyRateInr}/hour).`,
      "All costs are simulated estimates from the fictional ABES Cloud rate card and exclude storage and outbound data transfer.",
    ],
  };
}
