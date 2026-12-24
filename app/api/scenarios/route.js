import { NextResponse } from "next/server";
import { DatabaseError } from "@/lib/db";
import {
  createScenario,
  listScenarios,
} from "@/lib/scenariosRepository";
import {
  parseBoundedJsonBody,
  validateCreateScenarioPayload,
} from "@/lib/scenarioValidation";

function handleDatabaseError(err) {
  if (err instanceof DatabaseError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.statusCode }
    );
  }
  return NextResponse.json(
    {
      error: "Unexpected server error while accessing scenarios.",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}

/**
 * GET /api/scenarios
 * Lists saved scenario summaries ordered by most recently updated/created.
 */
export async function GET(request) {
  const { searchParams } = request.nextUrl;
  const rawLimit = searchParams.get("limit");
  const rawOffset = searchParams.get("offset");

  const limit = rawLimit !== null ? Number(rawLimit) : 20;
  const offset = rawOffset !== null ? Number(rawOffset) : 0;

  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    return NextResponse.json(
      { error: "Query parameter 'limit' must be an integer between 1 and 50." },
      { status: 400 }
    );
  }

  if (!Number.isInteger(offset) || offset < 0) {
    return NextResponse.json(
      { error: "Query parameter 'offset' must be a non-negative integer." },
      { status: 400 }
    );
  }

  try {
    const result = await listScenarios({ limit, offset });
    return NextResponse.json(
      {
        status: "ok",
        ...result,
      },
      { status: 200 }
    );
  } catch (err) {
    return handleDatabaseError(err);
  }
}

/**
 * POST /api/scenarios
 * Validates and saves a scenario (workload + recommendation + optional cost/elasticity).
 */
export async function POST(request) {
  const parsedBody = await parseBoundedJsonBody(request);
  if (parsedBody.error) {
    return NextResponse.json(
      {
        error: parsedBody.error,
        errors: { _form: parsedBody.error },
      },
      { status: parsedBody.status }
    );
  }

  const validation = validateCreateScenarioPayload(parsedBody.data);
  if (!validation.valid) {
    return NextResponse.json(
      {
        error: "Scenario validation failed. Please check the required fields.",
        errors: validation.errors,
      },
      { status: 400 }
    );
  }

  try {
    const scenario = await createScenario(validation.data);
    return NextResponse.json(
      {
        status: "ok",
        id: scenario.id,
        scenario,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleDatabaseError(err);
  }
}
