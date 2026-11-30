import { NextResponse } from "next/server";
import { getSongsForEventDay } from "@/lib/queries";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const eventDayId = searchParams.get("eventDayId");
  if (!eventDayId) {
    return NextResponse.json(
      { error: "eventDayId query parameter is required" },
      { status: 400 },
    );
  }

  const unitId = searchParams.get("unitId") ?? undefined;
  const category = searchParams.get("category") ?? undefined;
  const castFilter =
    searchParams.get("castFilter") === "full_cast" ? "full_cast" : "all";
  const q = searchParams.get("q") ?? undefined;

  const songs = getSongsForEventDay({
    eventDayId,
    unitId,
    category,
    castFilter,
    q,
  });

  return NextResponse.json({ songs });
}
