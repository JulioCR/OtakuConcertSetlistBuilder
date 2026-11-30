import crypto from "node:crypto";
import { desc, eq, inArray } from "drizzle-orm";
import { db, ensureSeeded } from "@/db";
import * as schema from "@/db/schema";
import { getSongCastStatus } from "./cast-availability";
import { matchesSearch } from "./search";
import type {
  DayLineupUnit,
  EventDaySummary,
  EventSummary,
  HydratedSetlistItem,
  PublicSetlistCard,
  SetlistDetail,
  SetlistItemInput,
  SetlistItemType,
  SongCatalogItem,
  UnitSummary,
} from "./types";

function hashSecret(secret: string): string {
  return crypto.createHash("sha256").update(secret).digest("hex");
}

function generateSlug(title: string): string {
  const base = title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  const suffix = crypto.randomBytes(3).toString("hex");
  return base ? `${base}-${suffix}` : suffix;
}

export function getFeaturedEvents(): EventSummary[] {
  ensureSeeded();
  const eventsRows = db
    .select()
    .from(schema.events)
    .where(eq(schema.events.isFeatured, true))
    .all();

  return eventsRows
    .map((event) => getEventDetail(event.id))
    .filter((e): e is EventSummary => e !== null);
}

export function getEventDetail(eventId: string): EventSummary | null {
  ensureSeeded();
  const event = db
    .select()
    .from(schema.events)
    .where(eq(schema.events.id, eventId))
    .get();

  if (!event) return null;

  const days = db
    .select()
    .from(schema.eventDays)
    .where(eq(schema.eventDays.eventId, eventId))
    .all()
    .sort((a, b) => a.dayNumber - b.dayNumber);

  const allUnits = db.select().from(schema.units).all();
  const unitMap = new Map(allUnits.map((u) => [u.id, u]));

  const allMembers = db.select().from(schema.members).all();
  const memberMap = new Map(allMembers.map((m) => [m.id, m]));

  const enrichedDays: EventDaySummary[] = days.map((day) => {
    const dayUnits = db
      .select()
      .from(schema.eventDayUnits)
      .where(eq(schema.eventDayUnits.eventDayId, day.id))
      .all()
      .sort((a, b) => a.billingOrder - b.billingOrder);

    const dayMembers = db
      .select()
      .from(schema.eventDayMembers)
      .where(eq(schema.eventDayMembers.eventDayId, day.id))
      .all();

    const membersByUnit = new Map<
      string,
      Array<{
        id: string;
        characterJp: string | null;
        characterEn: string | null;
        castJp: string;
        castEn: string;
        colorHex: string;
        appearanceRole: string;
      }>
    >();

    for (const dm of dayMembers) {
      const m = memberMap.get(dm.memberId);
      if (!m) continue;
      const list = membersByUnit.get(dm.unitId) ?? [];
      list.push({
        id: m.id,
        characterJp: m.characterJp,
        characterEn: m.characterEn,
        castJp: m.castJp,
        castEn: m.castEn,
        colorHex: m.colorHex,
        appearanceRole: dm.appearanceRole,
      });
      membersByUnit.set(dm.unitId, list);
    }

    const lineup: DayLineupUnit[] = [];
    for (const du of dayUnits) {
      const u = unitMap.get(du.unitId);
      if (!u) continue;
      lineup.push({
        id: u.id,
        parentId: u.parentId,
        unitType: u.unitType,
        nameJp: u.nameJp,
        nameEn: u.nameEn,
        colorHex: u.colorHex,
        billingOrder: du.billingOrder,
        noteJp: du.noteJp,
        noteEn: du.noteEn,
        members: membersByUnit.get(u.id) ?? [],
      });
    }

    return {
      id: day.id,
      eventId: day.eventId,
      dayNumber: day.dayNumber,
      eventDate: day.eventDate,
      doorsAt: day.doorsAt,
      startsAt: day.startsAt,
      labelJp: day.labelJp,
      labelEn: day.labelEn,
      lineup,
    };
  });

  return {
    id: event.id,
    franchiseId: event.franchiseId,
    relatedEventId: event.relatedEventId,
    titleJp: event.titleJp,
    titleEn: event.titleEn,
    subtitleJp: event.subtitleJp,
    subtitleEn: event.subtitleEn,
    venueJp: event.venueJp,
    venueEn: event.venueEn,
    timezone: event.timezone,
    days: enrichedDays,
  };
}

export function getAllUnitsForEvent(eventId: string): UnitSummary[] {
  ensureSeeded();
  const event = db
    .select()
    .from(schema.events)
    .where(eq(schema.events.id, eventId))
    .get();
  if (!event) return [];

  const rows = event.franchiseId
    ? db
        .select()
        .from(schema.units)
        .where(eq(schema.units.franchiseId, event.franchiseId))
        .all()
    : db.select().from(schema.units).all();

  return rows.map((u) => ({
    id: u.id,
    parentId: u.parentId,
    unitType: u.unitType,
    nameJp: u.nameJp,
    nameEn: u.nameEn,
    colorHex: u.colorHex,
  }));
}

function getRelatedEventPlayedSongIds(relatedEventId: string | null): Set<string> {
  if (!relatedEventId) return new Set();
  const relatedDays = db
    .select()
    .from(schema.eventDays)
    .where(eq(schema.eventDays.eventId, relatedEventId))
    .all();

  if (relatedDays.length === 0) return new Set();
  const dayIds = relatedDays.map((d) => d.id);

  const refSetlists = db
    .select()
    .from(schema.setlists)
    .where(inArray(schema.setlists.eventDayId, dayIds))
    .all()
    .filter((s) => s.kind === "official_actual");

  if (refSetlists.length === 0) return new Set();

  const items = db
    .select()
    .from(schema.setlistItems)
    .where(
      inArray(
        schema.setlistItems.setlistId,
        refSetlists.map((s) => s.id),
      ),
    )
    .all();

  return new Set(
    items.map((item) => item.songId).filter((id): id is string => Boolean(id)),
  );
}

export function getSongsForEventDay(params: {
  eventDayId: string;
  unitId?: string;
  category?: string;
  castFilter?: "all" | "full_cast";
  q?: string;
}): SongCatalogItem[] {
  ensureSeeded();
  const day = db
    .select()
    .from(schema.eventDays)
    .where(eq(schema.eventDays.id, params.eventDayId))
    .get();

  if (!day) return [];

  const event = db
    .select()
    .from(schema.events)
    .where(eq(schema.events.id, day.eventId))
    .get();

  const playedInRelated = getRelatedEventPlayedSongIds(
    event?.relatedEventId ?? null,
  );

  const dayUnits = db
    .select()
    .from(schema.eventDayUnits)
    .where(eq(schema.eventDayUnits.eventDayId, day.id))
    .all();
  const dayUnitIds = new Set(dayUnits.map((u) => u.unitId));

  const allUnits = db.select().from(schema.units).all();
  const unitMap = new Map(allUnits.map((u) => [u.id, u]));

  // Include sub-units of participating groups as eligible lineup units
  for (const unit of allUnits) {
    if (unit.parentId && dayUnitIds.has(unit.parentId)) {
      dayUnitIds.add(unit.id);
    }
  }

  const dayMembers = db
    .select()
    .from(schema.eventDayMembers)
    .where(eq(schema.eventDayMembers.eventDayId, day.id))
    .all();
  const dayMemberIds = new Set(dayMembers.map((m) => m.memberId));

  const songsRows = event?.franchiseId
    ? db
        .select()
        .from(schema.songs)
        .where(eq(schema.songs.franchiseId, event.franchiseId))
        .all()
    : db.select().from(schema.songs).all();

  const allSongUnits = db.select().from(schema.songUnits).all();
  const songUnitsMap = new Map<string, string[]>();
  for (const su of allSongUnits) {
    const arr = songUnitsMap.get(su.songId) ?? [];
    arr.push(su.unitId);
    songUnitsMap.set(su.songId, arr);
  }

  const allSongMembers = db.select().from(schema.songMembers).all();
  const songMembersMap = new Map<string, string[]>();
  for (const sm of allSongMembers) {
    const arr = songMembersMap.get(sm.songId) ?? [];
    arr.push(sm.memberId);
    songMembersMap.set(sm.songId, arr);
  }

  // If filtering by a parent group (e.g. 'hasunosora'), also match its sub-units
  const targetUnitIds = new Set<string>();
  if (params.unitId && params.unitId !== "all") {
    targetUnitIds.add(params.unitId);
    for (const u of allUnits) {
      if (u.parentId === params.unitId) {
        targetUnitIds.add(u.id);
      }
    }
  }

  const results: SongCatalogItem[] = [];

  for (const song of songsRows) {
    const sUnitIds = songUnitsMap.get(song.id) ?? [];
    const sMemberIds = songMembersMap.get(song.id) ?? [];

    if (targetUnitIds.size > 0) {
      const matchesUnit = sUnitIds.some((id) => targetUnitIds.has(id));
      if (!matchesUnit) continue;
    }

    if (params.category && params.category !== "all") {
      if (song.category !== params.category) continue;
    }

    if (params.q && !matchesSearch(song.normalizedSearch, params.q)) {
      continue;
    }

    const cast = getSongCastStatus({
      songMemberIds: sMemberIds,
      dayMemberIds,
      songUnitIds: sUnitIds,
      dayUnitIds,
    });

    if (params.castFilter === "full_cast") {
      if (cast.status !== "full_cast" && cast.status !== "unit_only") {
        continue;
      }
    }

    const units: UnitSummary[] = [];
    for (const uid of sUnitIds) {
      const u = unitMap.get(uid);
      if (u) {
        units.push({
          id: u.id,
          parentId: u.parentId,
          unitType: u.unitType,
          nameJp: u.nameJp,
          nameEn: u.nameEn,
          colorHex: u.colorHex,
        });
      }
    }

    results.push({
      id: song.id,
      titleJp: song.titleJp,
      titleRomaji: song.titleRomaji,
      titleEn: song.titleEn,
      aliases: song.aliases,
      category: song.category,
      animeTitleJp: song.animeTitleJp,
      animeTitleEn: song.animeTitleEn,
      releaseDate: song.releaseDate,
      durationSec: song.durationSec,
      units,
      memberCount: sMemberIds.length,
      castStatus: cast.status,
      presentMemberCount: cast.presentCount,
      totalMemberCount: cast.totalCount,
      playedInRelatedEvent: playedInRelated.has(song.id),
    });
  }

  return results;
}

export function getPublicSetlists(eventId?: string): PublicSetlistCard[] {
  ensureSeeded();
  const rows = db
    .select()
    .from(schema.setlists)
    .where(eq(schema.setlists.isPublic, true))
    .orderBy(desc(schema.setlists.updatedAt))
    .all()
    .filter((s) => s.kind === "fantasy");

  const days = db.select().from(schema.eventDays).all();
  const dayMap = new Map(days.map((d) => [d.id, d]));

  const events = db.select().from(schema.events).all();
  const eventMap = new Map(events.map((e) => [e.id, e]));

  const allItems = db.select().from(schema.setlistItems).all();
  const songCounts = new Map<string, number>();
  for (const item of allItems) {
    if (item.itemType === "song") {
      songCounts.set(item.setlistId, (songCounts.get(item.setlistId) ?? 0) + 1);
    }
  }

  const cards: PublicSetlistCard[] = [];
  for (const s of rows) {
    const day = dayMap.get(s.eventDayId);
    if (!day) continue;
    if (eventId && day.eventId !== eventId) continue;
    const event = eventMap.get(day.eventId);
    if (!event) continue;

    cards.push({
      id: s.id,
      slug: s.slug,
      title: s.title,
      authorName: s.authorName,
      description: s.description,
      eventId: event.id,
      eventTitleJp: event.titleJp,
      eventTitleEn: event.titleEn,
      dayNumber: day.dayNumber,
      dayLabelJp: day.labelJp,
      dayLabelEn: day.labelEn,
      songCount: songCounts.get(s.id) ?? 0,
      updatedAt: s.updatedAt.getTime(),
    });
  }

  return cards;
}

export function getSetlistBySlug(slug: string): SetlistDetail | null {
  ensureSeeded();
  const setlist = db
    .select()
    .from(schema.setlists)
    .where(eq(schema.setlists.slug, slug))
    .get();

  if (!setlist) return null;

  const day = db
    .select()
    .from(schema.eventDays)
    .where(eq(schema.eventDays.id, setlist.eventDayId))
    .get();
  if (!day) return null;

  const event = db
    .select()
    .from(schema.events)
    .where(eq(schema.events.id, day.eventId))
    .get();
  if (!event) return null;

  const rawItems = db
    .select()
    .from(schema.setlistItems)
    .where(eq(schema.setlistItems.setlistId, setlist.id))
    .all()
    .sort((a, b) => a.position - b.position);

  const allUnits = db.select().from(schema.units).all();
  const unitMap = new Map<string, UnitSummary>(
    allUnits.map((u) => [
      u.id,
      {
        id: u.id,
        parentId: u.parentId,
        unitType: u.unitType,
        nameJp: u.nameJp,
        nameEn: u.nameEn,
        colorHex: u.colorHex,
      },
    ]),
  );

  const songIds = rawItems
    .map((item) => item.songId)
    .filter((id): id is string => Boolean(id));

  const songMap = new Map<string, typeof schema.songs.$inferSelect>();
  const songUnitMap = new Map<string, UnitSummary[]>();

  if (songIds.length > 0) {
    const songRows = db
      .select()
      .from(schema.songs)
      .where(inArray(schema.songs.id, songIds))
      .all();
    for (const sr of songRows) songMap.set(sr.id, sr);

    const suRows = db
      .select()
      .from(schema.songUnits)
      .where(inArray(schema.songUnits.songId, songIds))
      .all();
    for (const su of suRows) {
      const unit = unitMap.get(su.unitId);
      if (!unit) continue;
      const list = songUnitMap.get(su.songId) ?? [];
      list.push(unit);
      songUnitMap.set(su.songId, list);
    }
  }

  const items: HydratedSetlistItem[] = rawItems.map((item) => {
    const songRow = item.songId ? songMap.get(item.songId) : undefined;
    const overrideUnits = (item.overrideUnitIds ?? [])
      .map((id) => unitMap.get(id))
      .filter((u): u is UnitSummary => Boolean(u));

    return {
      id: item.id,
      position: item.position,
      itemType: item.itemType as SetlistItemType,
      songId: item.songId,
      customTitle: item.customTitle,
      overrideUnitIds: item.overrideUnitIds,
      overrideLabel: item.overrideLabel,
      note: item.note,
      song: songRow
        ? {
            id: songRow.id,
            titleJp: songRow.titleJp,
            titleRomaji: songRow.titleRomaji,
            titleEn: songRow.titleEn,
            category: songRow.category,
            durationSec: songRow.durationSec,
            units: songUnitMap.get(songRow.id) ?? [],
          }
        : null,
      overrideUnits,
    };
  });

  return {
    id: setlist.id,
    slug: setlist.slug,
    eventDayId: setlist.eventDayId,
    authorName: setlist.authorName,
    kind: setlist.kind,
    title: setlist.title,
    description: setlist.description,
    isPublic: setlist.isPublic,
    createdAt: setlist.createdAt.getTime(),
    updatedAt: setlist.updatedAt.getTime(),
    event: {
      id: event.id,
      titleJp: event.titleJp,
      titleEn: event.titleEn,
      venueJp: event.venueJp,
      venueEn: event.venueEn,
    },
    eventDay: {
      id: day.id,
      dayNumber: day.dayNumber,
      eventDate: day.eventDate,
      labelJp: day.labelJp,
      labelEn: day.labelEn,
    },
    items,
  };
}

export function createSetlist(input: {
  eventDayId: string;
  title: string;
  authorName?: string;
  description?: string;
  isPublic?: boolean;
  items: SetlistItemInput[];
}): { setlist: SetlistDetail; editSecret: string } {
  ensureSeeded();
  const id = crypto.randomUUID();
  const slug = generateSlug(input.title);
  const editSecret = crypto.randomBytes(16).toString("hex");
  const editSecretHash = hashSecret(editSecret);
  const now = new Date();

  db.transaction((tx) => {
    tx.insert(schema.setlists)
      .values({
        id,
        slug,
        eventDayId: input.eventDayId,
        authorName: input.authorName?.trim() || "Anonymous Fan",
        editSecretHash,
        kind: "fantasy",
        title: input.title.trim() || "Untitled Fantasy Setlist",
        description: input.description?.trim() || null,
        isPublic: input.isPublic ?? true,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    input.items.forEach((item, index) => {
      tx.insert(schema.setlistItems)
        .values({
          id: crypto.randomUUID(),
          setlistId: id,
          position: index,
          itemType: item.itemType,
          songId: item.songId ?? null,
          customTitle: item.customTitle?.trim() || null,
          overrideUnitIds: item.overrideUnitIds ?? null,
          overrideLabel: item.overrideLabel?.trim() || null,
          note: item.note?.trim() || null,
        })
        .run();
    });
  });

  const created = getSetlistBySlug(slug);
  if (!created) {
    throw new Error("Failed to load newly created setlist");
  }
  return { setlist: created, editSecret };
}

export function updateSetlist(params: {
  slug: string;
  editSecret: string;
  title: string;
  authorName?: string;
  description?: string;
  isPublic?: boolean;
  items: SetlistItemInput[];
}): { ok: true; setlist: SetlistDetail } | { ok: false; status: 403 | 404; error: string } {
  ensureSeeded();
  const existing = db
    .select()
    .from(schema.setlists)
    .where(eq(schema.setlists.slug, params.slug))
    .get();

  if (!existing) {
    return { ok: false, status: 404, error: "Setlist not found" };
  }

  if (!existing.editSecretHash || hashSecret(params.editSecret) !== existing.editSecretHash) {
    return { ok: false, status: 403, error: "Invalid edit token" };
  }

  const now = new Date();

  db.transaction((tx) => {
    tx.update(schema.setlists)
      .set({
        title: params.title.trim() || existing.title,
        authorName: params.authorName?.trim() || existing.authorName,
        description: params.description?.trim() || null,
        isPublic: params.isPublic ?? existing.isPublic,
        updatedAt: now,
      })
      .where(eq(schema.setlists.id, existing.id))
      .run();

    tx.delete(schema.setlistItems)
      .where(eq(schema.setlistItems.setlistId, existing.id))
      .run();

    params.items.forEach((item, index) => {
      tx.insert(schema.setlistItems)
        .values({
          id: crypto.randomUUID(),
          setlistId: existing.id,
          position: index,
          itemType: item.itemType,
          songId: item.songId ?? null,
          customTitle: item.customTitle?.trim() || null,
          overrideUnitIds: item.overrideUnitIds ?? null,
          overrideLabel: item.overrideLabel?.trim() || null,
          note: item.note?.trim() || null,
        })
        .run();
    });
  });

  const updated = getSetlistBySlug(params.slug);
  if (!updated) {
    return { ok: false, status: 404, error: "Setlist not found after update" };
  }
  return { ok: true, setlist: updated };
}
