import { NextResponse } from "next/server";
import { validateWorkloadInput } from "@/lib/validation";
import {
  DECISION_RULES_GUIDE,
  recommendCloudArchitecture,
} from "@/lib/recommendationEngine";

/**
 * GET /api/recommend
 * Returns the transparent decision rules used by the CloudWise recommendation engine.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      engineType: DECISION_RULES_GUIDE.engineType,
      rulesGuide: DECISION_RULES_GUIDE,
    },
    { status: 200 }
  );
}

/**
 * POST /api/recommend
 * Validates workload inputs and returns a rule-based service & deployment recommendation.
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

  const validation = validateWorkloadInput(body);
  if (!validation.valid) {
    return NextResponse.json(
      {
        error: "Validation failed. Please fix the highlighted fields.",
        errors: validation.errors,
      },
      { status: 400 }
    );
  }

  const recommendation = recommendCloudArchitecture(validation.data);

  return NextResponse.json(
    {
      status: "ok",
      ...recommendation,
    },
    { status: 200 }
  );
}
