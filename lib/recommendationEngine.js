/**
 * Rule-Based Recommendation Engine for CloudWise (Phase 2)
 * --------------------------------------------------------
 * Evaluates validated workload inputs using transparent, deterministic rules.
 * This is explicitly a rule-based decision engine (NOT an AI/ML model).
 */

const SERVICE_MODEL_DETAILS = {
  IaaS: {
    code: "IaaS",
    fullName: "Infrastructure as a Service",
    summary:
      "Provides virtual machines, storage, and networking with full operating-system control.",
    advantages: [
      "Full root/administrator control over the operating system, kernel, and custom runtimes.",
      "Supports legacy software, custom security agents, and specialized system packages.",
      "Flexible instance sizing when traffic or storage demands grow.",
    ],
  },
  PaaS: {
    code: "PaaS",
    fullName: "Platform as a Service",
    summary:
      "Provides a managed application runtime so your team ships code without patching servers.",
    advantages: [
      "Developers focus on application code while the platform manages OS patches and runtimes.",
      "Built-in deployment workflows and simpler scaling for web, mobile, and API workloads.",
      "Faster time to market with lower DevOps overhead than managing raw VMs.",
    ],
  },
  SaaS: {
    code: "SaaS",
    fullName: "Software as a Service",
    summary:
      "Provides ready-to-use cloud software accessible over the web with minimal operational work.",
    advantages: [
      "Zero server, OS, or runtime maintenance required from your team.",
      "Fastest onboarding—users can start using the software immediately.",
      "Updates, backups, and availability are handled by the software provider.",
    ],
  },
};

const DEPLOYMENT_MODEL_DETAILS = {
  "Public Cloud": {
    code: "Public Cloud",
    summary:
      "Shared multi-tenant cloud infrastructure operated by a cloud provider over the internet.",
    advantages: [
      "No upfront hardware purchase—pay only for capacity as demand changes.",
      "High elasticity to absorb sudden peak requests without capacity bottlenecks.",
      "Fast global or regional availability with managed physical security.",
    ],
  },
  "Private Cloud": {
    code: "Private Cloud",
    summary:
      "Dedicated cloud infrastructure hosted on campus or exclusively for a single organization.",
    advantages: [
      "Keeps sensitive institutional or student data strictly inside campus boundaries.",
      "Full control over network isolation, physical hardware, and compliance policies.",
      "Predictable internal governance for regulated or confidential workloads.",
    ],
  },
  "Hybrid Cloud": {
    code: "Hybrid Cloud",
    summary:
      "Combines private on-campus infrastructure for sensitive data with public cloud for burst scale.",
    advantages: [
      "Sensitive data and core systems remain isolated on private infrastructure.",
      "Public cloud absorbs sudden traffic spikes without over-buying on-campus hardware.",
      "Smooth migration path between on-campus systems and elastic cloud services.",
    ],
  },
  "Community Cloud": {
    code: "Community Cloud",
    summary:
      "Shared cloud environment governed by a consortium of institutions with common goals.",
    advantages: [
      "Infrastructure costs and compliance responsibilities are shared among partner institutions.",
      "Common security, academic, or regulatory standards are built into the shared platform.",
      "Easier collaboration and data exchange across member organizations.",
    ],
  },
};

/**
 * Static documentation of every rule for the "How We Decide" UI and page.
 */
export const DECISION_RULES_GUIDE = {
  engineType: "Rule-Based Recommendation Engine (Deterministic)",
  serviceRules: [
    {
      id: "S1",
      condition: "OS-level control is required (Yes)",
      outcome: "IaaS",
      explanation:
        "If your application needs root access, custom OS packages, kernel tuning, or custom daemons, PaaS and SaaS cannot expose the operating system—so IaaS is required.",
    },
    {
      id: "S2",
      condition:
        "No OS-level control required AND software mode is Ready-made software",
      outcome: "SaaS",
      explanation:
        "When you do not need custom infrastructure or custom code hosting and prefer turnkey software with minimal management, SaaS gives the fastest setup.",
    },
    {
      id: "S3",
      condition:
        "No OS-level control required AND software mode is Custom application code (default)",
      outcome: "PaaS",
      explanation:
        "When your startup writes custom application code without needing OS-level access, PaaS lets you deploy and scale code without managing virtual machines.",
    },
  ],
  supportingFactors: [
    "User count: Large user bases (1,000+ users) highlight scalability needs in PaaS/IaaS or per-seat simplicity in SaaS; smaller teams (< 100 users) benefit from minimal ops overhead.",
    "Application type: Web, Mobile, E-commerce, Educational platform, and Other workloads include tailored architectural context in the explanation.",
    "Traffic burst ratio (Peak RPS vs Average RPS): High bursts show why elastic platforms matter.",
  ],
  deploymentRules: [
    {
      id: "D1",
      condition:
        "Hybrid burst context selected (Private core + public burst)",
      outcome: "Hybrid Cloud",
      explanation:
        "When sensitive workloads need private infrastructure while still requiring public cloud elasticity for traffic peaks, Hybrid Cloud balances both needs.",
    },
    {
      id: "D2",
      condition: "Data must remain on campus (Yes) and no hybrid burst needed",
      outcome: "Private Cloud",
      explanation:
        "Strict campus or local data-residency requirements mean data cannot live in a multi-tenant public cloud, making Private Cloud the compliant choice.",
    },
    {
      id: "D3",
      condition:
        "Data does not need to stay on campus AND Shared across institutions is selected",
      outcome: "Community Cloud",
      explanation:
        "When multiple universities, labs, or organizations share common compliance or workload requirements, Community Cloud pools infrastructure across the group.",
    },
    {
      id: "D4",
      condition:
        "Standard single-organization workload with no on-campus data residency restriction",
      outcome: "Public Cloud",
      explanation:
        "Standard workloads without dedicated hardware or campus-residency mandates get the best agility and scalability from Public Cloud.",
    },
  ],
};

function selectServiceModel(workload) {
  const reasons = [];
  let model = "PaaS";
  let matchedRuleId = "S3";

  if (workload.osControlRequired) {
    model = "IaaS";
    matchedRuleId = "S1";
    reasons.push(
      "Rule S1 triggered: OS-level control is required, so you need full virtual-machine and operating-system access."
    );
  } else if (workload.softwareMode === "ready_made") {
    model = "SaaS";
    matchedRuleId = "S2";
    reasons.push(
      "Rule S2 triggered: Ready-made software with minimal management was chosen and OS-level control is not required."
    );
  } else {
    model = "PaaS";
    matchedRuleId = "S3";
    reasons.push(
      "Rule S3 triggered: Custom application code is needed without OS-level control, making a managed application platform ideal."
    );
  }

  // Supporting factor: User count
  if (workload.users >= 1000) {
    reasons.push(
      `Supporting factor (Users): ${workload.users.toLocaleString("en-IN")} users indicates significant scale where ${model} helps keep operations manageable.`
    );
  } else if (workload.users <= 50) {
    reasons.push(
      `Supporting factor (Users): ${workload.users} users is a compact team/user base, so avoiding unnecessary server administration saves engineering time.`
    );
  } else {
    reasons.push(
      `Supporting factor (Users): ${workload.users.toLocaleString("en-IN")} users fits a growing startup workload cleanly under ${model}.`
    );
  }

  // Supporting factor: Application type & traffic profile
  if (workload.appType === "E-commerce") {
    reasons.push(
      `Supporting factor (Application type): E-commerce workloads benefit from reliable request handling up to ${workload.peakRps} req/s during sales or campaign spikes.`
    );
  } else if (workload.appType === "Educational platform") {
    reasons.push(
      "Supporting factor (Application type): Educational platforms experience scheduled class/exam peaks and benefit from predictable management."
    );
  } else if (workload.appType === "Mobile application") {
    reasons.push(
      "Supporting factor (Application type): Mobile application backends rely on responsive APIs and straightforward deployment pipelines."
    );
  } else {
    reasons.push(
      `Supporting factor (Application type): ${workload.appType} with ${workload.avgRps} avg req/s and ${workload.peakRps} peak req/s aligns cleanly with ${model}.`
    );
  }

  // Supporting factor: Storage / Outbound note when large
  if (workload.storageGb >= 500 || workload.outboundDataGb >= 500) {
    reasons.push(
      `Supporting factor (Data footprint): ${workload.storageGb} GB storage and ${workload.outboundDataGb} GB/month outbound transfer should be monitored when sizing instances or tiers.`
    );
  }

  return {
    ...SERVICE_MODEL_DETAILS[model],
    matchedRuleId,
    reasons,
  };
}

function selectDeploymentModel(workload) {
  const reasons = [];
  let model = "Public Cloud";
  let matchedRuleId = "D4";

  if (workload.deploymentContext === "hybrid_burst") {
    model = "Hybrid Cloud";
    matchedRuleId = "D1";
    reasons.push(
      "Rule D1 triggered: Private core with public burst capability is required, combining private control with public cloud elasticity."
    );
    if (workload.dataOnCampus) {
      reasons.push(
        "Supporting factor (Residency): Sensitive campus data stays on private infrastructure while stateless peak traffic can burst to public cloud."
      );
    }
  } else if (workload.dataOnCampus) {
    model = "Private Cloud";
    matchedRuleId = "D2";
    reasons.push(
      "Rule D2 triggered: Data must remain on campus, requiring dedicated Private Cloud infrastructure under local control."
    );
  } else if (workload.deploymentContext === "shared_institutions") {
    model = "Community Cloud";
    matchedRuleId = "D3";
    reasons.push(
      "Rule D3 triggered: Infrastructure will be shared across institutions with common requirements, matching Community Cloud."
    );
  } else {
    model = "Public Cloud";
    matchedRuleId = "D4";
    reasons.push(
      "Rule D4 triggered: Data does not need to remain on campus and no multi-institution sharing is required, making Public Cloud the best fit."
    );
  }

  // Supporting factor: Burst ratio
  if (workload.avgRps > 0) {
    const burstRatio = Number((workload.peakRps / workload.avgRps).toFixed(2));
    if (burstRatio >= 2) {
      reasons.push(
        `Supporting factor (Traffic spike): Peak traffic (${workload.peakRps} req/s) is ${burstRatio}x higher than average (${workload.avgRps} req/s), making ${model} capacity planning important.`
      );
    }
  }

  if (workload.appType === "Educational platform" && model === "Community Cloud") {
    reasons.push(
      "Supporting factor (Application type): Educational platforms shared across partner campuses gain shared governance and lower per-institution overhead."
    );
  }

  return {
    ...DEPLOYMENT_MODEL_DETAILS[model],
    matchedRuleId,
    reasons,
  };
}

/**
 * Generates a complete rule-based recommendation for a validated workload.
 *
 * @param {object} workload - Normalized workload object from validateWorkloadInput.
 * @returns {object} Recommendation result containing service model, deployment model, and summary.
 */
export function recommendCloudArchitecture(workload) {
  const serviceModel = selectServiceModel(workload);
  const deploymentModel = selectDeploymentModel(workload);
  const burstRatio =
    workload.avgRps > 0
      ? Number((workload.peakRps / workload.avgRps).toFixed(2))
      : null;

  return {
    engineType: DECISION_RULES_GUIDE.engineType,
    serviceModel,
    deploymentModel,
    workloadSummary: {
      ...workload,
      burstRatio,
    },
  };
}
