import { NextResponse } from "next/server";
import { getFeaturedEvents } from "@/lib/queries";

export async function GET() {
  const events = getFeaturedEvents();
  return NextResponse.json({ events });
}
