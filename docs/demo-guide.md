# CloudWise — Demo Walkthrough & Viva Preparation Guide

---

## A. Five-Minute Project Demonstration Script

Follow this 13-step live demo flow (~5 minutes):

1. **Introduce CloudWise (0:00–0:20):**  
   Explain that CloudWise is a cloud decision-support platform (Problem 2) built with Next.js, Tailwind CSS, Recharts, and Neon PostgreSQL using the fictional ABES Cloud rate card.
2. **Open the Homepage `/` (0:20–0:45):**  
   Point out the live **API Health** + **DB: Connected** badge, the central **Fixed System Parameters** (`70%` target utilisation, `1` min instance, `1` hour delay, `720` hrs/month), and the **Fictional ABES Cloud Rate Card**.
3. **Navigate to Workload Advisor `/advisor` (0:45–1:00):**  
   Click **Advisor** in the header (or **Launch Workload Advisor**).
4. **Enter a Sample Workload (1:00–1:30):**  
   Click the **Startup Web App (PaaS + Public)** preset (or enter `FinTrack Startup App`: `1200` users, `45` avg RPS, `140` peak RPS, `120` GB storage, `350` GB outbound, OS control `No`, Campus data `No`, `Web application`) and submit.
5. **Show Architecture Recommendation (1:30–2:00):**  
   Highlight **PaaS** (Rule `S3`) and **Public Cloud** (Rule `D4`), the supporting reasons, and the highlighted rules in **How We Decide** (or briefly open `/how-we-decide`).
6. **Show Estimated Monthly Cloud Costs (2:00–2:40):**  
   Click **Calculate Cloud Costs**. Walk through the Recharts bar chart, the 5 options (`Reserved IaaS` ₹3,456 cheapest vs `On-Demand IaaS` ₹5,760, `PaaS` ₹8,640, `On-Premise` ₹9,666.67, `SaaS` ₹1,80,000), and note that storage/outbound transfer show `"Not included – rate not specified"`.
7. **Open the Elasticity Simulator `/elasticity` (2:40–3:00):**  
   Click **Simulate 24h Elasticity** (pre-loaded with `PaaS` and your workload's curve) or pick **Morning Peak** / edit a spike hour.
8. **Run a 24-Hour Workload Simulation (3:00–3:35):**  
   Click **Run Simulation**. Point out the dual-axis Recharts chart showing how the 1-hour scale-up delay causes **SLA Breach** hours during sharp spikes, alongside **Fixed Cost**, **Autoscaling Cost**, **Estimated Savings**, and **Over-Provisioning %**.
9. **Save a Scenario (3:35–4:00):**  
   Return to `/advisor` (or save before leaving `/advisor`), click **Save Scenario**, enter a name (with cost + elasticity snapshot included), and confirm it persists to Neon PostgreSQL.
10. **Open Saved Scenarios `/scenarios` (4:00–4:20):**  
    Open `/scenarios` (refresh the page to prove PostgreSQL persistence) and click **View Details** on `/scenarios/[id]` to show JSONB reconstruction, rename, or delete controls.
11. **Compare at Least Two Scenarios `/compare` (4:20–4:40):**  
    Open `/compare`, select 2 saved scenarios (e.g., *Startup Web App* vs *On-Campus Exam Portal*), and show the side-by-side matrix and `Differs` badges.
12. **Explain Decision Support Insights (4:40–4:50):**  
    Show the **Key Findings** cards (lowest/highest comparable cost, greatest autoscaling savings, lowest SLA breach hours) and emphasize that cheapest is not automatically technically best when campus residency or OS control is required.
13. **Show the Health Endpoint `/api/health` (4:50–5:00):**  
    Click **View JSON** (or open `/api/health`) to show `status: "ok"`, `problem: "CloudWise"`, `roll_no: "2500320101200"`, `commit`, and `database: { configured: true, connected: true, status: "connected" }`.

---

## B. Verified Sample Workloads (Actual Application Outputs)

All outputs below were generated directly by CloudWise's `/api/recommend`, `/api/calculate-cost`, and `/api/simulate-elasticity` endpoints.

### Sample 1 — Startup SaaS Web Platform (`FinTrack Startup App`)

- **Inputs:**
  - Application/workload name: `FinTrack Startup App`
  - Number of users: `1200`
  - Average RPS: `45`
  - Peak RPS: `140`
  - Storage: `120` GB
  - Outbound data: `350` GB
  - OS-level control required: `No`
  - Data must remain on campus: `No`
  - Application type: `Web application`
- **Actual Recommendation Output:**
  - Service Model: **PaaS** (Rule `S3`)
  - Deployment Model: **Public Cloud** (Rule `D4`)
- **Actual Monthly Cost Comparison Output:**
  - On-Demand IaaS (`1 × IaaS Medium`): **₹5,760/mo**
  - Reserved IaaS (`1 × IaaS Medium (Reserved)`): **₹3,456/mo** *(Cheapest comparable option)*
  - PaaS (`2 × Managed PaaS Instance`): **₹8,640/mo**
  - SaaS (`1,200 users × ₹150`): **₹1,80,000/mo**
  - On-Premise (`₹2,40,000 / 36 + ₹3,000`): **₹9,666.67/mo**
- **Actual 24h Elasticity Output (`PaaS`, peak `140` RPS):**
  - Fixed Provisioning: `2` instances, `48` instance-hours, **₹288**
  - Autoscaling: `32` instance-hours, **₹192**
  - Cost Saved: **₹96** (**33.33%**)
  - SLA Breach Hours: **2 hours (120 mins)** | Over-Provisioning: **6.25%** (`2` excess hrs) | Utilization: **51.01%**

### Sample 2 — On-Campus University Exam Portal (`University Exam Records`)

- **Inputs:**
  - Application/workload name: `University Exam Records`
  - Number of users: `4500`
  - Average RPS: `80`
  - Peak RPS: `320`
  - Storage: `400` GB
  - Outbound data: `200` GB
  - OS-level control required: `Yes`
  - Data must remain on campus: `Yes`
  - Application type: `Educational platform`
- **Actual Recommendation Output:**
  - Service Model: **IaaS** (Rule `S1`)
  - Deployment Model: **Private Cloud** (Rule `D2`)
- **Actual Monthly Cost Comparison Output:**
  - On-Demand IaaS (`2 × IaaS Large`): **₹23,040/mo**
  - Reserved IaaS (`2 × IaaS Large (Reserved)`): **₹13,824/mo**
  - PaaS (`4 × Managed PaaS Instance`): **₹17,280/mo**
  - SaaS (`4,500 users × ₹150`): **₹6,75,000/mo**
  - On-Premise: **₹9,666.67/mo** *(Cheapest comparable option)*
- **Actual 24h Elasticity Output (`IaaS Large` at ₹16/hr, peak `320` RPS):**
  - Fixed Provisioning: `2` instances, `48` instance-hours, **₹768**
  - Autoscaling: `27` instance-hours, **₹432**
  - Cost Saved: **₹336** (**43.75%**)
  - SLA Breach Hours: **1 hour (60 mins)** | Over-Provisioning: **3.7%** (`1` excess hr) | Utilization: **41.2%**

### Sample 3 — Shared College Consortium Portal (`Inter-College Research Hub`)

- **Inputs:**
  - Application/workload name: `Inter-College Research Hub`
  - Number of users: `2500`
  - Average RPS: `35`
  - Peak RPS: `110`
  - Storage: `750` GB
  - Outbound data: `450` GB
  - OS-level control required: `No`
  - Data must remain on campus: `No`
  - Application type: `Educational platform`
  - Deployment context: `Shared across institutions` (`shared_institutions`)
- **Actual Recommendation Output:**
  - Service Model: **PaaS** (Rule `S3`)
  - Deployment Model: **Community Cloud** (Rule `D3`)
- **Actual Monthly Cost Comparison Output:**
  - On-Demand IaaS (`1 × IaaS Medium`): **₹5,760/mo**
  - Reserved IaaS (`1 × IaaS Medium (Reserved)`): **₹3,456/mo** *(Cheapest comparable option)*
  - PaaS (`2 × Managed PaaS Instance`): **₹8,640/mo**
  - SaaS (`2,500 users × ₹150`): **₹3,75,000/mo**
  - On-Premise: **₹9,666.67/mo**
- **Actual 24h Elasticity Output (`PaaS` at ₹6/hr, peak `110` RPS):**
  - Fixed Provisioning: `2` instances, `48` instance-hours, **₹288**
  - Autoscaling: `25` instance-hours, **₹150**
  - Cost Saved: **₹138** (**47.92%**)
  - SLA Breach Hours: **1 hour (60 mins)** | Over-Provisioning: **4%** (`1` excess hr) | Utilization: **49.9%**

---

## C. Viva Questions & Answers (26 Questions)

### Cloud Computing & Service/Deployment Models

1. **What is CloudWise and what problem does it solve?**  
   CloudWise is a cloud decision-support platform that helps startups and universities decide between IaaS, PaaS, and SaaS, pick a deployment model (Public, Private, Hybrid, or Community), compare monthly costs, simulate 24-hour autoscaling, and compare saved scenarios side by side.
2. **What is the difference between IaaS, PaaS, and SaaS?**  
   **IaaS** gives virtual servers with full OS/root control; **PaaS** gives a managed runtime so you deploy only application code; **SaaS** provides ready-made software billed per user with zero infrastructure management.
3. **When does CloudWise recommend IaaS vs PaaS vs SaaS?**  
   If OS-level control is required, it recommends **IaaS** (Rule `S1`). Otherwise, if ready-made software is preferred, it recommends **SaaS** (`S2`); if custom application code is built without OS control, it recommends **PaaS** (`S3`).
4. **What are Public, Private, Hybrid, and Community Clouds?**  
   **Public** is shared provider infrastructure over the internet; **Private** is dedicated to one organization/campus; **Hybrid** combines a private core with public cloud burst scaling; **Community** is shared by a consortium of institutions with common requirements.
5. **Why does CloudWise recommend Private Cloud when data must stay on campus?**  
   Campus data-residency policies prohibit storing regulated records on multi-tenant public servers, so Rule `D2` selects Private Cloud unless Hybrid bursting is explicitly requested (`D1`).

### Recommendation Engine & Cost Estimation

6. **Does CloudWise use AI/ML for recommendations?**  
   No. It uses a transparent, deterministic **rule-based engine** (`lib/recommendationEngine.js`) so every decision can be audited and explained in `/how-we-decide`.
7. **Why are all constants kept in `lib/config.js`?**  
   Centralizing `70%` target utilisation, `1` minimum instance, `1`-hour delay, `720` monthly hours, and the ABES Cloud rate card prevents formula mismatches across the UI, cost calculator, and simulator.
8. **How are required instances calculated from RPS?**  
   `instances = max(1, ceil(RPS / (instanceCapacity * 0.70)))`. For example, `140` peak RPS on PaaS (`150 * 0.70 = 105` effective RPS) needs `ceil(140 / 105) = 2` instances.
9. **Why does CloudWise use Peak RPS instead of Average RPS for monthly cost sizing?**  
   Sizing for average traffic would crash or slow down during peak load; fixed monthly sizing ensures the system can survive peak RPS at 70% utilisation.
10. **How does CloudWise select between IaaS Small, Medium, and Large?**  
    `selectIaasTierForPeakLoad` picks the smallest tier whose 70% capacity (`70`, `140`, or `280` req/s) handles the peak with 1 instance. Above `280` req/s, it uses multiple `IaaS Large` instances.
11. **How is Reserved IaaS priced compared to On-Demand IaaS?**  
    Reserved IaaS applies a `40%` discount to the hourly rate (`hourlyRate * 0.60`) and bills for all `720` hours/month, assuming a continuous monthly commitment.
12. **How is On-Premise monthly cost calculated?**  
    `(₹2,40,000 one-time hardware cost / 36 months) + ₹3,000/month upkeep & power = ₹6,666.67 + ₹3,000 = ₹9,666.67/month`.
13. **How are Storage and Outbound Data Transfer handled in costs?**  
    Because the ABES Cloud rate card does not specify GB rates, CloudWise displays the submitted GB requirements as `"Not included – rate not specified"` rather than inventing prices.

### Elasticity, Autoscaling, SLA Breaches & Over-Provisioning

14. **What is elasticity in cloud computing?**  
    Elasticity is the ability to automatically scale compute instances up when traffic rises and scale them back down when traffic falls.
15. **What is the difference between Fixed Provisioning and Autoscaling in CloudWise?**  
    Fixed provisioning runs the peak required instance count for all 24 hours (`fixedInstances * 24`), whereas autoscaling adjusts capacity hourly based on traffic (with a 1-hour delay).
16. **Why does the 1-hour scale-up delay cause SLA breaches?**  
    Hour `00:00` starts at `1` instance, and hour `h` receives the instances required at hour `h - 1`. If traffic spikes suddenly, available effective capacity lags behind demand for 1 hour, triggering an SLA breach.
17. **What is Over-Provisioning and how is it calculated?**  
    It occurs when actual running instances exceed what that hour needed (e.g., at minimum 1 instance during low traffic, or during the 1-hour scale-down lag after a spike). `overProvisioningPercentage = (excessInstanceHours / autoscalingInstanceHours) * 100`.
18. **Why is autoscaling not always cheaper?**  
    If traffic stays flat near peak all day, autoscaling runs almost the same instance-hours as fixed provisioning—and Reserved IaaS (40% discount) can beat on-demand autoscaling for steady loads.

### Next.js, API Routes, Neon PostgreSQL & Comparison

19. **Why did we use Next.js App Router instead of separate React + Express servers?**  
   App Router lets us build React pages (`app/**/page.js`) and backend REST API Route Handlers (`app/api/**/route.js`) in one project that deploys cleanly to Vercel.
20. **How does CloudWise keep database credentials secure?**  
    `DATABASE_URL` is stored only in `.env.local` (ignored by Git) and Vercel Environment Variables, read solely inside server-side `lib/db.js`, and never prefixed with `NEXT_PUBLIC_`.
21. **Why did we choose Neon PostgreSQL and `@neondatabase/serverless`?**  
    Neon provides free-tier serverless PostgreSQL over HTTPS/WebSockets that scales cleanly with Vercel serverless functions without exhausting traditional TCP connection pools.
22. **Why do we store `workload_data`, `recommendation_data`, `cost_data`, and `elasticity_data` as `JSONB`?**  
    `JSONB` stores structured nested objects (like 24-hour arrays and cost breakdowns) natively in PostgreSQL without creating dozens of rigid tables, while still keeping key summary fields (`scenario_name`, `hosting_type`, `deployment_type`) in indexed columns.
23. **How does CloudWise prevent SQL injection and unsafe updates?**  
    Every query in `lib/scenariosRepository.js` uses parameterized placeholders (`$1, $2, ...`), `isValidUuid()` validates IDs before querying, and `PATCH` only allows `scenarioName`, `costData`, and `elasticityData`.
24. **How does `/compare` handle scenarios missing cost or elasticity data?**  
    `normalizeScenarioForComparison()` marks missing metrics as `null` (`"Not available"` in the UI), never compares a missing cost as `₹0`, and suppresses insights unless at least 2 selected scenarios have comparable values.
25. **Why does CloudWise warn that the cheapest scenario isn't automatically the best?**  
    A Public Cloud or SaaS option might cost less on paper, but still fail requirements if OS-level root control (`IaaS`) or on-campus data residency (`Private Cloud`) is mandatory.
26. **What happens during Vercel deployment and how does `/api/health` know the commit SHA?**  
    Vercel builds the Next.js app from GitHub, injects `DATABASE_URL` and `VERCEL_GIT_COMMIT_SHA` at build/runtime, and `/api/health` verifies live Neon connectivity with `SELECT 1 AS ok`.
