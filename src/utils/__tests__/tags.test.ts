import type { Insight } from "@/types/insight";
import {
  normalizeTags,
  buildInsightTagCounts,
  countInsightsMatchingAnyTags,
  pickBestCommonTag,
} from "../tags";

describe("normalizeTags", () => {
  it("converts a CSV string to a lowercase trimmed array", () => {
    expect(normalizeTags("Sci-Fi, Space , DRAMA")).toEqual([
      "sci-fi",
      "space",
      "drama",
    ]);
  });

  it("handles array input", () => {
    expect(normalizeTags(["Tag1", " Tag2 "])).toEqual(["tag1", "tag2"]);
  });

  it("deduplicates tags (case-insensitive)", () => {
    expect(normalizeTags("foo, Foo, FOO")).toEqual(["foo"]);
  });

  it("deduplicates array tags (case-insensitive)", () => {
    expect(normalizeTags(["Hello", "hello", "HELLO"])).toEqual(["hello"]);
  });

  it("filters out empty and whitespace-only tags", () => {
    expect(normalizeTags("a, , ,  , b")).toEqual(["a", "b"]);
  });

  it("returns empty array for undefined", () => {
    expect(normalizeTags(undefined)).toEqual([]);
  });

  it("returns empty array for empty string", () => {
    expect(normalizeTags("")).toEqual([]);
  });

  it("returns empty array for empty array", () => {
    expect(normalizeTags([])).toEqual([]);
  });
});

describe("buildInsightTagCounts", () => {
  const makeInsight = (
    tags: string[],
    id = "i1",
  ): Insight => ({
    id,
    bookId: "b1",
    content: "text",
    tags,
    createdAt: "2025-01-01T00:00:00.000Z",
  });

  it("counts tag occurrences across multiple insights", () => {
    const insights = [
      makeInsight(["sci-fi", "space"], "i1"),
      makeInsight(["sci-fi", "drama"], "i2"),
      makeInsight(["space"], "i3"),
    ];
    const counts = buildInsightTagCounts(insights);
    expect(counts.get("sci-fi")).toBe(2);
    expect(counts.get("space")).toBe(2);
    expect(counts.get("drama")).toBe(1);
  });

  it("deduplicates tags within a single insight", () => {
    const insights = [makeInsight(["sci-fi", "Sci-Fi", "SCI-FI"])];
    const counts = buildInsightTagCounts(insights);
    expect(counts.get("sci-fi")).toBe(1);
  });

  it("handles insights with empty tags array", () => {
    const insights = [makeInsight([])];
    const counts = buildInsightTagCounts(insights);
    expect(counts.size).toBe(0);
  });

  it("returns empty map for empty insights array", () => {
    const counts = buildInsightTagCounts([]);
    expect(counts.size).toBe(0);
  });
});

describe("countInsightsMatchingAnyTags", () => {
  const makeInsight = (
    tags: string[],
    id = "i1",
  ): Insight => ({
    id,
    bookId: "b1",
    content: "text",
    tags,
    createdAt: "2025-01-01T00:00:00.000Z",
  });

  it("counts insights that have at least one matching tag", () => {
    const insights = [
      makeInsight(["sci-fi", "space"], "i1"),
      makeInsight(["drama"], "i2"),
      makeInsight(["sci-fi"], "i3"),
    ];
    expect(countInsightsMatchingAnyTags(insights, ["sci-fi"])).toBe(2);
  });

  it("is case-insensitive", () => {
    const insights = [makeInsight(["Sci-Fi"], "i1")];
    expect(countInsightsMatchingAnyTags(insights, ["sci-fi"])).toBe(1);
  });

  it("returns 0 for empty candidateTags", () => {
    const insights = [makeInsight(["sci-fi"])];
    expect(countInsightsMatchingAnyTags(insights, [])).toBe(0);
  });

  it("returns 0 when no insights match", () => {
    const insights = [makeInsight(["drama"])];
    expect(countInsightsMatchingAnyTags(insights, ["sci-fi"])).toBe(0);
  });
});

describe("pickBestCommonTag", () => {
  it("returns the tag with the highest count", () => {
    const tagCounts = new Map([
      ["sci-fi", 5],
      ["drama", 3],
      ["space", 8],
    ]);
    expect(pickBestCommonTag(["sci-fi", "space"], tagCounts)).toEqual({
      tag: "space",
      count: 8,
    });
  });

  it("normalizes candidate tags before lookup", () => {
    const tagCounts = new Map([["sci-fi", 5]]);
    expect(pickBestCommonTag(["SCI-FI"], tagCounts)).toEqual({
      tag: "sci-fi",
      count: 5,
    });
  });

  it("returns null when no candidates exist in tagCounts", () => {
    const tagCounts = new Map([["drama", 3]]);
    expect(pickBestCommonTag(["sci-fi"], tagCounts)).toBeNull();
  });

  it("returns null for empty candidates array", () => {
    const tagCounts = new Map([["sci-fi", 5]]);
    expect(pickBestCommonTag([], tagCounts)).toBeNull();
  });

  it("returns null when tag counts are all zero", () => {
    const tagCounts = new Map([["sci-fi", 0]]);
    expect(pickBestCommonTag(["sci-fi"], tagCounts)).toBeNull();
  });
});
