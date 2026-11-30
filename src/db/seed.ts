import { eq } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { buildNormalizedSearch } from "@/lib/search";
import * as schema from "./schema";
import {
  SEED_FRANCHISE,
  SEED_MEMBERS,
  SEED_SONGS,
  SEED_UNITS,
  TOKYO_DOME_DAY_LINEUPS,
} from "./seed-data";

export function seedDatabase(db: BetterSQLite3Database<typeof schema>): void {
  const existing = db.select().from(schema.events).limit(1).all();
  if (existing.length > 0) return;

  const now = new Date();

  db.transaction((tx) => {
    tx.insert(schema.franchises).values(SEED_FRANCHISE).onConflictDoNothing().run();

    for (const unit of SEED_UNITS) {
      tx.insert(schema.units).values(unit).onConflictDoNothing().run();
    }

    for (const member of SEED_MEMBERS) {
      tx.insert(schema.members)
        .values({
          id: member.id,
          franchiseId: member.franchiseId,
          characterJp: member.characterJp,
          characterEn: member.characterEn,
          castJp: member.castJp,
          castEn: member.castEn,
          colorHex: member.colorHex,
        })
        .onConflictDoNothing()
        .run();

      for (const unitId of member.unitIds) {
        tx.insert(schema.unitMemberships)
          .values({ unitId, memberId: member.id })
          .onConflictDoNothing()
          .run();
      }
    }

    const unitMap = new Map(SEED_UNITS.map((u) => [u.id, u]));

    for (const song of SEED_SONGS) {
      const unitNames = song.unitIds.flatMap((id) => {
        const u = unitMap.get(id);
        return u ? [u.nameJp, u.nameEn, ...u.aliases] : [];
      });

      const normalizedSearch = buildNormalizedSearch(
        song.titleJp,
        song.titleRomaji,
        song.titleEn,
        song.aliases,
        song.animeTitleJp,
        song.animeTitleEn,
        unitNames,
      );

      tx.insert(schema.songs)
        .values({
          id: song.id,
          franchiseId: song.franchiseId,
          titleJp: song.titleJp,
          titleRomaji: song.titleRomaji,
          titleEn: song.titleEn,
          aliases: song.aliases,
          normalizedSearch,
          category: song.category,
          animeTitleJp: song.animeTitleJp ?? null,
          animeTitleEn: song.animeTitleEn ?? null,
          releaseDate: song.releaseDate,
          durationSec: song.durationSec,
        })
        .onConflictDoNothing()
        .run();

      for (const unitId of song.unitIds) {
        tx.insert(schema.songUnits)
          .values({ songId: song.id, unitId, role: "primary" })
          .onConflictDoNothing()
          .run();
      }

      if (song.memberIds) {
        for (const memberId of song.memberIds) {
          tx.insert(schema.songMembers)
            .values({ songId: song.id, memberId })
            .onConflictDoNothing()
            .run();
        }
      }
    }

    // Prior Nagoya event (Nov 2026) for "Played at Nagoya" reference badges
    tx.insert(schema.events)
      .values({
        id: "ll-15th-fest-nagoya-2026",
        franchiseId: "lovelive",
        titleJp: "LoveLive! Series 15th Anniversary ラブライブ！フェス",
        titleEn: "LoveLive! Series 15th Anniversary Love Live! Fest (Nagoya)",
        subtitleJp: "バンテリンドーム ナゴヤ公演（過去セットリスト参照用）",
        subtitleEn: "Vantelin Dome Nagoya (Reference Setlist)",
        venueJp: "バンテリンドーム ナゴヤ",
        venueEn: "Vantelin Dome Nagoya",
        timezone: "Asia/Tokyo",
        isFeatured: false,
      })
      .onConflictDoNothing()
      .run();

    tx.insert(schema.eventDays)
      .values({
        id: "ll-15th-fest-nagoya-2026-d1",
        eventId: "ll-15th-fest-nagoya-2026",
        dayNumber: 1,
        eventDate: "2026-11-14",
        doorsAt: "2026-11-14T15:00:00+09:00",
        startsAt: "2026-11-14T17:00:00+09:00",
        labelJp: "Day.1 (名古屋)",
        labelEn: "Day 1 (Nagoya)",
      })
      .onConflictDoNothing()
      .run();

    // Sample reference setlist for Nagoya so Encore comparisons work
    tx.insert(schema.setlists)
      .values({
        id: "nagoya-ref-setlist",
        slug: "nagoya-2026-ref",
        eventDayId: "ll-15th-fest-nagoya-2026-d1",
        authorName: "Archive Reference",
        kind: "official_actual",
        title: "Nagoya Fest Reference Highlights",
        description: "Sample reference tracks from the Nov 2026 Nagoya dome performance.",
        isPublic: true,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
      .run();

    const nagoyaPlayedSongs = [
      "bokura-wa-ima-no-naka-de",
      "aozora-jumping-heart",
      "tokimeki-runners",
      "start-true-dreams",
      "dream-believers",
      "what-is-my-life",
      "live-with-a-smile",
      "snow-halation",
      "water-blue-new-world",
    ];

    nagoyaPlayedSongs.forEach((songId, index) => {
      tx.insert(schema.setlistItems)
        .values({
          id: `nagoya-ref-item-${index + 1}`,
          setlistId: "nagoya-ref-setlist",
          position: index,
          itemType: "song",
          songId,
        })
        .onConflictDoNothing()
        .run();
    });

    // Main Upcoming Event: Tokyo Dome Encore (Feb 13-14, 2027)
    tx.insert(schema.events)
      .values({
        id: "ll-15th-fest-encore-2027",
        franchiseId: "lovelive",
        relatedEventId: "ll-15th-fest-nagoya-2026",
        titleJp: "LoveLive! Series 15th Anniversary ラブライブ！フェス Encore in TOKYO DOME",
        titleEn: "LoveLive! Series 15th Anniversary Love Live! Fest Encore in TOKYO DOME",
        subtitleJp: "東京ドーム 2Days アンコール公演",
        subtitleEn: "Tokyo Dome 2-Day Encore Performance",
        venueJp: "東京ドーム",
        venueEn: "Tokyo Dome",
        timezone: "Asia/Tokyo",
        isFeatured: true,
      })
      .onConflictDoNothing()
      .run();

    tx.insert(schema.eventDays)
      .values([
        {
          id: "ll-15th-fest-encore-2027-d1",
          eventId: "ll-15th-fest-encore-2027",
          dayNumber: 1,
          eventDate: "2027-02-13",
          doorsAt: "2027-02-13T15:00:00+09:00",
          startsAt: "2027-02-13T17:00:00+09:00",
          labelJp: "Day.1 (2/13 土)",
          labelEn: "Day 1 (Sat, Feb 13)",
        },
        {
          id: "ll-15th-fest-encore-2027-d2",
          eventId: "ll-15th-fest-encore-2027",
          dayNumber: 2,
          eventDate: "2027-02-14",
          doorsAt: "2027-02-14T15:00:00+09:00",
          startsAt: "2027-02-14T17:00:00+09:00",
          labelJp: "Day.2 (2/14 日)",
          labelEn: "Day 2 (Sun, Feb 14)",
        },
      ])
      .onConflictDoNothing()
      .run();

    const insertDayLineup = (
      eventDayId: string,
      entries: Array<{
        unitId: string;
        order: number;
        members: string[];
        supportMembers?: string[];
        noteJp: string;
        noteEn: string;
      }>,
    ) => {
      for (const entry of entries) {
        tx.insert(schema.eventDayUnits)
          .values({
            eventDayId,
            unitId: entry.unitId,
            billingOrder: entry.order,
            noteJp: entry.noteJp,
            noteEn: entry.noteEn,
          })
          .onConflictDoNothing()
          .run();

        for (const memberId of entry.members) {
          tx.insert(schema.eventDayMembers)
            .values({
              eventDayId,
              unitId: entry.unitId,
              memberId,
              appearanceRole: "performer",
            })
            .onConflictDoNothing()
            .run();
        }

        if (entry.supportMembers) {
          for (const memberId of entry.supportMembers) {
            tx.insert(schema.eventDayMembers)
              .values({
                eventDayId,
                unitId: entry.unitId,
                memberId,
                appearanceRole: "support",
              })
              .onConflictDoNothing()
              .run();
          }
        }
      }
    };

    insertDayLineup("ll-15th-fest-encore-2027-d1", TOKYO_DOME_DAY_LINEUPS.d1);
    insertDayLineup("ll-15th-fest-encore-2027-d2", TOKYO_DOME_DAY_LINEUPS.d2);

    // Sample Community Fantasy Setlist for Day 2
    tx.insert(schema.setlists)
      .values({
        id: "sample-tokyo-d2",
        slug: "tokyo-dome-d2-dream",
        eventDayId: "ll-15th-fest-encore-2027-d2",
        authorName: "Tokyo Dome Speculator",
        kind: "fantasy",
        title: "Day 2 Valentine Finale & 102nd Class Reunion",
        description:
          "Predicting a full Hasunosora 102nd-class showcase, Valentine-themed Aqours/μ's collab, and an All-Cast encore!",
        isPublic: true,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
      .run();

    const sampleItems: Array<{
      id: string;
      position: number;
      itemType: string;
      songId?: string;
      overrideUnitIds?: string[];
      overrideLabel?: string;
      note?: string;
    }> = [
      {
        id: "sample-d2-1",
        position: 0,
        itemType: "song",
        songId: "bring-the-love",
        overrideLabel: "All Cast (Opening)",
        note: "Grand Tokyo Dome opening anthem with all 6 series",
      },
      {
        id: "sample-d2-2",
        position: 1,
        itemType: "song",
        songId: "what-is-my-life",
        note: "Ikizurai-bu! kicking off the solo series blocks",
      },
      {
        id: "sample-d2-3",
        position: 2,
        itemType: "song",
        songId: "dream-believers",
        overrideLabel: "Hasunosora (w/ 102nd Class)",
        note: "Day 2 exclusive reunion with Kozue, Tsuzuri & Megumi!",
      },
      {
        id: "sample-d2-4",
        position: 3,
        itemType: "song",
        songId: "lets-be-one",
        note: "Full 11-member Liella! on Day 2 (Chisato & Ren return)",
      },
      {
        id: "sample-d2-5",
        position: 4,
        itemType: "mc",
        overrideLabel: "MC: Nijigasaki + Yu Takasaki",
        note: "Day 2 supporting guest talk with Hinaki Yano",
      },
      {
        id: "sample-d2-6",
        position: 5,
        itemType: "song",
        songId: "chase",
        note: "Tokyo Dome crowd hype peak",
      },
      {
        id: "sample-d2-7",
        position: 6,
        itemType: "song",
        songId: "mirai-ticket",
        overrideLabel: "Aqours (5-member ver.)",
      },
      {
        id: "sample-d2-8",
        position: 7,
        itemType: "song",
        songId: "snow-halation",
        overrideUnitIds: ["muse", "all-star"],
        overrideLabel: "μ's + All Cast (Valentine White-to-Orange)",
        note: "Feb 14 Valentine's Day Snow halation!",
      },
      {
        id: "sample-d2-9",
        position: 8,
        itemType: "encore_break",
      },
      {
        id: "sample-d2-10",
        position: 9,
        itemType: "song",
        songId: "live-with-a-smile",
        overrideLabel: "All Cast Finale",
      },
    ];

    for (const item of sampleItems) {
      tx.insert(schema.setlistItems)
        .values({
          id: item.id,
          setlistId: "sample-tokyo-d2",
          position: item.position,
          itemType: item.itemType,
          songId: item.songId ?? null,
          overrideUnitIds: item.overrideUnitIds ?? null,
          overrideLabel: item.overrideLabel ?? null,
          note: item.note ?? null,
        })
        .onConflictDoNothing()
        .run();
    }
  });
}

// Allow running directly via `npm run db:seed`
const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1]?.replace(/\\/g, "/").endsWith("/src/db/seed.ts");

if (isDirectRun) {
  void (async () => {
    const { db } = await import("./index");
    const existing = db
      .select()
      .from(schema.events)
      .where(eq(schema.events.id, "ll-15th-fest-encore-2027"))
      .all();
    if (existing.length === 0) {
      seedDatabase(db);
      console.log("Seeded LoveLive! 15th Anniversary Fest Encore database.");
    } else {
      console.log("Database already seeded.");
    }
  })();
}
