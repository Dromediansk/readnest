import { useEffect, useState } from "react";
import { AppState } from "react-native";
import dayjs from "dayjs";

import { toLocalDate } from "@/utils/localDate";

const msUntilTomorrow = () =>
  dayjs().add(1, "day").startOf("day").diff(dayjs()) + 50;

/** The reader's calendar day (YYYY-MM-DD), kept current while the app is open. */
export const useToday = (): string => {
  const [today, setToday] = useState(() => toLocalDate(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const refresh = () => {
      setToday(toLocalDate(new Date()));
      clearTimeout(timer);
      timer = setTimeout(refresh, msUntilTomorrow());
    };

    timer = setTimeout(refresh, msUntilTomorrow());
    // Timers don't run while the phone sleeps.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });

    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return today;
};
