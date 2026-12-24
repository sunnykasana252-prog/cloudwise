# CloudWise — Intelligent Cloud Decision & Cost Optimization Platform

**Cloud Hackathon 2026 — Problem 2**  
University Roll Number: `2500320101200`

---

## A. Project Introduction

**CloudWise** is a full-stack cloud architecture advisor, monthly cost comparator, 24-hour elasticity simulator, and scenario comparison platform designed for startups and campus/academic IT teams.

CloudWise helps users:
- Choose an appropriate cloud **service model** (**IaaS**, **PaaS**, or **SaaS**).
- Choose an appropriate **deployment model** (**Public**, **Private**, **Hybrid**, or **Community Cloud**).
- Compare estimated monthly hosting costs across five options using a transparent, central rate card.
- Simulate 24-hour traffic patterns and autoscaling behavior (including scale-up delay SLA breaches and over-provisioning).
- Persist saved workload scenarios in **Neon PostgreSQL** and compare 2 to 4 saved scenarios side by side.

> **Important:** CloudWise is a **decision-support and educational planning platform**—it is **not** a cloud hosting provider and is **not** connected to any real cloud billing or provisioning system.

---

## B. Problem Statement

Startups and academic organizations often struggle to choose the right cloud service and deployment model before launching an application:
- Picking **IaaS** when **PaaS** suffices adds unnecessary server administration overhead.
- Putting sensitive campus records into a **Public Cloud** violates data-residency policies.
- Provisioning fixed infrastructure for peak traffic wastes compute capacity during quiet overnight hours, while reactive autoscaling with boot delays can cause temporary SLA breaches.
- Comparing costs across On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise hardware requires consistent capacity formulas and transparent assumptions.

CloudWise solves this by combining deterministic recommendation rules, standardized capacity/cost formulas, a 24-hour elasticity simulator, and persistent side-by-side scenario comparison in one web application.

---

## C. Main Features

- **Workload Assessment Form (`/advisor`):** Collects user count, average & peak RPS, storage (GB), monthly outbound data (GB), OS-level control requirement, campus data-residency requirement, application type, and workload context with strict client & server validation.
- **Rule-Based Cloud Recommendation Engine (`/api/recommend` & `/how-we-decide`):** Transparently recommends both a Service Model (`IaaS`, `PaaS`, `SaaS`) and a Deployment Model (`Public`, `Private`, `Hybrid`, `Community Cloud`) with exact rule IDs (`S1`–`S3`, `D1`–`D4`) and workload-specific reasons.
- **Monthly Cloud Cost Comparison (`/api/calculate-cost`):** Compares **On-Demand IaaS**, **Reserved IaaS** (40% discount, 720 hrs/mo), **PaaS**, **SaaS**, and **On-Premise** (36-month amortization + monthly upkeep) using 70% target utilisation and Recharts bar charts.
- **24-Hour Elasticity & Autoscaling Simulator (`/elasticity` & `/api/simulate-elasticity`):** Models hourly traffic (`00:00`–`23:00`) with 6 presets or custom RPS values, comparing fixed peak provisioning vs autoscaling with a 1-hour scaling delay, SLA breach hours, savings percentage, utilization, and over-provisioning.
- **Neon PostgreSQL Scenario Persistence (`/scenarios`, `/scenarios/[id]`, `/api/scenarios`):** Saves, lists, views, renames, updates (cost/elasticity snapshots), and deletes scenarios in Neon PostgreSQL using JSONB storage.
- **Side-by-Side Scenario Comparison (`/compare`):** Dynamically compares **2 to 4** saved scenarios across basic metadata, workload inputs, recommendations, cost estimates, and elasticity metrics with tie-aware **Decision Support Insights** and Recharts multi-scenario charts.
- **Health & Connectivity Check (`/api/health`):** Reports app status, hackathon metadata (`problem`, `roll_no`, `commit`), central parameters, and live Neon PostgreSQL connectivity without exposing secrets.

---

## D. Technology Stack

| Technology | Purpose in CloudWise |
| --- | --- |
| **Next.js (`16.5.3`, App Router)** | Full-stack React framework powering UI pages and backend API Route Handlers |
| **JavaScript** | Primary language across frontend components, business logic, and API routes (no TypeScript) |
| **React (`19.3.1`)** | Interactive UI components, forms, and state management |
| **Tailwind CSS (`4.3.3`)** | Responsive utility-first styling across desktop, tablet, and mobile screens |
| **Recharts (`^3.11.3`)** | Interactive bar charts (cost comparison) and composed area/line charts (24-hour elasticity) |
| **Neon PostgreSQL (`@neondatabase/serverless`)** | Serverless PostgreSQL database for persisting saved scenarios (`scenarios` table with `JSONB`) |
| **Vercel** | Target hosting platform for production Next.js deployment |

---

## E. Project Architecture

CloudWise follows a clean layered architecture (detailed with a Mermaid diagram in [`docs/architecture.md`](docs/architecture.md)):

1. **Frontend Layer (`app/**/page.js`, `components/*.js`):** Client and server React components render the Overview, Workload Advisor, Elasticity Simulator, Saved Scenarios, Scenario Details, Compare Matrix, and How We Decide views.
2. **Backend API Layer (`app/api/**/route.js`):** Next.js App Router Route Handlers validate JSON requests, enforce payload size and UUID rules, call modular `lib/` engines, and return structured HTTP status codes (`200`, `201`, `400`, `404`, `413`, `503`).
3. **Domain & Validation Layer (`lib/*.js`):** Pure JavaScript modules hold the central configuration (`lib/config.js`), input validators (`lib/validation.js`, `lib/scenarioValidation.js`), recommendation rules (`lib/recommendationEngine.js`), cost calculator (`lib/costCalculator.js`), elasticity simulator (`lib/elasticitySimulator.js`), and comparison engine (`lib/scenarioComparison.js`).
4. **Database Layer (`lib/db.js`, `lib/scenariosRepository.js`, `lib/migrations/001_create_scenarios.sql`):** Server-only Neon serverless client using parameterized SQL (`$1, $2, ...`) and idempotent schema initialization.

---

## F. Project Directory Structure

```text
cloudwise/
├── .env.example                       # Environment variable template (placeholders only)
├── .gitignore                         # Excludes node_modules, .next, .env*, .neon
├── next.config.mjs                    # Next.js config & build-time GIT_COMMIT_SHA injection
├── package.json                       # Dependencies and npm scripts
├── README.md                          # Project documentation
├── docs/
│   ├── architecture.md                # Mermaid system architecture diagram & explanation
│   └── demo-guide.md                  # 5-minute demo script, sample outputs & viva Q&A
├── app/
│   ├── layout.js                      # Root layout, header navigation, footer & disclaimer
│   ├── globals.css                    # Tailwind CSS v4 styles
│   ├── page.js                        # Overview dashboard, health badge, parameters & rate card
│   ├── advisor/page.js                # Workload Advisor page
│   ├── how-we-decide/page.js          # Transparent rules guide page
│   ├── elasticity/page.js             # 24-hour elasticity & autoscaling simulator page
│   ├── scenarios/
│   │   ├── page.js                    # Saved scenarios list page
│   │   └── [id]/page.js               # Individual saved scenario detail page
│   ├── compare/page.js                # Side-by-side scenario comparison page (2–4 scenarios)
│   └── api/
│       ├── health/route.js            # GET /api/health
│       ├── recommend/route.js         # GET & POST /api/recommend
│       ├── calculate-cost/route.js    # POST /api/calculate-cost
│       ├── simulate-elasticity/route.js # GET & POST /api/simulate-elasticity
│       └── scenarios/
│           ├── route.js               # GET & POST /api/scenarios
│           └── [id]/route.js          # GET, PATCH & DELETE /api/scenarios/[id]
├── components/
│   ├── AdvisorWorkspace.js            # Advisor state coordinator (form, results, cost, save)
│   ├── ComparisonInsights.js          # Decision support insights & multi-scenario chart
│   ├── ComparisonTable.js             # 5-category side-by-side comparison matrix
│   ├── CostComparisonSection.js       # Cost cards, breakdown table & Recharts bar chart
│   ├── ElasticitySimulator.js         # Simulator controls, presets & 24h RPS editor
│   ├── ElasticitySummarySection.js    # Reusable elasticity metrics, chart & hourly table
│   ├── HealthBadge.js                 # Live API & DB health indicator
│   ├── HowWeDecideSection.js          # Reusable rule explanation cards
│   ├── NavLinks.js                    # Active navigation bar links
│   ├── RecommendationResults.js       # Service/deployment cards, save form & action links
│   ├── ScenarioComparison.js          # Comparison page orchestrator
│   ├── ScenarioDetailView.js          # Detail page with rename, delete & attach actions
│   ├── ScenariosList.js               # Saved scenarios grid with loading/empty/error states
│   └── WorkloadForm.js                # Validated workload input form & quick presets
└── lib/
    ├── config.js                      # Fixed system parameters & Fictional ABES rate card
    ├── costCalculator.js              # Monthly cost calculation & IaaS tier selection
    ├── db.js                          # Server-only Neon client, health check & schema init
    ├── elasticitySimulator.js         # 24-hour presets, validation & simulation engine
    ├── recommendationEngine.js        # Deterministic rule-based architecture advisor
    ├── scenarioComparison.js          # Selection validation, normalization & tie-aware insights
    ├── scenariosRepository.js         # Parameterized SQL CRUD for scenarios table
    ├── scenarioValidation.js          # Size limits, UUID checks, POST & PATCH validation
    ├── validation.js                  # Shared workload form/API validator
    └── migrations/
        └── 001_create_scenarios.sql   # Idempotent PostgreSQL schema migration
```

---

## G. Installation Instructions

### 1. Clone and install dependencies

```bash
git clone https://github.com/sunnykasana252-prog/cloudwise.git
cd cloudwise
npm install
```

### 2. Create a Neon PostgreSQL project & get `DATABASE_URL`

1. Sign in to the free tier at [https://console.neon.tech](https://console.neon.tech).
2. Create (or open) your Neon project and select **Connect** on the dashboard.
3. Copy the pooled PostgreSQL connection string (`postgresql://<user>:<password>@<host>/<database>?sslmode=require`).

### 3. Configure `.env.local`

Copy `.env.example` to `.env.local` and set your `DATABASE_URL`:

```powershell
Copy-Item .env.example .env.local
```

Edit `.env.local`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
NEXT_PUBLIC_APP_ENV="development"
HACKATHON_ROLL_NO=2500320101200
```

> **Security Notes:**
> - Never commit `.env` or `.env.local` to GitHub (`.gitignore` already excludes `.env*` while keeping `!.env.example`).
> - Never prefix `DATABASE_URL` with `NEXT_PUBLIC_`.
> - On Vercel, add `DATABASE_URL` under **Project Settings → Environment Variables**.

---

## H. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## I. API Documentation

| Endpoint | Method(s) | Purpose & Status Codes |
| --- | --- | --- |
| `/api/health` | `GET` | Returns service health, `problem: "CloudWise"`, `roll_no`, `commit` (`VERCEL_GIT_COMMIT_SHA` or build-time `GIT_COMMIT_SHA`), config parameters, and safe DB status (`not_configured`, `invalid_config`, `connected`, `unavailable`). (`200`) |
| `/api/recommend` | `GET`, `POST` | `GET` returns decision rules (`S1`–`S3`, `D1`–`D4`). `POST` validates workload fields and returns recommended service & deployment models with reasons and advantages. (`200`, `400`) |
| `/api/calculate-cost` | `POST` | Validates workload fields and returns monthly cost estimates across On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise plus cheapest option. (`200`, `400`) |
| `/api/simulate-elasticity` | `GET`, `POST` | `GET` returns the 6 traffic presets. `POST` validates `hostingType` (`IaaS` \| `PaaS`) and 24 numeric RPS values, returning hourly scaling, SLA breach hours, savings, and over-provisioning. (`200`, `400`) |
| `/api/scenarios` | `GET`, `POST` | `GET` returns paginated scenario summaries (`limit` 1–50, `offset` >= 0). `POST` saves a scenario to Neon PostgreSQL (`201`, `400`, `413` >256 KB, `503` DB unavailable). |
| `/api/scenarios/[id]` | `GET`, `PATCH`, `DELETE` | Fetches, updates (`scenarioName`, `costData`, `elasticityData`), or deletes a scenario by UUID (`200`, `400` invalid UUID/body, `404` not found, `503` DB unavailable). |

---

## J. Database Documentation

CloudWise uses a single **Neon PostgreSQL** database. The schema in [`lib/migrations/001_create_scenarios.sql`](lib/migrations/001_create_scenarios.sql) is initialized idempotently via `ensureScenariosSchema()` in [`lib/db.js`](lib/db.js) (`CREATE TABLE IF NOT EXISTS scenarios ...`) without destroying existing data. You can also execute the SQL file manually in the Neon SQL Editor.

### `scenarios` Table

| Column | Type | Purpose |
| --- | --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | Unique scenario identifier used in `/scenarios/[id]` and `/compare` |
| `scenario_name` | `VARCHAR(120) NOT NULL` | User-defined scenario name |
| `workload_name` | `VARCHAR(120) NOT NULL` | Application / workload name |
| `hosting_type` | `VARCHAR(30) NOT NULL` | Recommended service model (`IaaS`, `PaaS`, `SaaS`) |
| `deployment_type` | `VARCHAR(30) NOT NULL` | Recommended deployment (`Public Cloud`, `Private Cloud`, `Hybrid Cloud`, `Community Cloud`) |
| `workload_data` | `JSONB NOT NULL` | Original validated workload parameters |
| `recommendation_data` | `JSONB NOT NULL` | Full rule-based recommendation output |
| `cost_data` | `JSONB NULL` | Optional monthly cost comparison output |
| `elasticity_data` | `JSONB NULL` | Optional 24-hour simulation output |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | Last update timestamp |

---

## K. Cloud Cost Disclaimer

All prices and capacities come from the **Fictional ABES Cloud Rate Card** defined in [`lib/config.js`](lib/config.js):
- **IaaS Small:** ₹4/hour, 100 req/s (`70` req/s at 70% target utilisation)
- **IaaS Medium:** ₹8/hour, 200 req/s (`140` req/s at 70% target utilisation)
- **IaaS Large:** ₹16/hour, 400 req/s (`280` req/s at 70% target utilisation)
- **Reserved IaaS:** 40% discount, billed for all 720 hours/month
- **PaaS:** ₹6/hour, 150 req/s per instance (`105` req/s at 70% target utilisation)
- **SaaS:** ₹150/user/month, unlimited capacity
- **On-Premise:** ₹2,40,000 amortized over 36 months + ₹3,000/month upkeep and power

These values are **fictional educational estimates** for architecture comparison—not actual commercial cloud quotations from AWS, Azure, Google Cloud, or any provider.

---

## L. Known Limitations

1. **No user authentication or multi-tenant isolation:** Saved scenarios in Neon PostgreSQL are shared across the workspace without user login; authentication should be added before exposing saved scenario management to untrusted public users.
2. **Simplified deterministic elasticity model:** Uses discrete 1-hour steps (`00:00`–`23:00`) and a fixed 1-hour delay for both scale-up and scale-down rather than real sub-minute cloud autoscaling controllers.
3. **One-hour scaling delay assumption:** Hour `00:00` always starts at `1` instance and subsequent hours use the previous hour's required count, which highlights delay-induced SLA breaches during sudden spikes.
4. **Fictional pricing assumptions:** Assumes a fixed 720-hour billing month for cloud compute and 36-month straight-line amortization for on-premise hardware.
5. **Storage & outbound transfer exclusions:** Storage (GB) and outbound data transfer (GB) are recorded as workload requirements and displayed as `"Not included – rate not specified"` because the fictional rate card omits unit prices for them.
6. **Instance-based elasticity scope:** The 24-hour simulator models `IaaS` and `PaaS` instance scaling only (excluding per-user `SaaS` and fixed `On-Premise`).
