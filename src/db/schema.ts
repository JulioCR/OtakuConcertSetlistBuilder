import {
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const franchises = sqliteTable("franchises", {
  id: text("id").primaryKey(),
  nameJp: text("name_jp").notNull(),
  nameEn: text("name_en").notNull(),
});

export const units = sqliteTable("units", {
  id: text("id").primaryKey(),
  franchiseId: text("franchise_id").references(() => franchises.id),
  parentId: text("parent_id"),
  unitType: text("unit_type").notNull(), // 'group' | 'sub_unit' | 'solo_artist' | 'special_unit' | 'all_star'
  nameJp: text("name_jp").notNull(),
  nameEn: text("name_en").notNull(),
  colorHex: text("color_hex").notNull().default("#ec4899"),
  aliases: text("aliases", { mode: "json" }).$type<string[]>().notNull().default([]),
});

export const members = sqliteTable("members", {
  id: text("id").primaryKey(),
  franchiseId: text("franchise_id").references(() => franchises.id),
  characterJp: text("character_jp"),
  characterEn: text("character_en"),
  castJp: text("cast_jp").notNull(),
  castEn: text("cast_en").notNull(),
  colorHex: text("color_hex").notNull().default("#f472b6"),
});

export const unitMemberships = sqliteTable(
  "unit_memberships",
  {
    unitId: text("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.unitId, table.memberId] })],
);

export const songs = sqliteTable("songs", {
  id: text("id").primaryKey(),
  franchiseId: text("franchise_id").references(() => franchises.id),
  titleJp: text("title_jp").notNull(),
  titleRomaji: text("title_romaji"),
  titleEn: text("title_en"),
  aliases: text("aliases", { mode: "json" }).$type<string[]>().notNull().default([]),
  normalizedSearch: text("normalized_search").notNull(),
  category: text("category").notNull(), // 'anime_op' | 'anime_ed' | 'anime_insert' | 'movie' | 'unit' | 'solo' | 'theme' | 'single' | 'cover'
  animeTitleJp: text("anime_title_jp"),
  animeTitleEn: text("anime_title_en"),
  releaseDate: text("release_date"),
  durationSec: integer("duration_sec"),
  spotifyId: text("spotify_id"),
  youtubeId: text("youtube_id"),
});

export const songUnits = sqliteTable(
  "song_units",
  {
    songId: text("song_id")
      .notNull()
      .references(() => songs.id, { onDelete: "cascade" }),
    unitId: text("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("primary"),
  },
  (table) => [primaryKey({ columns: [table.songId, table.unitId] })],
);

export const songMembers = sqliteTable(
  "song_members",
  {
    songId: text("song_id")
      .notNull()
      .references(() => songs.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.songId, table.memberId] })],
);

export const events = sqliteTable("events", {
  id: text("id").primaryKey(),
  franchiseId: text("franchise_id").references(() => franchises.id),
  relatedEventId: text("related_event_id"),
  titleJp: text("title_jp").notNull(),
  titleEn: text("title_en").notNull(),
  subtitleJp: text("subtitle_jp"),
  subtitleEn: text("subtitle_en"),
  venueJp: text("venue_jp").notNull(),
  venueEn: text("venue_en").notNull(),
  timezone: text("timezone").notNull().default("Asia/Tokyo"),
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(true),
});

export const eventDays = sqliteTable("event_days", {
  id: text("id").primaryKey(),
  eventId: text("event_id")
    .notNull()
    .references(() => events.id, { onDelete: "cascade" }),
  dayNumber: integer("day_number").notNull(),
  eventDate: text("event_date").notNull(),
  doorsAt: text("doors_at"),
  startsAt: text("starts_at"),
  labelJp: text("label_jp").notNull(),
  labelEn: text("label_en").notNull(),
});

export const eventDayUnits = sqliteTable(
  "event_day_units",
  {
    eventDayId: text("event_day_id")
      .notNull()
      .references(() => eventDays.id, { onDelete: "cascade" }),
    unitId: text("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    billingOrder: integer("billing_order").notNull().default(0),
    noteJp: text("note_jp"),
    noteEn: text("note_en"),
  },
  (table) => [primaryKey({ columns: [table.eventDayId, table.unitId] })],
);

export const eventDayMembers = sqliteTable(
  "event_day_members",
  {
    eventDayId: text("event_day_id")
      .notNull()
      .references(() => eventDays.id, { onDelete: "cascade" }),
    unitId: text("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    appearanceRole: text("appearance_role").notNull().default("performer"), // 'performer' | 'support'
  },
  (table) => [
    primaryKey({
      columns: [table.eventDayId, table.unitId, table.memberId],
    }),
  ],
);

export const setlists = sqliteTable("setlists", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  eventDayId: text("event_day_id")
    .notNull()
    .references(() => eventDays.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull().default("Anonymous Fan"),
  editSecretHash: text("edit_secret_hash"),
  kind: text("kind").notNull().default("fantasy"), // 'fantasy' | 'official_actual'
  title: text("title").notNull(),
  description: text("description"),
  isPublic: integer("is_public", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const setlistItems = sqliteTable("setlist_items", {
  id: text("id").primaryKey(),
  setlistId: text("setlist_id")
    .notNull()
    .references(() => setlists.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  itemType: text("item_type").notNull(), // 'song' | 'encore_break' | 'double_encore' | 'mc' | 'medley'
  songId: text("song_id").references(() => songs.id, { onDelete: "set null" }),
  customTitle: text("custom_title"),
  overrideUnitIds: text("override_unit_ids", { mode: "json" }).$type<string[] | null>(),
  overrideLabel: text("override_label"),
  note: text("note"),
});
