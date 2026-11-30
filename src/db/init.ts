import type Database from "better-sqlite3";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS franchises (
  id TEXT PRIMARY KEY,
  name_jp TEXT NOT NULL,
  name_en TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS units (
  id TEXT PRIMARY KEY,
  franchise_id TEXT REFERENCES franchises(id),
  parent_id TEXT,
  unit_type TEXT NOT NULL,
  name_jp TEXT NOT NULL,
  name_en TEXT NOT NULL,
  color_hex TEXT NOT NULL DEFAULT '#ec4899',
  aliases TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  franchise_id TEXT REFERENCES franchises(id),
  character_jp TEXT,
  character_en TEXT,
  cast_jp TEXT NOT NULL,
  cast_en TEXT NOT NULL,
  color_hex TEXT NOT NULL DEFAULT '#f472b6'
);

CREATE TABLE IF NOT EXISTS unit_memberships (
  unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  PRIMARY KEY (unit_id, member_id)
);

CREATE TABLE IF NOT EXISTS songs (
  id TEXT PRIMARY KEY,
  franchise_id TEXT REFERENCES franchises(id),
  title_jp TEXT NOT NULL,
  title_romaji TEXT,
  title_en TEXT,
  aliases TEXT NOT NULL DEFAULT '[]',
  normalized_search TEXT NOT NULL,
  category TEXT NOT NULL,
  anime_title_jp TEXT,
  anime_title_en TEXT,
  release_date TEXT,
  duration_sec INTEGER,
  spotify_id TEXT,
  youtube_id TEXT
);

CREATE TABLE IF NOT EXISTS song_units (
  song_id TEXT NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'primary',
  PRIMARY KEY (song_id, unit_id)
);

CREATE TABLE IF NOT EXISTS song_members (
  song_id TEXT NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  PRIMARY KEY (song_id, member_id)
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  franchise_id TEXT REFERENCES franchises(id),
  related_event_id TEXT,
  title_jp TEXT NOT NULL,
  title_en TEXT NOT NULL,
  subtitle_jp TEXT,
  subtitle_en TEXT,
  venue_jp TEXT NOT NULL,
  venue_en TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Tokyo',
  is_featured INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS event_days (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  event_date TEXT NOT NULL,
  doors_at TEXT,
  starts_at TEXT,
  label_jp TEXT NOT NULL,
  label_en TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS event_day_units (
  event_day_id TEXT NOT NULL REFERENCES event_days(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  billing_order INTEGER NOT NULL DEFAULT 0,
  note_jp TEXT,
  note_en TEXT,
  PRIMARY KEY (event_day_id, unit_id)
);

CREATE TABLE IF NOT EXISTS event_day_members (
  event_day_id TEXT NOT NULL REFERENCES event_days(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  appearance_role TEXT NOT NULL DEFAULT 'performer',
  PRIMARY KEY (event_day_id, unit_id, member_id)
);

CREATE TABLE IF NOT EXISTS setlists (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  event_day_id TEXT NOT NULL REFERENCES event_days(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL DEFAULT 'Anonymous Fan',
  edit_secret_hash TEXT,
  kind TEXT NOT NULL DEFAULT 'fantasy',
  title TEXT NOT NULL,
  description TEXT,
  is_public INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS setlist_items (
  id TEXT PRIMARY KEY,
  setlist_id TEXT NOT NULL REFERENCES setlists(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  item_type TEXT NOT NULL,
  song_id TEXT REFERENCES songs(id) ON DELETE SET NULL,
  custom_title TEXT,
  override_unit_ids TEXT,
  override_label TEXT,
  note TEXT
);
`;

export function initializeSqliteSchema(sqlite: Database.Database): void {
  sqlite.exec(SCHEMA_SQL);
}
