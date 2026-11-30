import { describe, expect, it } from "vitest";
import { getSongCastStatus } from "../cast-availability";

describe("getSongCastStatus", () => {
  it("detects full_cast when all original members are on stage that day", () => {
    const result = getSongCastStatus({
      songMemberIds: ["hinoshita-kaho", "otomune-kozue"],
      dayMemberIds: new Set(["hinoshita-kaho", "otomune-kozue", "murano-sayaka"]),
      songUnitIds: ["cerise-bouquet"],
      dayUnitIds: new Set(["hasunosora", "cerise-bouquet"]),
    });

    expect(result.status).toBe("full_cast");
    expect(result.presentCount).toBe(2);
    expect(result.totalCount).toBe(2);
    expect(result.missingMemberIds).toEqual([]);
  });

  it("detects partial_cast when some members are absent (e.g. Day 1 without 102nd Class)", () => {
    const result = getSongCastStatus({
      songMemberIds: ["hinoshita-kaho", "otomune-kozue"],
      dayMemberIds: new Set(["hinoshita-kaho", "momose-ginko"]),
      songUnitIds: ["cerise-bouquet"],
      dayUnitIds: new Set(["hasunosora", "cerise-bouquet"]),
    });

    expect(result.status).toBe("partial_cast");
    expect(result.presentCount).toBe(1);
    expect(result.totalCount).toBe(2);
    expect(result.missingMemberIds).toEqual(["otomune-kozue"]);
  });

  it("returns unit_only for unit-level songs without individual member credits", () => {
    const result = getSongCastStatus({
      songMemberIds: [],
      dayMemberIds: new Set(),
      songUnitIds: ["ikizuraibu"],
      dayUnitIds: new Set(["ikizuraibu"]),
    });

    expect(result.status).toBe("unit_only");
  });
});
