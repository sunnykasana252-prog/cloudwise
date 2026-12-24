# CloudWise System Architecture

CloudWise is hosted on **Vercel** as a Next.js App Router application (JavaScript) and persists saved scenarios in **Neon PostgreSQL**. All business logic runs deterministically inside modular `lib/` files, and all database access stays strictly on the server.

## Architecture Diagram

```mermaid
flowchart TD
    User["User Browser (React + Tailwind CSS + Recharts)"]

    subgraph Vercel["Vercel Platform (Next.js App Router)"]
        Pages["Frontend Pages: /, /advisor, /elasticity, /scenarios, /compare, /how-we-decide"]
        APIs["Next.js API Route Handlers (/api/*)"]

        subgraph Engines["Domain & Validation Modules (lib/)"]
            Config["lib/config.js (Fixed Parameters & ABES Rate Card)"]
            Validation["lib/validation.js & lib/scenarioValidation.js"]
            RecEngine["lib/recommendationEngine.js"]
            CostCalc["lib/costCalculator.js"]
            Elasticity["lib/elasticitySimulator.js"]
            Comparison["lib/scenarioComparison.js"]
        end

        subgraph DataLayer["Server-Only Data Access (lib/)"]
            Repo["lib/scenariosRepository.js"]
            DBHelper["lib/db.js (@neondatabase/serverless)"]
        end
    end

    Neon[("Neon PostgreSQL (scenarios table with JSONB)")]

    User <-->|"HTTPS Requests & Interactive UI"| Pages
    Pages -->|"Client-side selection & insights"| Comparison
    Pages -->|"POST /api/recommend"| APIs
    Pages -->|"POST /api/calculate-cost"| APIs
    Pages -->|"POST /api/simulate-elasticity"| APIs
    Pages -->|"GET / POST / PATCH / DELETE /api/scenarios"| APIs
    Pages -->|"GET /api/health"| APIs

    APIs --> Validation
    APIs --> RecEngine
    APIs --> CostCalc
    APIs --> Elasticity
    APIs --> Repo

    Config --> RecEngine
    Config --> CostCalc
    Config --> Elasticity

    Repo --> DBHelper
    APIs -->|"/api/health DB ping"| DBHelper
    DBHelper <-->|"Parameterized SQL over SSL (DATABASE_URL)"| Neon
```

---

## Logical Flow by Feature

1. **Workload Assessment & Recommendation (`/advisor` → `POST /api/recommend`)**
   - `WorkloadForm` sends workload inputs to `app/api/recommend/route.js`.
   - `lib/validation.js` validates required fields, numeric bounds, and `peakRps >= avgRps`.
   - `lib/recommendationEngine.js` applies deterministic rules (`S1`–`S3` for Service Model, `D1`–`D4` for Deployment Model) and returns the recommendation, reasons, and advantages.

2. **Monthly Cost Comparison (`/advisor` → `POST /api/calculate-cost`)**
   - `app/api/calculate-cost/route.js` validates inputs and calls `calculateMonthlyCosts()` in `lib/costCalculator.js`.
   - `lib/costCalculator.js` reads rates and 70% target utilisation from `lib/config.js`, sizes IaaS/PaaS using peak RPS, computes all 5 monthly options (marking storage/outbound transfer as `"Not included – rate not specified"`), and returns data rendered by `CostComparisonSection` using Recharts.

3. **24-Hour Elasticity Simulation (`/elasticity` → `POST /api/simulate-elasticity`)**
   - `ElasticitySimulator` sends `hostingType` (`IaaS` or `PaaS`) and 24 hourly RPS values to `app/api/simulate-elasticity/route.js`.
   - `lib/elasticitySimulator.js` computes hourly required instances, simulates actual provisioned instances with a 1-hour scaling delay, detects SLA breach hours, and computes fixed vs autoscaling costs, savings, utilization, and over-provisioning.

4. **Scenario Management (`/scenarios`, `/scenarios/[id]` → `/api/scenarios/*`)**
   - `app/api/scenarios/route.js` and `app/api/scenarios/[id]/route.js` validate payloads (`lib/scenarioValidation.js`) and delegate to `lib/scenariosRepository.js`.
   - `lib/db.js` connects to **Neon PostgreSQL** via `@neondatabase/serverless` using the server-side `DATABASE_URL` environment variable, runs idempotent table creation (`lib/migrations/001_create_scenarios.sql`), and executes parameterized SQL queries.

5. **Side-by-Side Scenario Comparison (`/compare`)**
   - `ScenarioComparison` fetches saved summaries from `GET /api/scenarios` and full details for 2–4 selected UUIDs from `GET /api/scenarios/[id]`.
   - `lib/scenarioComparison.js` normalizes records safely (handling missing cost/elasticity data without inventing values) and generates tie-aware `ComparisonInsights` and the `ComparisonTable` matrix dynamically in the browser without storing duplicate comparison rows.

6. **Health & Readiness (`/api/health`)**
   - `app/api/health/route.js` returns application metadata (`problem`, `roll_no`, `commit`), central parameters from `lib/config.js`, and a non-sensitive Neon PostgreSQL connectivity check via `checkDatabaseHealth()`.
