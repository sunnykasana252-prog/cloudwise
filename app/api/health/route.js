import { NextResponse } from "next/server";
import { APP_INFO, SYSTEM_PARAMETERS } from "@/lib/config";

/**
 * GET /api/health
 * Health-check endpoint used to verify that the Next.js backend,
 * central configuration, and environment variables are working properly.
 */
export async function GET() {
  const databaseConfigured = Boolean(
    process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0
  );
  const rollNo = process.env.HACKATHON_ROLL_NO?.trim() || "2500320101200";
  const commit =
    process.env.VERCEL_GIT_COMMIT_SHA?.trim() ||
    process.env.GIT_COMMIT_SHA?.trim() ||
    "not-available";

  return NextResponse.json(
    {
      status: "ok",
      service: "cloudwise",
      problem: "CloudWise",
      roll_no: rollNo,
      commit,
      version: APP_INFO.version,
      timestamp: new Date().toISOString(),
      environment:
        process.env.NEXT_PUBLIC_APP_ENV || process.env.NODE_ENV || "development",
      config: {
        loaded: true,
        targetUtilisation: SYSTEM_PARAMETERS.targetUtilisation,
        minInstances: SYSTEM_PARAMETERS.minInstances,
        scaleUpDelayHours: SYSTEM_PARAMETERS.scaleUpDelayHours,
        hoursPerMonth: SYSTEM_PARAMETERS.hoursPerMonth,
      },
      database: {
        configured: databaseConfigured,
        note: databaseConfigured
          ? "DATABASE_URL is set (connection verified in Phase 5)."
          : "DATABASE_URL not set yet (expected in Phase 1; required in Phase 5).",
      },
    },
    { status: 200 }
  );
}
