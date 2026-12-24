import { NextResponse } from "next/server";
import {
  TRAFFIC_PRESETS,
  simulateElasticity,
  validateElasticityInput,
} from "@/lib/elasticitySimulator";

/**
 * GET /api/simulate-elasticity
 * Returns available traffic presets for the 24-hour simulator.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      presets: TRAFFIC_PRESETS,
    },
    { status: 200 }
  );
}

/**
 * POST /api/simulate-elasticity
 * Validates hostingType and 24 hourly traffic values, then runs the
 * deterministic 24-hour autoscaling and elasticity simulation.
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON request body.",
        errors: { _form: "Please send a valid JSON object." },
      },
      { status: 400 }
    );
  }

  const validation = validateElasticityInput(body);
  if (!validation.valid) {
    return NextResponse.json(
      {
        error: "Validation failed. Please check hosting type and 24-hour traffic values.",
        errors: validation.errors,
      },
      { status: 400 }
    );
  }

  const simulation = simulateElasticity(validation.data);

  return NextResponse.json(
    {
      status: "ok",
      ...simulation,
    },
    { status: 200 }
  );
}
