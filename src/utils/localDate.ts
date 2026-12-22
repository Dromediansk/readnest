import dayjs from "dayjs";

const FORMAT = "YYYY-MM-DD";

/** The reader's calendar day, so a time zone change can't move a due date. */
export const toLocalDate = (date: Date): string => dayjs(date).format(FORMAT);

export const addDays = (date: string, days: number): string =>
  dayjs(date).add(days, "day").format(FORMAT);

/** `time` is HH:mm. */
export const atLocalTime = (date: string, time: string): Date =>
  dayjs(`${date}T${time}`).toDate();

/** Reads after "comes back": "tomorrow", "on Saturday" or "on 3 February". */
export const describeDay = (date: string, today: string): string => {
  const days = dayjs(date).diff(dayjs(today), "day", true);
  if (days < 1.5) return "tomorrow";
  return `on ${dayjs(date).format(days < 6.5 ? "dddd" : "D MMMM")}`;
};
