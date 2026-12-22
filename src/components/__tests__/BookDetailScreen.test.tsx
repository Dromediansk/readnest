import { Alert } from "react-native";
import type { ReactElement } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";

import { BookDetailScreen } from "../../../app/books/[id]/index";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { makeBook, makeInsight } from "@/test-utils/factories";

const DELETE_OPTION = 2;

jest.mock("@expo/react-native-action-sheet", () => ({
  useActionSheet: () => ({
    showActionSheetWithOptions: (
      _: unknown,
      onSelect: (index: number) => void,
    ) => onSelect(DELETE_OPTION),
  }),
}));

beforeEach(async () => {
  jest.clearAllMocks();
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: "b1" });
  useBooksStore.setState({
    books: [makeBook({ id: "b1", insightIds: ["i1"] })],
    hasHydrated: true,
  });
  useInsightsStore.setState({
    insights: [makeInsight({ id: "i1", bookId: "b1", tags: ["habits"] })],
    hasHydrated: true,
  });
  await render(<BookDetailScreen />);
});

describe("BookDetailScreen", () => {
  it("leaves out an unknown author and genre", async () => {
    expect(screen.getByText("Book by Test Author")).toBeTruthy();
    await act(() => {
      useBooksStore
        .getState()
        .updateBook("b1", { author: "Unknown", genre: "Unknown" });
    });
    expect(screen.queryByText(/Unknown|Genre/)).toBeNull();
  });

  it("adds an idea to this book", async () => {
    await fireEvent.press(screen.getByRole("button", { name: "Add an idea" }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/capture",
      params: { bookId: "b1" },
    });
  });

  it("opens Ideas filtered by a tapped tag", async () => {
    await fireEvent.press(screen.getByLabelText("Filter ideas by tag habits"), {
      stopPropagation: jest.fn(),
    });
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/ideas",
      params: { tag: "habits" },
    });
  });

  it("returns to the shelf after deleting the book", async () => {
    jest.spyOn(Alert, "alert").mockImplementation((_, __, buttons) => {
      buttons?.find(({ text }) => text === "Delete")?.onPress?.();
    });
    const [header] = screen.container.queryAll(
      ({ type }) => type === "Stack.Screen",
    );
    const menu = header.props.options.headerRight({}) as ReactElement<{
      onPress: () => void;
    }>;
    await act(() => menu.props.onPress());
    expect(useBooksStore.getState().books).toEqual([]);
    expect(router.dismissTo).toHaveBeenCalledWith("/shelf");
  });
});
