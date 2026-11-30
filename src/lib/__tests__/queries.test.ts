import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ocsb-test-"));
process.env.DATABASE_URL = path.join(tempDir, "test.db");

const { sqlite } = await import("@/db");
const {
  createSetlist,
  getEventDetail,
  getSetlistBySlug,
  getSongsForEventDay,
  updateSetlist,
} = await import("../queries");

afterAll(() => {
  sqlite.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe("queries and setlist lifecycle", () => {
  it("reflects Day 1 vs Day 2 cast availability for Tokyo Dome Encore", () => {
    const event = getEventDetail("ll-15th-fest-encore-2027");
    expect(event).not.toBeNull();
    expect(event?.days).toHaveLength(2);

    const d1Songs = getSongsForEventDay({
      eventDayId: "ll-15th-fest-encore-2027-d1",
      unitId: "hasunosora",
    });
    const d2Songs = getSongsForEventDay({
      eventDayId: "ll-15th-fest-encore-2027-d2",
      unitId: "hasunosora",
    });

    const d1Dream = d1Songs.find((s) => s.id === "dream-believers");
    const d2Dream = d2Songs.find((s) => s.id === "dream-believers");

    expect(d1Dream?.castStatus).toBe("partial_cast");
    expect(d2Dream?.castStatus).toBe("full_cast");
    expect(d2Dream?.playedInRelatedEvent).toBe(true);
  });

  it("creates, reads, and updates a setlist only with valid editSecret", () => {
    const { setlist, editSecret } = createSetlist({
      eventDayId: "ll-15th-fest-encore-2027-d1",
      title: "My Tokyo Dome Opener",
      authorName: "Tester",
      items: [
        { itemType: "song", songId: "snow-halation", note: "White to orange" },
        { itemType: "encore_break" },
        { itemType: "song", customTitle: "Surprise New Song", overrideLabel: "All Cast" },
      ],
    });

    expect(setlist.items).toHaveLength(3);
    expect(getSetlistBySlug(setlist.slug)?.title).toBe("My Tokyo Dome Opener");

    const forbidden = updateSetlist({
      slug: setlist.slug,
      editSecret: "wrong-secret",
      title: "Hijacked",
      items: [{ itemType: "encore_break" }],
    });
    expect(forbidden.ok).toBe(false);
    if (!forbidden.ok) {
      expect(forbidden.status).toBe(403);
    }

    const updated = updateSetlist({
      slug: setlist.slug,
      editSecret,
      title: "Updated Tokyo Dome Setlist",
      items: [{ itemType: "song", songId: "bokura-wa-ima-no-naka-de" }],
    });
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.setlist.title).toBe("Updated Tokyo Dome Setlist");
      expect(updated.setlist.items).toHaveLength(1);
    }
  });
});
