import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";

import { FindCoverScreen } from "../../../app/books/[id]/cover";
import { useBooksStore } from "@/store/booksStore";
import { makeBook } from "@/test-utils/factories";
import { searchBooks, type BookResult } from "@/utils/bookLookup";

jest.mock("@/utils/bookLookup", () => ({
  ...jest.requireActual("@/utils/bookLookup"),
  searchBooks: jest.fn(),
}));

const open = async () => {
  useBooksStore.setState({
    books: [makeBook({ id: "b1", title: "Range", author: "David Epstein" })],
    hasHydrated: true,
  });
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: "b1" });
  await render(<FindCoverScreen />);
};

beforeEach(() => jest.mocked(searchBooks).mockReset());

describe("finding a cover", () => {
  it("searches for the book and saves the chosen cover", async () => {
    jest
      .mocked(searchBooks)
      .mockResolvedValue([
        { title: "No cover" },
        { title: "Range", cover: "https://x/1.jpg", pageCount: 339 },
      ]);
    await open();
    expect(searchBooks).toHaveBeenCalledTimes(1);
    expect(searchBooks).toHaveBeenCalledWith(
      "Range David Epstein",
      expect.objectContaining({ isComplete: true }),
    );
    expect(screen.queryByText("No cover")).toBeNull();

    await fireEvent.press(
      screen.getByRole("button", { name: "Use the cover of Range" }),
    );
    expect(useBooksStore.getState().books[0]).toMatchObject({
      cover: "https://x/1.jpg",
      pageCount: 339,
    });
    expect(router.back).toHaveBeenCalled();
  });

  it("doesn't say nothing was found while still searching", async () => {
    let answer: (results: BookResult[]) => void = () => {};
    jest
      .mocked(searchBooks)
      .mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await open();
    expect(screen.queryByText(/No covers found/)).toBeNull();
    await act(async () => answer([]));
    expect(screen.getByText(/No covers found/)).toBeTruthy();
  });

  it("says when the search failed", async () => {
    jest.mocked(searchBooks).mockRejectedValue(new Error("Offline"));
    await open();
    expect(screen.getByText(/couldn’t search online/)).toBeTruthy();
  });

  it("stops the search when closed", async () => {
    jest.mocked(searchBooks).mockReturnValue(new Promise(() => {}));
    await open();
    const { signal } = jest.mocked(searchBooks).mock.calls[0][1]!;
    await screen.unmount();
    expect(signal?.aborted).toBe(true);
  });
});
