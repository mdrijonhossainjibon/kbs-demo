import { NextResponse } from "next/server";
import { buildRound } from "@/lib/round";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(buildRound());
}