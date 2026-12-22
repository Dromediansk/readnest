import type { Insight } from "@/types/insight";
import { addDays, toLocalDate } from "@/utils/localDate";
import { CARDS_PER_DAY, getTodayReview } from "@/utils/review";

const DAYS_AHEAD = 14;

export type PlannedReminder = { date: Date; count: number };

type ReminderPlanInput = {
  insights: Insight[];
  now: Date;
  /** HH:mm, local time. */
  time: string;
};

const atLocalTime = (day: string, time: string): Date => {
  const [year, month, date] = day.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, date, hours, minutes);
};

/** The reminders to schedule if the reader doesn't open the app again. */
export const planReminders = ({
  insights,
  now,
  time,
}: ReminderPlanInput): PlannedReminder[] => {
  const today = toLocalDate(now);

  return Array.from({ length: DAYS_AHEAD }, (_, index) => {
    const day = addDays(today, index);
    // The order of the cards doesn't matter here, so books aren't needed.
    const review = getTodayReview({ insights, books: [], today: day });
    const ready = new Set(
      [...review.experiments, ...review.cards].map(({ id }) => id),
    );
    return {
      date: atLocalTime(day, time),
      count: Math.min(ready.size, CARDS_PER_DAY),
    };
  }).filter(({ date, count }) => count > 0 && date > now);
};
