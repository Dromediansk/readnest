import { Text } from "react-native";
import { renderRouter, screen } from "expo-router/testing-library";

import { TabsLayout } from "../../../app/(tabs)/_layout";
import { useBooksStore } from "@/store/booksStore";
import { makeBook } from "@/test-utils/factories";

jest.unmock("expo-router");
jest.unmock("react-native-safe-area-context");
jest.mock("@/utils/reminders", () => ({ syncReminders: jest.fn() }));

const Screen = () => <Text>Screen</Text>;

const openShelf = async () =>
  await renderRouter(
    {
      _layout: TabsLayout,
      index: Screen,
      shelf: Screen,
      add: Screen,
      ideas: Screen,
      you: Screen,
    },
    { initialUrl: "/shelf" },
  );

describe("the Shelf header", () => {
  it("offers a new book once the library has loaded", async () => {
    useBooksStore.setState({ books: [makeBook()], hasHydrated: true });
    await openShelf();
    expect(screen.getByLabelText("Add a new book")).toBeTruthy();
  });

  it("doesn't before, because saving would overwrite the library", async () => {
    useBooksStore.setState({ books: [], hasHydrated: false });
    await openShelf();
    expect(screen.queryByLabelText("Add a new book")).toBeNull();
  });
});
