import { Text } from "react-native";
import { act } from "@testing-library/react-native";
import { Redirect, Stack, Tabs } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import * as Notifications from "expo-notifications";

import { useReminders } from "../useReminders";

// The shared mock of expo-router can't tell whether a navigation works.
jest.unmock("expo-router");
jest.unmock("react-native-safe-area-context");
jest.mock("../reminders", () => ({ syncReminders: jest.fn() }));

const Screen = () => <Text>Screen</Text>;
const TabsLayout = () => {
  useReminders();
  return <Tabs />;
};

const routes = {
  _layout: () => <Stack />,
  index: () => <Redirect href="/(tabs)" />,
  "(tabs)/_layout": TabsLayout,
  "(tabs)/index": Screen,
  "(tabs)/shelf": Screen,
  "(tabs)/ideas": Screen,
  "(tabs)/you": Screen,
  "books/[id]/index": Screen,
  "books/[id]/edit": Screen,
  "add-book-manual": Screen,
  capture: Screen,
};

const tapReminder = async () => {
  const { calls } = jest.mocked(
    Notifications.addNotificationResponseReceivedListener,
  ).mock;
  await act(() => calls[calls.length - 1][0]({} as never));
};

const openFrom = async (path: string, tab = "/") => {
  const { getPathname } = await renderRouter(routes, { initialUrl: tab });
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { router } = require("expo-router") as typeof import("expo-router");
  if (path !== tab) await act(() => router.push(path as never));
  return getPathname;
};

describe("tapping a reminder", () => {
  it.each(["/", "/shelf", "/ideas", "/you"])(
    "opens Today from %s",
    async (path) => {
      const getPathname = await openFrom(path, path);
      await tapReminder();
      expect(getPathname()).toBe("/");
    },
  );

  it("opens Today from a book opened on Shelf", async () => {
    const getPathname = await openFrom("/books/b1", "/shelf");
    expect(getPathname()).toBe("/books/b1");
    await tapReminder();
    expect(getPathname()).toBe("/");
  });

  it.each(["/capture", "/books/b1/edit", "/add-book-manual"])(
    "stays on %s, so nothing typed is lost",
    async (path) => {
      const getPathname = await openFrom(path);
      await tapReminder();
      expect(getPathname()).toBe(path);
    },
  );
});
