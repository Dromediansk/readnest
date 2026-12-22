import { addDays, toLocalDate } from "@/utils/localDate";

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
