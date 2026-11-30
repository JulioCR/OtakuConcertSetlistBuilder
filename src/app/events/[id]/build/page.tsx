import { notFound } from "next/navigation";
import { SetlistBuilder } from "@/components/setlist-builder";
import {
  getEventDetail,
  getSetlistBySlug,
  getSongsForEventDay,
} from "@/lib/queries";
import type { SongCatalogItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BuildSetlistPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ day?: string; edit?: string; fork?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  const event = getEventDetail(id);
  if (!event) {
    notFound();
  }

  const parsedDay = Number.parseInt(query.day ?? "1", 10);
  const initialDayNumber =
    event.days.some((d) => d.dayNumber === parsedDay) ? parsedDay : 1;

  const initialSongsByDay: Record<string, SongCatalogItem[]> = {};
  for (const day of event.days) {
    initialSongsByDay[day.id] = getSongsForEventDay({ eventDayId: day.id });
  }

  const editingSetlist = query.edit ? getSetlistBySlug(query.edit) : null;
  const forkFromSetlist = query.fork ? getSetlistBySlug(query.fork) : null;

  return (
    <SetlistBuilder
      event={event}
      initialDayNumber={initialDayNumber}
      initialSongsByDay={initialSongsByDay}
      editingSetlist={editingSetlist}
      forkFromSetlist={forkFromSetlist}
    />
  );
}
