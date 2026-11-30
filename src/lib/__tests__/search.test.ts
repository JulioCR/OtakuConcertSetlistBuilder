import { describe, expect, it } from "vitest";
import {
  buildNormalizedSearch,
  matchesSearch,
  normalizeSearchText,
} from "../search";

describe("search normalization", () => {
  it("normalizes full-width characters, casing, and extra whitespace via NFKC", () => {
    expect(normalizeSearchText("　Ｓｎｏｗ　　ｈａｌａｔｉｏｎ　")).toBe(
      "snow halation",
    );
    expect(normalizeSearchText("Ａｑｏｕｒｓ　ＷＢＮＷ")).toBe("aqours wbnw");
  });

  it("matches multi-token bilingual queries across JP, Romaji, and aliases", () => {
    const target = buildNormalizedSearch(
      "Dream Believers",
      "Dream Believers",
      "Dream Believers",
      ["ドリビリ", "doribiri"],
      "蓮ノ空女学院スクールアイドルクラブ",
    );

    expect(matchesSearch(target, "ドリビリ")).toBe(true);
    expect(matchesSearch(target, "蓮ノ空 dream")).toBe(true);
    expect(matchesSearch(target, "snow halation")).toBe(false);
  });
});
