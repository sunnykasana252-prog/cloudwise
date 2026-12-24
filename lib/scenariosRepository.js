/**
 * Scenario Data Access Layer (Phase 5)
 * ------------------------------------
 * Keeps all SQL queries parameterized, server-side, and separated from route handlers.
 */

import { ensureScenariosSchema, query } from "@/lib/db";

function mapSummaryRow(row) {
  return {
    id: row.id,
    scenarioName: row.scenario_name,
    workloadName: row.workload_name,
    hostingType: row.hosting_type,
    deploymentType: row.deployment_type,
    hasCostData: Boolean(row.has_cost_data),
    hasElasticityData: Boolean(row.has_elasticity_data),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDetailRow(row) {
  return {
    id: row.id,
    scenarioName: row.scenario_name,
    workloadName: row.workload_name,
    hostingType: row.hosting_type,
    deploymentType: row.deployment_type,
    workloadData: row.workload_data,
    recommendationData: row.recommendation_data,
    costData: row.cost_data ?? null,
    elasticityData: row.elasticity_data ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createScenario(data) {
  await ensureScenariosSchema();

  const rows = await query(
    `
      INSERT INTO scenarios (
        scenario_name,
        workload_name,
        hosting_type,
        deployment_type,
        workload_data,
        recommendation_data,
        cost_data,
        elasticity_data
      )
      VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb)
      RETURNING *
    `,
    [
      data.scenarioName,
      data.workloadName,
      data.hostingType,
      data.deploymentType,
      JSON.stringify(data.workloadData),
      JSON.stringify(data.recommendationData),
      data.costData ? JSON.stringify(data.costData) : null,
      data.elasticityData ? JSON.stringify(data.elasticityData) : null,
    ]
  );

  return mapDetailRow(rows[0]);
}

export async function listScenarios({ limit = 20, offset = 0 } = {}) {
  await ensureScenariosSchema();

  const safeLimit = Math.min(Math.max(1, Number(limit) || 20), 50);
  const safeOffset = Math.max(0, Number(offset) || 0);

  const rows = await query(
    `
      SELECT
        id,
        scenario_name,
        workload_name,
        hosting_type,
        deployment_type,
        (cost_data IS NOT NULL) AS has_cost_data,
        (elasticity_data IS NOT NULL) AS has_elasticity_data,
        created_at,
        updated_at
      FROM scenarios
      ORDER BY updated_at DESC, created_at DESC
      LIMIT $1 OFFSET $2
    `,
    [safeLimit, safeOffset]
  );

  return {
    scenarios: rows.map(mapSummaryRow),
    pagination: {
      limit: safeLimit,
      offset: safeOffset,
      count: rows.length,
    },
  };
}

export async function getScenarioById(id) {
  await ensureScenariosSchema();

  const rows = await query(
    `
      SELECT *
      FROM scenarios
      WHERE id = $1
      LIMIT 1
    `,
    [id]
  );

  if (rows.length === 0) {
    return null;
  }

  return mapDetailRow(rows[0]);
}

export async function updateScenario(id, updates) {
  await ensureScenariosSchema();

  const setClauses = [];
  const params = [];
  let paramIndex = 1;

  if ("scenarioName" in updates) {
    setClauses.push(`scenario_name = $${paramIndex}`);
    params.push(updates.scenarioName);
    paramIndex += 1;
  }

  if ("costData" in updates) {
    setClauses.push(`cost_data = $${paramIndex}::jsonb`);
    params.push(updates.costData ? JSON.stringify(updates.costData) : null);
    paramIndex += 1;
  }

  if ("elasticityData" in updates) {
    setClauses.push(`elasticity_data = $${paramIndex}::jsonb`);
    params.push(
      updates.elasticityData ? JSON.stringify(updates.elasticityData) : null
    );
    paramIndex += 1;
  }

  setClauses.push("updated_at = NOW()");
  params.push(id);

  const rows = await query(
    `
      UPDATE scenarios
      SET ${setClauses.join(", ")}
      WHERE id = $${paramIndex}
      RETURNING *
    `,
    params
  );

  if (rows.length === 0) {
    return null;
  }

  return mapDetailRow(rows[0]);
}

export async function deleteScenario(id) {
  await ensureScenariosSchema();

  const rows = await query(
    `
      DELETE FROM scenarios
      WHERE id = $1
      RETURNING id
    `,
    [id]
  );

  return rows.length > 0;
}
