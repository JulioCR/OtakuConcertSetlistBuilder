import { NextResponse } from "next/server";
import { getAllUnitsForEvent, getEventDetail } from "@/lib/queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const event = getEventDetail(id);
  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }
  const units = getAllUnitsForEvent(id);
  return NextResponse.json({ event, units });
}
