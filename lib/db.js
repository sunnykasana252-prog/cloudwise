/**
 * Server-Side Neon PostgreSQL Database Module for CloudWise (Phase 5)
 * -------------------------------------------------------------------
 * - Reads DATABASE_URL strictly on the server (never exposed to browser).
 * - Reuses the Neon serverless client across requests via globalThis.
 * - Executes parameterized SQL queries to prevent SQL injection.
 * - Initializes the `scenarios` table idempotently on first use.
 */

import { neon } from "@neondatabase/serverless";

export class DatabaseError extends Error {
  constructor(message, { code = "DATABASE_ERROR", statusCode = 500 } = {}) {
    super(message);
    this.name = "DatabaseError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

const CREATE_SCENARIOS_TABLE_SQL = `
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
`;

const CREATE_SCENARIOS_INDEX_SQL = `
  CREATE INDEX IF NOT EXISTS idx_scenarios_updated_at
    ON scenarios (updated_at DESC, created_at DESC);
`;

function getRawDatabaseUrl() {
  return typeof process.env.DATABASE_URL === "string"
    ? process.env.DATABASE_URL.trim()
    : "";
}

function isPlaceholderUrl(url) {
  return (
    !url ||
    url === "your_neon_postgresql_connection_string" ||
    url.includes("USER:PASSWORD@HOST")
  );
}

/**
 * Checks whether a non-placeholder DATABASE_URL environment variable is present.
 */
export function isDatabaseConfigured() {
  const url = getRawDatabaseUrl();
  return !isPlaceholderUrl(url);
}

function validateDatabaseUrlFormat(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new DatabaseError(
      "DATABASE_URL format is invalid. Expected a postgresql:// connection string.",
      { code: "INVALID_DATABASE_URL", statusCode: 503 }
    );
  }

  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    throw new DatabaseError(
      "DATABASE_URL must use the postgresql:// or postgres:// protocol.",
      { code: "INVALID_DATABASE_URL", statusCode: 503 }
    );
  }

  if (!parsed.hostname) {
    throw new DatabaseError(
      "DATABASE_URL is missing a database host.",
      { code: "INVALID_DATABASE_URL", statusCode: 503 }
    );
  }
}

/**
 * Returns a reused Neon serverless SQL client, or throws a clean DatabaseError
 * when DATABASE_URL is missing or malformed.
 */
export function getDbClient() {
  const url = getRawDatabaseUrl();
  if (isPlaceholderUrl(url)) {
    throw new DatabaseError(
      "Database is not configured. Set DATABASE_URL in your local .env.local file or Vercel environment variables.",
      { code: "DATABASE_NOT_CONFIGURED", statusCode: 503 }
    );
  }

  validateDatabaseUrlFormat(url);

  if (
    !globalThis.__cloudwiseNeonClient ||
    globalThis.__cloudwiseNeonUrl !== url
  ) {
    globalThis.__cloudwiseNeonClient = neon(url);
    globalThis.__cloudwiseNeonUrl = url;
    globalThis.__cloudwiseSchemaReady = false;
    globalThis.__cloudwiseSchemaPromise = null;
  }

  return globalThis.__cloudwiseNeonClient;
}

/**
 * Executes a parameterized SQL query against Neon PostgreSQL.
 *
 * @param {string} sqlText - Parameterized SQL statement ($1, $2, ...).
 * @param {Array} params - Bound parameter values.
 * @returns {Promise<Array>} Array of returned rows.
 */
export async function query(sqlText, params = []) {
  const client = getDbClient();
  try {
    const result = await client.query(sqlText, params);
    return Array.isArray(result) ? result : result?.rows || [];
  } catch (err) {
    if (err instanceof DatabaseError) {
      throw err;
    }
    throw new DatabaseError(
      "Database request failed. Please verify your Neon PostgreSQL connection and try again.",
      { code: "DATABASE_UNAVAILABLE", statusCode: 503 }
    );
  }
}

/**
 * Idempotently initializes the `scenarios` table and index if they do not exist.
 * Safe to call repeatedly; never drops or destroys existing records.
 */
export async function ensureScenariosSchema() {
  if (globalThis.__cloudwiseSchemaReady) {
    return;
  }

  if (!globalThis.__cloudwiseSchemaPromise) {
    globalThis.__cloudwiseSchemaPromise = (async () => {
      await query(CREATE_SCENARIOS_TABLE_SQL);
      await query(CREATE_SCENARIOS_INDEX_SQL);
      globalThis.__cloudwiseSchemaReady = true;
    })().catch((err) => {
      globalThis.__cloudwiseSchemaPromise = null;
      globalThis.__cloudwiseSchemaReady = false;
      throw err;
    });
  }

  return globalThis.__cloudwiseSchemaPromise;
}

/**
 * Runs a safe health check against Neon PostgreSQL without exposing secrets.
 */
export async function checkDatabaseHealth() {
  const rawUrl = getRawDatabaseUrl();

  if (isPlaceholderUrl(rawUrl)) {
    return {
      configured: false,
      connected: false,
      status: "not_configured",
      note: "DATABASE_URL is not configured yet. Add your Neon PostgreSQL connection string to .env.local to enable saved scenarios.",
    };
  }

  try {
    validateDatabaseUrlFormat(rawUrl);
  } catch (err) {
    return {
      configured: true,
      connected: false,
      status: "invalid_config",
      note: err.message,
    };
  }

  try {
    await query("SELECT 1 AS ok");
    return {
      configured: true,
      connected: true,
      status: "connected",
      note: "Connected to Neon PostgreSQL.",
    };
  } catch {
    return {
      configured: true,
      connected: false,
      status: "unavailable",
      note: "DATABASE_URL is set, but Neon PostgreSQL could not be reached.",
    };
  }
}
