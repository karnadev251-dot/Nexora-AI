import { NextResponse } from "next/server";
import { services } from "@/lib/env";

export const dynamic = "force-dynamic";
export function GET() {
  return NextResponse.json({ status: "ok", configured: services });
}
