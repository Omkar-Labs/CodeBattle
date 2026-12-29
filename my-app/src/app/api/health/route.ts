import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "CodeBattle API",
    timestamp: new Date().toISOString(),
  });
}
