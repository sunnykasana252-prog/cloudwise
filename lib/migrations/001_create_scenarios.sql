-- CloudWise Phase 5 Migration: Saved Scenarios Table
-- Idempotent: safe to run multiple times without destroying existing data.

CREATE TABLE IF NOT EXISTS scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario_name VARCHAR(120) NOT NULL,
  workload_name VARCHAR(120) NOT NULL,
  hosting_type VARCHAR(30) NOT NULL,
  deployment_type VARCHAR(30) NOT NULL,
  workload_data JSONB NOT NULL,
  recommendation_data JSONB NOT NULL,
  cost_data JSONB NULL,
  elasticity_data JSONB NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_updated_at
  ON scenarios (updated_at DESC, created_at DESC);
