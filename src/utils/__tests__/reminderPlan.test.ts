import { makeInsight } from "@/test-utils/factories";
import type { Insight } from "@/types/insight";
import { planReminders } from "../reminderPlan";

const due = (dueAt: string | null, overrides: Partial<Insight> = {}) =>
  makeInsight({ review: { step: 1, dueAt }, ...overrides });
const at = (day: number, hour: number, month = 0) =>
  new Date(2026, month, day, hour);
const plan = (insights: Insight[], now: Date, time = "08:00") =>
  planReminders({ insights, now, time });

describe("planReminders", () => {
  it("starts today when the time is still ahead, and tomorrow when not", () => {
    const insights = [due("2026-01-15")];
    expect(plan(insights, at(15, 7))[0]).toEqual({ date: at(15, 8), count: 1 });
    expect(plan(insights, at(15, 9))[0]).toEqual({ date: at(16, 8), count: 1 });
  });

  it("uses the reader's time", () => {
    expect(plan([due("2026-01-15")], at(15, 9), "21:30")[0].date).toEqual(
      new Date(2026, 0, 15, 21, 30),
    );
  });

  it("stays quiet until something is due", () => {
    const [first, ...rest] = plan([due("2026-01-18")], at(15, 7));
    expect(first).toEqual({ date: at(18, 8), count: 1 });
    expect(rest).toHaveLength(10);
  });

  it("stops after 14 days", () => {
    const reminders = plan([due("2026-01-15")], at(15, 7));
    expect(reminders).toHaveLength(14);
    expect(reminders[13].date).toEqual(at(28, 8));
  });

  it("never announces more than a day's worth", () => {
    const insights = Array.from({ length: 30 }, () => due("2026-01-10"));
    expect(plan(insights, at(15, 7)).map(({ count }) => count)).toEqual(
      Array(14).fill(5),
    );
  });

  it("leaves out what was already reviewed today", () => {
    const reviewed = Array.from({ length: 5 }, () =>
      due("2026-01-20", {
        review: {
          step: 1,
          dueAt: "2026-01-20",
          lastReviewedAt: at(15, 6).toISOString(),
        },
      }),
    );
    const [first] = plan([...reviewed, due("2026-01-15")], at(15, 7));
    expect(first).toEqual({ date: at(16, 8), count: 1 });
  });

  it("includes experiments to look back on, counting each idea once", () => {
    const experiment = {
      note: "Try",
      startedAt: at(8, 8).toISOString(),
      reflectAt: "2026-01-16",
    };
    const reminders = plan(
      [due(null, { experiment }), due("2026-01-17", { experiment })],
      at(15, 7),
    );
    expect(reminders[0]).toEqual({ date: at(16, 8), count: 2 });
    expect(reminders[1]).toEqual({ date: at(17, 8), count: 2 });
  });

  it("plans nothing when every idea was let go", () => {
    expect(plan([due(null)], at(15, 7))).toEqual([]);
    expect(plan([], at(15, 7))).toEqual([]);
  });

  it("keeps the local time across a clock change", () => {
    // Clocks change on 29 March 2026 in Europe. Run with TZ=Europe/Bratislava.
    const dates = plan([due("2026-03-28")], at(28, 7, 2))
      .slice(0, 3)
      .map(({ date }) => date);
    expect(dates.map((date) => [date.getDate(), date.getHours()])).toEqual([
      [28, 8],
      [29, 8],
      [30, 8],
    ]);
  });
});
