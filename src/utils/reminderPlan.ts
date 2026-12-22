import type { Insight } from "@/types/insight";
import { addDays, atLocalTime, toLocalDate } from "@/utils/localDate";
import { CARDS_PER_DAY, getTodayReview, isReady } from "@/utils/review";

const DAYS_AHEAD = 14;

export type PlannedReminder = { date: Date; count: number };

type ReminderPlanInput = {
  insights: Insight[];
  now: Date;
  /** HH:mm, local time. */
  time: string;
};

/** Ideas already reviewed today use up some of today's cards. */
const countToday = (insights: Insight[], today: string): number => {
  // The order of the cards doesn't matter here, so books aren't needed.
  const { experiments, cards } = getTodayReview({ insights, books: [], today });
  return new Set([...experiments, ...cards].map(({ id }) => id)).size;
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
    const ready =
      index === 0
        ? countToday(insights, today)
        : insights.filter((insight) => isReady(insight, day)).length;
    return {
      date: atLocalTime(day, time),
      count: Math.min(ready, CARDS_PER_DAY),
    };
  }).filter(({ date, count }) => count > 0 && date > now);
};
