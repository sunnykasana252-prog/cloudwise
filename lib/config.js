/**
 * Central System Configuration for CloudWise
 * ------------------------------------------
 * All fixed simulation parameters and the Fictional ABES Cloud rate card live here.
 * Keeping these values in one file ensures the UI, recommendation engine,
 * cost calculator, and elasticity simulator always stay in sync.
 *
 * Note: All prices are fictional simulations for Cloud Hackathon 2026 (Problem 2).
 */

export const APP_INFO = {
  name: "CloudWise",
  tagline: "Cloud Service-Model & Cost Advisor",
  version: "0.1.0",
  rateCardName: "Fictional ABES Cloud Rate Card",
  disclaimer:
    "All prices and capacities are fictional simulations built for educational and planning comparison. Not connected to any real cloud billing system.",
};

/**
 * Fixed system parameters for capacity planning and elastic scaling.
 */
export const SYSTEM_PARAMETERS = {
  targetUtilisation: 0.7, // 70% target utilisation per instance
  minInstances: 1, // Minimum 1 instance running at every hour
  scaleUpDelayHours: 1, // 1-hour delay before newly requested instances become active
  hoursPerDay: 24,
  hoursPerMonth: 720, // Standard 30-day billing month (30 * 24)
};

/**
 * Fictional ABES Cloud rate card (prices in Indian Rupees - INR).
 */
export const ABES_RATE_CARD = {
  currency: "INR",
  currencySymbol: "₹",
  iaas: {
    small: {
      id: "small",
      name: "IaaS Small",
      hourlyRateInr: 4,
      capacityRps: 100,
    },
    medium: {
      id: "medium",
      name: "IaaS Medium",
      hourlyRateInr: 8,
      capacityRps: 200,
    },
    large: {
      id: "large",
      name: "IaaS Large",
      hourlyRateInr: 16,
      capacityRps: 400,
    },
  },
  reservedIaas: {
    name: "Reserved IaaS",
    discountRate: 0.4, // 40% discount compared to On-Demand IaaS
    billedHoursPerMonth: 720, // Charged for all 720 hours/month
  },
  paas: {
    name: "PaaS",
    hourlyRateInr: 6,
    capacityRpsPerInstance: 150,
  },
  saas: {
    name: "SaaS",
    monthlyRatePerUserInr: 150,
    unlimitedCapacity: true,
  },
  onPremise: {
    name: "On-Premise",
    oneTimeCostInr: 240000, // ₹2,40,000 one-time hardware/setup cost
    amortizationMonths: 36, // Spread over 36 months
    monthlyUpkeepInr: 3000, // ₹3,000/month upkeep and power
  },
};

/**
 * Calculates how many instances are needed for a given traffic load (req/s).
 * Formula: ceiling(requestsPerSecond / (instanceCapacityRps * targetUtilisation)),
 * never below SYSTEM_PARAMETERS.minInstances (1).
 *
 * @param {number} requestsPerSecond - Incoming traffic in requests per second.
 * @param {number} instanceCapacityRps - Maximum req/s capacity of one instance.
 * @returns {number} Required number of instances (at least 1).
 */
export function calculateInstancesNeeded(requestsPerSecond, instanceCapacityRps) {
  if (!Number.isFinite(instanceCapacityRps) || instanceCapacityRps <= 0) {
    throw new Error("Instance capacity must be a positive number.");
  }

  const safeRps = Math.max(0, Number(requestsPerSecond) || 0);
  const effectiveCapacity = Number(
    (instanceCapacityRps * SYSTEM_PARAMETERS.targetUtilisation).toFixed(6)
  );
  const rawInstances = Math.ceil(safeRps / effectiveCapacity);

  return Math.max(SYSTEM_PARAMETERS.minInstances, rawInstances);
}
