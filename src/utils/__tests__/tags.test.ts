import { normalizeTags } from "../tags";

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
