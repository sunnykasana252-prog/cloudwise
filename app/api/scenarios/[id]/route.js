import { NextResponse } from "next/server";
import { DatabaseError } from "@/lib/db";
import {
  deleteScenario,
  getScenarioById,
  updateScenario,
} from "@/lib/scenariosRepository";
import {
  isValidUuid,
  parseBoundedJsonBody,
  validatePatchScenarioPayload,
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
      error: "Unexpected server error while accessing scenario.",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}

/**
 * GET /api/scenarios/[id]
 * Retrieves full details for a single saved scenario by UUID.
 */
export async function GET(_request, { params }) {
  const { id } = await params;

  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid scenario ID format. Expected a valid UUID." },
      { status: 400 }
    );
  }

  try {
    const scenario = await getScenarioById(id.trim());
    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        status: "ok",
        scenario,
      },
      { status: 200 }
    );
  } catch (err) {
    return handleDatabaseError(err);
  }
}

/**
 * PATCH /api/scenarios/[id]
 * Updates allowed fields (scenarioName, costData, elasticityData) for a scenario.
 */
export async function PATCH(request, { params }) {
  const { id } = await params;

  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid scenario ID format. Expected a valid UUID." },
      { status: 400 }
    );
  }

  const parsedBody = await parseBoundedJsonBody(request);
  if (parsedBody.error) {
    return NextResponse.json(
      { error: parsedBody.error },
      { status: parsedBody.status }
    );
  }

  const validation = validatePatchScenarioPayload(parsedBody.data);
  if (!validation.valid) {
    return NextResponse.json(
      {
        error: "Update validation failed.",
        errors: validation.errors,
      },
      { status: 400 }
    );
  }

  try {
    const scenario = await updateScenario(id.trim(), validation.data);
    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        status: "ok",
        scenario,
      },
      { status: 200 }
    );
  } catch (err) {
    return handleDatabaseError(err);
  }
}

/**
 * DELETE /api/scenarios/[id]
 * Deletes a single saved scenario by UUID.
 */
export async function DELETE(_request, { params }) {
  const { id } = await params;

  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid scenario ID format. Expected a valid UUID." },
      { status: 400 }
    );
  }

  try {
    const deleted = await deleteScenario(id.trim());
    if (!deleted) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        status: "ok",
        deletedId: id.trim(),
        message: "Scenario deleted successfully.",
      },
      { status: 200 }
    );
  } catch (err) {
    return handleDatabaseError(err);
  }
}
