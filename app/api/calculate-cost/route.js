import { NextResponse } from "next/server";
import { validateWorkloadInput } from "@/lib/validation";
import { calculateMonthlyCosts } from "@/lib/costCalculator";

/**
 * POST /api/calculate-cost
 * Validates incoming workload parameters and calculates comparable monthly
 * costs for On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise.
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
        error: "Validation failed. Please fix the highlighted workload fields.",
        errors: validation.errors,
      },
      { status: 400 }
    );
  }

  const costComparison = calculateMonthlyCosts(validation.data);

  return NextResponse.json(
    {
      status: "ok",
      ...costComparison,
    },
    { status: 200 }
  );
}
