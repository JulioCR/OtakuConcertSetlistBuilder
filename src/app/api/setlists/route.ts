import { NextResponse } from "next/server";
import { createSetlist, getPublicSetlists } from "@/lib/queries";
import type { SetlistItemInput } from "@/lib/types";

const VALID_ITEM_TYPES = new Set([
  "song",
  "encore_break",
  "double_encore",
  "mc",
  "medley",
]);

function isValidItems(items: unknown): items is SetlistItemInput[] {
  if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
    return false;
  }
  return items.every(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      "itemType" in item &&
      typeof item.itemType === "string" &&
      VALID_ITEM_TYPES.has(item.itemType),
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId") ?? undefined;
  const setlists = getPublicSetlists(eventId);
  return NextResponse.json({ setlists });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  if (typeof payload.eventDayId !== "string" || !payload.eventDayId) {
    return NextResponse.json({ error: "eventDayId is required" }, { status: 400 });
  }
  if (typeof payload.title !== "string" || !payload.title.trim()) {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }
  if (!isValidItems(payload.items)) {
    return NextResponse.json(
      { error: "At least one valid setlist item is required" },
      { status: 400 },
    );
  }

  const result = createSetlist({
    eventDayId: payload.eventDayId,
    title: payload.title,
    authorName:
      typeof payload.authorName === "string" ? payload.authorName : undefined,
    description:
      typeof payload.description === "string" ? payload.description : undefined,
    isPublic: typeof payload.isPublic === "boolean" ? payload.isPublic : true,
    items: payload.items,
  });

  return NextResponse.json(result, { status: 201 });
}
