import { addDays, describeDay, toLocalDate } from "@/utils/localDate";

describe("toLocalDate", () => {
  it("uses the local day on both sides of midnight", () => {
    expect(toLocalDate(new Date(2026, 0, 10, 23, 59))).toBe("2026-01-10");
    expect(toLocalDate(new Date(2026, 0, 11, 0, 1))).toBe("2026-01-11");
  });
});

describe("addDays", () => {
  it("adds days across a clock change and a year end", () => {
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("describeDay", () => {
  it.each([
    ["2026-01-16", "tomorrow"],
    ["2026-01-17", "on Saturday"],
    ["2026-01-21", "on Wednesday"],
    // A week ahead has the same name as today.
    ["2026-01-22", "on 22 January"],
  ])("describes %s as %s", (date, expected) => {
    expect(describeDay(date, "2026-01-15")).toBe(expected);
  });

  it("isn't confused by a clock change", () => {
    expect(describeDay("2026-03-30", "2026-03-29")).toBe("tomorrow");
    expect(describeDay("2026-10-26", "2026-10-25")).toBe("tomorrow");
  });
});
