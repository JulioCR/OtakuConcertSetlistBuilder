import type { CastAvailabilityStatus } from "./cast-availability";

export type Locale = "en" | "ja";

export type SetlistItemType =
  | "song"
  | "encore_break"
  | "double_encore"
  | "mc"
  | "medley";

export interface UnitSummary {
  id: string;
  parentId: string | null;
  unitType: string;
  nameJp: string;
  nameEn: string;
  colorHex: string;
}

export interface DayMemberSummary {
  id: string;
  characterJp: string | null;
  characterEn: string | null;
  castJp: string;
  castEn: string;
  colorHex: string;
  appearanceRole: string;
}

export interface DayLineupUnit extends UnitSummary {
  billingOrder: number;
  noteJp: string | null;
  noteEn: string | null;
  members: DayMemberSummary[];
}

export interface EventDaySummary {
  id: string;
  eventId: string;
  dayNumber: number;
  eventDate: string;
  doorsAt: string | null;
  startsAt: string | null;
  labelJp: string;
  labelEn: string;
  lineup: DayLineupUnit[];
}

export interface EventSummary {
  id: string;
  franchiseId: string | null;
  relatedEventId: string | null;
  titleJp: string;
  titleEn: string;
  subtitleJp: string | null;
  subtitleEn: string | null;
  venueJp: string;
  venueEn: string;
  timezone: string;
  days: EventDaySummary[];
}

export interface SongCatalogItem {
  id: string;
  titleJp: string;
  titleRomaji: string | null;
  titleEn: string | null;
  aliases: string[];
  category: string;
  animeTitleJp: string | null;
  animeTitleEn: string | null;
  releaseDate: string | null;
  durationSec: number | null;
  units: UnitSummary[];
  memberCount: number;
  castStatus: CastAvailabilityStatus;
  presentMemberCount: number;
  totalMemberCount: number;
  playedInRelatedEvent: boolean;
}

export interface SetlistItemInput {
  id?: string;
  itemType: SetlistItemType;
  songId?: string | null;
  customTitle?: string | null;
  overrideUnitIds?: string[] | null;
  overrideLabel?: string | null;
  note?: string | null;
}

export interface HydratedSetlistItem {
  id: string;
  position: number;
  itemType: SetlistItemType;
  songId: string | null;
  customTitle: string | null;
  overrideUnitIds: string[] | null;
  overrideLabel: string | null;
  note: string | null;
  song: {
    id: string;
    titleJp: string;
    titleRomaji: string | null;
    titleEn: string | null;
    category: string;
    durationSec: number | null;
    units: UnitSummary[];
  } | null;
  overrideUnits: UnitSummary[];
}

export interface SetlistDetail {
  id: string;
  slug: string;
  eventDayId: string;
  authorName: string;
  kind: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  createdAt: number;
  updatedAt: number;
  event: {
    id: string;
    titleJp: string;
    titleEn: string;
    venueJp: string;
    venueEn: string;
  };
  eventDay: {
    id: string;
    dayNumber: number;
    eventDate: string;
    labelJp: string;
    labelEn: string;
  };
  items: HydratedSetlistItem[];
}

export interface PublicSetlistCard {
  id: string;
  slug: string;
  title: string;
  authorName: string;
  description: string | null;
  eventId: string;
  eventTitleJp: string;
  eventTitleEn: string;
  dayNumber: number;
  dayLabelJp: string;
  dayLabelEn: string;
  songCount: number;
  updatedAt: number;
}
