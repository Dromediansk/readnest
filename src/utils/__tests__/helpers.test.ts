import dayjs from "dayjs";

import { makeBook } from "@/test-utils/factories";
import {
  toTime,
  isWithinLastNDays,
  sortByDateDesc,
  formatRelativeTime,
  formatDate,
  sortBooksForList,
  getBookDateLabelByPriority,
} from "../helpers";

describe("toTime", () => {
  it("returns epoch ms for a valid ISO string", () => {
    const iso = "2025-06-15T12:00:00.000Z";
    expect(toTime(iso)).toBe(new Date(iso).getTime());
  });

  it("returns 0 for undefined", () => {
    expect(toTime(undefined)).toBe(0);
  });

  it("returns 0 for an invalid date string", () => {
    expect(toTime("not-a-date")).toBe(0);
  });

  it("returns 0 for empty string", () => {
    expect(toTime("")).toBe(0);
  });
});

describe("isWithinLastNDays", () => {
  const now = new Date("2025-12-25T12:00:00.000Z").getTime();

  it("returns true for a date 1 day ago when days=7", () => {
    const oneDayAgo = dayjs(now).subtract(1, "day").toISOString();
    expect(isWithinLastNDays(oneDayAgo, 7, now)).toBe(true);
  });

  it("returns false for a date 8 days ago when days=7", () => {
    const eightDaysAgo = dayjs(now).subtract(8, "day").toISOString();
    expect(isWithinLastNDays(eightDaysAgo, 7, now)).toBe(false);
  });

  it("returns false when days <= 0", () => {
    const recent = dayjs(now).subtract(1, "hour").toISOString();
    expect(isWithinLastNDays(recent, 0, now)).toBe(false);
    expect(isWithinLastNDays(recent, -1, now)).toBe(false);
  });

  it("returns false for undefined value", () => {
    expect(isWithinLastNDays(undefined, 7, now)).toBe(false);
  });

  it("returns false for a future date", () => {
    const future = dayjs(now).add(1, "day").toISOString();
    expect(isWithinLastNDays(future, 7, now)).toBe(false);
  });

  it("returns false for an invalid date string", () => {
    expect(isWithinLastNDays("garbage", 7, now)).toBe(false);
  });
});

describe("sortByDateDesc", () => {
  it("sorts items by date descending (newest first)", () => {
    const items = [
      { date: "2025-01-01T00:00:00.000Z" },
      { date: "2025-06-01T00:00:00.000Z" },
      { date: "2025-03-01T00:00:00.000Z" },
    ];
    const sorted = sortByDateDesc(items, (i) => i.date);
    expect(sorted.map((i) => i.date)).toEqual([
      "2025-06-01T00:00:00.000Z",
      "2025-03-01T00:00:00.000Z",
      "2025-01-01T00:00:00.000Z",
    ]);
  });

  it("handles undefined dates (pushed to end as 0)", () => {
    const items = [
      { date: undefined },
      { date: "2025-06-01T00:00:00.000Z" },
    ];
    const sorted = sortByDateDesc(items, (i) => i.date);
    expect(sorted[0].date).toBe("2025-06-01T00:00:00.000Z");
    expect(sorted[1].date).toBeUndefined();
  });

  it("returns a new array, does not mutate input", () => {
    const items = [{ date: "2025-01-01T00:00:00.000Z" }];
    const sorted = sortByDateDesc(items, (i) => i.date);
    expect(sorted).not.toBe(items);
  });

  it("works with an empty array", () => {
    expect(sortByDateDesc([], (i) => (i as { d: string }).d)).toEqual([]);
  });
});

describe("formatRelativeTime", () => {
  const now = new Date("2025-12-25T12:00:00.000Z").getTime();

  it("returns a relative time string for a recent date", () => {
    const twoDaysAgo = dayjs(now).subtract(2, "day").toISOString();
    expect(formatRelativeTime(twoDaysAgo, now)).toBe("2 days ago");
  });

  it("returns empty string for undefined", () => {
    expect(formatRelativeTime(undefined, now)).toBe("");
  });

  it("returns empty string for an invalid date", () => {
    expect(formatRelativeTime("not-a-date", now)).toBe("");
  });

  it("returns empty string for a future date", () => {
    const future = dayjs(now).add(1, "day").toISOString();
    expect(formatRelativeTime(future, now)).toBe("");
  });
});

describe("formatDate", () => {
  const now = new Date("2025-12-25T12:00:00.000Z").getTime();

  it("returns relative time for dates within LAST_N_DAYS (90)", () => {
    const tenDaysAgo = dayjs(now).subtract(10, "day").toISOString();
    const result = formatDate(tenDaysAgo, now);
    expect(result).toBe("10 days ago");
  });

  it("returns an absolute date for dates older than LAST_N_DAYS", () => {
    const oldDate = "2025-01-01T00:00:00.000Z";
    const result = formatDate(oldDate, now);
    expect(result).toBeTruthy();
    expect(result).not.toContain("ago");
  });

  it("returns empty string for undefined", () => {
    expect(formatDate(undefined, now)).toBe("");
  });

  it("returns empty string for invalid date", () => {
    expect(formatDate("garbage", now)).toBe("");
  });
});

describe("sortBooksForList", () => {
  it("sorts by status priority: reading < to-read < finished", () => {
    const books = [
      makeBook({ id: "1", status: "finished" }),
      makeBook({ id: "2", status: "reading" }),
      makeBook({ id: "3", status: "to-read" }),
    ];
    const sorted = sortBooksForList(books);
    expect(sorted.map((b) => b.status)).toEqual([
      "reading",
      "to-read",
      "finished",
    ]);
  });

  it("within 'reading': sorts by updatedAt DESC (most recent first)", () => {
    const books = [
      makeBook({
        id: "1",
        status: "reading",
        updatedAt: "2025-01-01T00:00:00.000Z",
      }),
      makeBook({
        id: "2",
        status: "reading",
        updatedAt: "2025-06-01T00:00:00.000Z",
      }),
    ];
    const sorted = sortBooksForList(books);
    expect(sorted.map((b) => b.id)).toEqual(["2", "1"]);
  });

  it("within 'to-read': sorts by createdAt ASC (oldest first)", () => {
    const books = [
      makeBook({
        id: "1",
        status: "to-read",
        createdAt: "2025-06-01T00:00:00.000Z",
      }),
      makeBook({
        id: "2",
        status: "to-read",
        createdAt: "2025-01-01T00:00:00.000Z",
      }),
    ];
    const sorted = sortBooksForList(books);
    expect(sorted.map((b) => b.id)).toEqual(["2", "1"]);
  });

  it("within 'finished': sorts by finishedAt DESC", () => {
    const books = [
      makeBook({
        id: "1",
        status: "finished",
        finishedAt: "2025-01-01T00:00:00.000Z",
      }),
      makeBook({
        id: "2",
        status: "finished",
        finishedAt: "2025-06-01T00:00:00.000Z",
      }),
    ];
    const sorted = sortBooksForList(books);
    expect(sorted.map((b) => b.id)).toEqual(["2", "1"]);
  });

  it("within 'finished': falls back to updatedAt when finishedAt is null", () => {
    const books = [
      makeBook({
        id: "1",
        status: "finished",
        finishedAt: null,
        updatedAt: "2025-01-01T00:00:00.000Z",
      }),
      makeBook({
        id: "2",
        status: "finished",
        finishedAt: null,
        updatedAt: "2025-06-01T00:00:00.000Z",
      }),
    ];
    const sorted = sortBooksForList(books);
    expect(sorted.map((b) => b.id)).toEqual(["2", "1"]);
  });

  it("does not mutate the input array", () => {
    const books = [
      makeBook({ id: "1", status: "finished" }),
      makeBook({ id: "2", status: "reading" }),
    ];
    const original = [...books];
    sortBooksForList(books);
    expect(books).toEqual(original);
  });

  it("returns empty array for empty input", () => {
    expect(sortBooksForList([])).toEqual([]);
  });
});

describe("getBookDateLabelByPriority", () => {
  const now = new Date("2025-12-25T12:00:00.000Z").getTime();

  it('returns "Finished" label when finishedAt is present', () => {
    const book = makeBook({
      finishedAt: dayjs(now).subtract(5, "day").toISOString(),
    });
    const result = getBookDateLabelByPriority(book);
    expect(result.label).toBe("Finished");
    expect(result.value).toBeTruthy();
  });

  it('returns "Updated" label when finishedAt is null but updatedAt exists', () => {
    const book = makeBook({
      finishedAt: null,
      updatedAt: dayjs(now).subtract(5, "day").toISOString(),
    });
    const result = getBookDateLabelByPriority(book);
    expect(result.label).toBe("Updated");
    expect(result.value).toBeTruthy();
  });

  it('returns "Created" label as fallback', () => {
    const book = makeBook({
      finishedAt: null,
      updatedAt: "",
      createdAt: dayjs(now).subtract(5, "day").toISOString(),
    });
    const result = getBookDateLabelByPriority(book);
    expect(result.label).toBe("Created");
    expect(result.value).toBeTruthy();
  });
});
