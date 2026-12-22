import dayjs from "dayjs";

const FORMAT = "YYYY-MM-DD";

/** The reader's calendar day, so a time zone change can't move a due date. */
export const toLocalDate = (date: Date): string => dayjs(date).format(FORMAT);

export const addDays = (date: string, days: number): string =>
  dayjs(date).add(days, "day").format(FORMAT);
