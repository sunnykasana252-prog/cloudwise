/**
 * Monthly Cloud Cost Calculation Engine for CloudWise (Phase 3)
 * -------------------------------------------------------------
 * Computes estimated monthly compute/infrastructure costs for 5 options
 * using the Fictional ABES Cloud Rate Card in lib/config.js.
 *
 * Important:
 * - Capacity planning always uses peak requests/second (never average RPS)
 *   with 70% target utilisation and a minimum of 1 instance.
 * - Storage and outbound data transfer rates are NOT specified in the
 *   rate card, so they are displayed as workload requirements with status
 *   "Not included – rate not specified".
 */

import {
  ABES_RATE_CARD,
  SYSTEM_PARAMETERS,
  calculateInstancesNeeded,
} from "@/lib/config";

export const NOT_PRICED_STATUS = "Not included – rate not specified";

function roundCurrency(amount) {
  return Number(Number(amount).toFixed(2));
}

export function formatInr(amount) {
  return `${ABES_RATE_CARD.currencySymbol}${Number(amount).toLocaleString(
    "en-IN",
    {
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    }
  )}`;
}

/**
 * Selects the smallest IaaS instance tier able to handle peakRps at 70%
 * utilisation with a single instance. If peakRps exceeds one Large instance
 * (400 * 0.70 = 280 req/s), selects multiple Large instances.
 *
 * @param {number} peakRps
 * @returns {{ tier: object, instances: number, effectiveCapacityPerInstance: number, selectionReason: string }}
 */
export function selectIaasTierForPeakLoad(peakRps) {
  const orderedTiers = [
    ABES_RATE_CARD.iaas.small,
    ABES_RATE_CARD.iaas.medium,
    ABES_RATE_CARD.iaas.large,
  ];

  const targetUtil = SYSTEM_PARAMETERS.targetUtilisation;

  for (const tier of orderedTiers) {
    const effectiveCapacity = Number((tier.capacityRps * targetUtil).toFixed(6));
    if (peakRps <= effectiveCapacity) {
      const instances = calculateInstancesNeeded(peakRps, tier.capacityRps);
      return {
        tier,
        instances,
        effectiveCapacityPerInstance: effectiveCapacity,
        selectionReason:
          peakRps === 0
            ? `${tier.name} selected with minimum ${instances} instance (effective capacity ${effectiveCapacity} req/s at 70% utilisation).`
            : `${tier.name} is the smallest tier whose 70% capacity (${effectiveCapacity} req/s) handles ${peakRps} peak req/s with ${instances} instance.`,
      };
    }
  }

  const largestTier = ABES_RATE_CARD.iaas.large;
  const effectiveCapacity = Number(
    (largestTier.capacityRps * targetUtil).toFixed(6)
  );
  const instances = calculateInstancesNeeded(peakRps, largestTier.capacityRps);

  return {
    tier: largestTier,
    instances,
    effectiveCapacityPerInstance: effectiveCapacity,
    selectionReason: `Peak load (${peakRps} req/s) exceeds one ${largestTier.name} capacity (${effectiveCapacity} req/s at 70%), so ${instances} ${largestTier.name} instances are required.`,
  };
}

function buildStorageAndTransferInfo(workload) {
  return {
    pricingIncluded: false,
    storageGb: workload.storageGb,
    storageStatus: NOT_PRICED_STATUS,
    storageCostInr: null,
    outboundDataGb: workload.outboundDataGb,
    outboundDataStatus: NOT_PRICED_STATUS,
    outboundDataCostInr: null,
    note: "The ABES Cloud rate card does not specify storage or outbound data-transfer unit rates, so those costs are not assumed or invented.",
  };
}

/**
 * Calculates comparable monthly cloud costs across all five models for a
 * validated workload.
 *
 * @param {object} workload - Validated workload from validateWorkloadInput().
 * @returns {object} Full cost breakdown, assumptions, chart data, and cheapest option.
 */
export function calculateMonthlyCosts(workload) {
  const hoursPerMonth = SYSTEM_PARAMETERS.hoursPerMonth;
  const targetUtilPct = Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100);
  const storageAndTransfer = buildStorageAndTransferInfo(workload);

  // 1. On-Demand IaaS
  const iaasSelection = selectIaasTierForPeakLoad(workload.peakRps);
  const iaasHourlyTotal =
    iaasSelection.instances * iaasSelection.tier.hourlyRateInr;
  const onDemandIaasTotal = roundCurrency(iaasHourlyTotal * hoursPerMonth);

  const onDemandIaas = {
    id: "on_demand_iaas",
    name: "On-Demand IaaS",
    category: "IaaS",
    instanceType: iaasSelection.tier.name,
    instanceCount: iaasSelection.instances,
    hourlyRatePerInstanceInr: iaasSelection.tier.hourlyRateInr,
    computeCostInr: onDemandIaasTotal,
    storageCostInr: null,
    outboundDataCostInr: null,
    monthlyTotalInr: onDemandIaasTotal,
    formula: `${iaasSelection.instances} × ₹${iaasSelection.tier.hourlyRateInr}/hr × ${hoursPerMonth} hrs = ${formatInr(onDemandIaasTotal)}`,
    assumptions: [
      iaasSelection.selectionReason,
      `Instances = max(1, ceil(${workload.peakRps} / (${iaasSelection.tier.capacityRps} × 0.70))) = ${iaasSelection.instances}.`,
      `Assumes continuous ${hoursPerMonth}-hour monthly runtime at on-demand hourly rates.`,
    ],
  };

  // 2. Reserved IaaS (40% discount, billed for all 720 hours/month)
  const discountRate = ABES_RATE_CARD.reservedIaas.discountRate;
  const reservedHours = ABES_RATE_CARD.reservedIaas.billedHoursPerMonth;
  const discountedHourlyRate = roundCurrency(
    iaasSelection.tier.hourlyRateInr * (1 - discountRate)
  );
  const reservedIaasTotal = roundCurrency(
    iaasSelection.instances *
      iaasSelection.tier.hourlyRateInr *
      (1 - discountRate) *
      reservedHours
  );

  const reservedIaas = {
    id: "reserved_iaas",
    name: "Reserved IaaS",
    category: "IaaS",
    instanceType: `${iaasSelection.tier.name} (Reserved)`,
    instanceCount: iaasSelection.instances,
    hourlyRatePerInstanceInr: discountedHourlyRate,
    discountPercent: Math.round(discountRate * 100),
    computeCostInr: reservedIaasTotal,
    storageCostInr: null,
    outboundDataCostInr: null,
    monthlyTotalInr: reservedIaasTotal,
    formula: `${iaasSelection.instances} × ₹${iaasSelection.tier.hourlyRateInr}/hr × (1 - 0.40) × ${reservedHours} hrs = ${formatInr(reservedIaasTotal)}`,
    assumptions: [
      "Applies a 40% discount over On-Demand IaaS rates.",
      `Reserved pricing assumes a continuous ${reservedHours}-hour monthly commitment (billed even if traffic drops).`,
      `Sized for peak load (${workload.peakRps} req/s) at ${targetUtilPct}% target utilisation.`,
    ],
  };

  // 3. PaaS (₹6/hr, 150 req/s per instance, 70% utilisation)
  const paasCap = ABES_RATE_CARD.paas.capacityRpsPerInstance;
  const paasRate = ABES_RATE_CARD.paas.hourlyRateInr;
  const paasEffectiveCap = Number(
    (paasCap * SYSTEM_PARAMETERS.targetUtilisation).toFixed(6)
  );
  const paasInstances = calculateInstancesNeeded(workload.peakRps, paasCap);
  const paasTotal = roundCurrency(paasInstances * paasRate * hoursPerMonth);

  const paasOption = {
    id: "paas",
    name: "PaaS",
    category: "PaaS",
    instanceType: "Managed PaaS Instance",
    instanceCount: paasInstances,
    hourlyRatePerInstanceInr: paasRate,
    computeCostInr: paasTotal,
    storageCostInr: null,
    outboundDataCostInr: null,
    monthlyTotalInr: paasTotal,
    formula: `${paasInstances} × ₹${paasRate}/hr × ${hoursPerMonth} hrs = ${formatInr(paasTotal)}`,
    assumptions: [
      `Each PaaS instance supports ${paasCap} req/s max (${paasEffectiveCap} req/s effective at ${targetUtilPct}% utilisation).`,
      `Instances = max(1, ceil(${workload.peakRps} / ${paasEffectiveCap})) = ${paasInstances}.`,
      `Calculated for ${hoursPerMonth} hours/month of managed platform compute.`,
    ],
  };

  // 4. SaaS (₹150/user/month, unlimited capacity)
  const saasRatePerUser = ABES_RATE_CARD.saas.monthlyRatePerUserInr;
  const saasTotal = roundCurrency(workload.users * saasRatePerUser);

  const saasOption = {
    id: "saas",
    name: "SaaS",
    category: "SaaS",
    instanceType: "Per-User Subscription (Unlimited Capacity)",
    instanceCount: null,
    hourlyRatePerInstanceInr: null,
    computeCostInr: saasTotal,
    storageCostInr: null,
    outboundDataCostInr: null,
    monthlyTotalInr: saasTotal,
    formula: `${workload.users} users × ₹${saasRatePerUser}/user/mo = ${formatInr(saasTotal)}`,
    assumptions: [
      "Billed strictly by user count (₹150/user/month) regardless of peak requests per second.",
      "Assumes ready-made SaaS functionality meets the workload's requirements.",
      "Unlimited request capacity is included in the subscription model.",
    ],
  };

  // 5. On-Premise (₹2,40,000 / 36 months + ₹3,000/month upkeep & power)
  const oneTimeCost = ABES_RATE_CARD.onPremise.oneTimeCostInr;
  const amortizationMonths = ABES_RATE_CARD.onPremise.amortizationMonths;
  const monthlyUpkeep = ABES_RATE_CARD.onPremise.monthlyUpkeepInr;
  const amortizedHardwareMonthly = roundCurrency(
    oneTimeCost / amortizationMonths
  );
  const onPremiseTotal = roundCurrency(amortizedHardwareMonthly + monthlyUpkeep);

  const onPremiseOption = {
    id: "on_premise",
    name: "On-Premise",
    category: "On-Premise",
    instanceType: "Dedicated Campus / Local Hardware",
    instanceCount: null,
    hourlyRatePerInstanceInr: null,
    computeCostInr: onPremiseTotal,
    amortizedCapexMonthlyInr: amortizedHardwareMonthly,
    monthlyUpkeepInr: monthlyUpkeep,
    storageCostInr: null,
    outboundDataCostInr: null,
    monthlyTotalInr: onPremiseTotal,
    formula: `(₹2,40,000 / ${amortizationMonths} mo) + ₹3,000/mo = ${formatInr(amortizedHardwareMonthly)} + ${formatInr(monthlyUpkeep)} = ${formatInr(onPremiseTotal)}`,
    assumptions: [
      `One-time ₹2,40,000 hardware investment amortized evenly across ${amortizationMonths} months.`,
      "Adds ₹3,000/month for electricity, cooling, and routine maintenance.",
      "Assumes local hardware capacity is sufficient for peak demand without cloud bursting.",
    ],
  };

  const options = [
    onDemandIaas,
    reservedIaas,
    paasOption,
    saasOption,
    onPremiseOption,
  ];

  // Find cheapest comparable monthly cost
  const cheapest = options.reduce((lowest, current) =>
    current.monthlyTotalInr < lowest.monthlyTotalInr ? current : lowest
  );

  return {
    currency: ABES_RATE_CARD.currency,
    currencySymbol: ABES_RATE_CARD.currencySymbol,
    billingHoursPerMonth: hoursPerMonth,
    targetUtilisationPercent: targetUtilPct,
    workloadRequirements: {
      workloadName: workload.workloadName,
      users: workload.users,
      avgRps: workload.avgRps,
      peakRps: workload.peakRps,
      storageGb: workload.storageGb,
      outboundDataGb: workload.outboundDataGb,
    },
    storageAndTransfer,
    options,
    cheapestOption: {
      id: cheapest.id,
      name: cheapest.name,
      monthlyTotalInr: cheapest.monthlyTotalInr,
      note: "Lowest monthly cost does not automatically make an option the best technical choice—also weigh OS control, campus data residency, and operational management.",
    },
    costDriversExplanation: [
      "On-Demand IaaS and PaaS scale with peak RPS because capacity is provisioned for peak traffic over 720 hours/month.",
      "Reserved IaaS cuts compute cost by 40% compared to On-Demand IaaS in exchange for a full 720-hour monthly commitment.",
      "SaaS scales linearly with user count (₹150/user/month) rather than request traffic, so it is affordable for small teams and expensive for huge user bases.",
      "On-Premise has a fixed amortized monthly cost (₹9,666.67/month), which can look economical for steady high-traffic workloads if local hardware suffices.",
    ],
    disclaimers: {
      rateCard:
        "All ABES Cloud prices are fictional educational estimates, not actual provider quotations.",
      cheapestOption:
        "The cheapest monthly estimate is highlighted for cost awareness only and is not automatically the recommended technical architecture.",
    },
  };
}
