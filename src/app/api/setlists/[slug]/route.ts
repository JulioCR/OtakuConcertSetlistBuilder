import { NextResponse } from "next/server";
import { getSetlistBySlug, updateSetlist } from "@/lib/queries";
import type { SetlistItemInput } from "@/lib/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const setlist = getSetlistBySlug(slug);
  if (!setlist) {
    return NextResponse.json({ error: "Setlist not found" }, { status: 404 });
  }
  return NextResponse.json({ setlist });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  if (typeof payload.editSecret !== "string" || !payload.editSecret) {
    return NextResponse.json({ error: "editSecret is required" }, { status: 403 });
  }
  if (typeof payload.title !== "string" || !payload.title.trim()) {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }
  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return NextResponse.json({ error: "items must not be empty" }, { status: 400 });
  }

  const result = updateSetlist({
    slug,
    editSecret: payload.editSecret,
    title: payload.title,
    authorName:
      typeof payload.authorName === "string" ? payload.authorName : undefined,
    description:
      typeof payload.description === "string" ? payload.description : undefined,
    isPublic: typeof payload.isPublic === "boolean" ? payload.isPublic : true,
    items: payload.items as SetlistItemInput[],
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ setlist: result.setlist });
}
