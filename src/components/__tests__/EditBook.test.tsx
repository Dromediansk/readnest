import { fireEvent, render, screen } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";

import { EditBookScreen } from "../../../app/books/[id]/edit";
import { useBooksStore } from "@/store/booksStore";
import { makeBook } from "@/test-utils/factories";
import { pressHeaderRight } from "@/test-utils/header";
import type { Book } from "@/types/book";
import { searchBooks, type BookResult } from "@/utils/bookLookup";
import {
  MAX_BOOK_DESCRIPTION_CHARS,
  MAX_BOOK_TITLE_CHARS,
} from "@/utils/contants";

jest.mock("@/utils/bookLookup", () => ({
  ...jest.requireActual("@/utils/bookLookup"),
  searchBooks: jest.fn(),
}));
jest.mock("../shared/DateField", () => ({ DateField: () => null }));

const RANGE: BookResult = {
  title: "Range",
  author: "David Epstein",
  cover: "https://x/1.jpg",
  pageCount: 339,
  description: "Generalists win.",
};

const open = async (overrides: Partial<Book> = {}) => {
  useBooksStore.setState({
    books: [
      makeBook({ id: "b1", title: "Rnge", author: "Unknown", ...overrides }),
    ],
    hasHydrated: true,
  });
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: "b1" });
  await render(<EditBookScreen />);
};
const press = async (name: string) =>
  await fireEvent.press(screen.getByRole("button", { name }));
const book = () => useBooksStore.getState().books[0];

beforeEach(() => {
  jest.mocked(searchBooks).mockReset().mockResolvedValue([RANGE]);
});

describe("finding a book online while editing it", () => {
  it("searches only when asked, for what is typed in the form", async () => {
    await open();
    await fireEvent.changeText(screen.getByDisplayValue("Rnge"), "Range");
    expect(searchBooks).not.toHaveBeenCalled();

    await press("Find online");

    expect(searchBooks).toHaveBeenCalledTimes(1);
    expect(searchBooks).toHaveBeenCalledWith(
      "Range",
      expect.objectContaining({ isComplete: true }),
    );
  });

  it("includes a known author in the search", async () => {
    await open({ title: "Range", author: "David Epstein" });
    await press("Find online");
    expect(searchBooks).toHaveBeenCalledWith(
      "Range David Epstein",
      expect.anything(),
    );
  });

  it("fills in the chosen book and saves it only on save", async () => {
    await open({
      genre: "Science",
      description: "Mine",
      isbn: "9780735214484",
      insightIds: ["i1"],
    });
    await press("Find online");
    await press("Range by David Epstein");

    expect(screen.getByDisplayValue("Range")).toBeTruthy();
    expect(screen.getByDisplayValue("David Epstein")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Range by David Epstein" }),
    ).toBeNull();
    expect(book().title).toBe("Rnge");

    await pressHeaderRight();
    expect(book()).toMatchObject({
      ...RANGE,
      id: "b1",
      genre: "Science",
      description: "Mine",
      isbn: "9780735214484",
      insightIds: ["i1"],
    });
  });

  it("keeps details the chosen book lacks", async () => {
    await open({
      author: "Me",
      cover: "https://x/old.jpg",
      pageCount: 10,
    });
    jest.mocked(searchBooks).mockResolvedValue([{ title: "Range" }]);
    await press("Find online");
    await press("Range");
    await pressHeaderRight();
    expect(book()).toMatchObject({
      title: "Range",
      author: "Me",
      cover: "https://x/old.jpg",
      pageCount: 10,
    });
  });

  it("fills in an empty description", async () => {
    await open({ description: " " });
    await press("Find online");
    await press("Range by David Epstein");
    await pressHeaderRight();
    expect(book().description).toBe("Generalists win.");
  });

  it.each([
    ["Another story.", "Another story."],
    [undefined, undefined],
  ])("replaces a wrong pick's description with %p", async (next, saved) => {
    await open();
    await press("Find online");
    await press("Range by David Epstein");
    jest
      .mocked(searchBooks)
      .mockResolvedValue([{ title: "Other", description: next }]);
    await press("Find online");
    await press("Other");
    await pressHeaderRight();
    expect(book().title).toBe("Other");
    expect(book().description).toBe(saved);
  });

  it("keeps a filled-in description the reader has edited", async () => {
    await open();
    await press("Find online");
    await press("Range by David Epstein");
    await fireEvent.changeText(
      screen.getByTestId("book-description-input"),
      "My words",
    );
    await press("Find online");
    await press("Range by David Epstein");
    await pressHeaderRight();
    expect(book().description).toBe("My words");
  });

  it("shortens a very long description so the book can be saved", async () => {
    await open();
    const description = "a".repeat(MAX_BOOK_DESCRIPTION_CHARS + 5);
    jest
      .mocked(searchBooks)
      .mockResolvedValue([{ title: "Range", description }]);
    await press("Find online");
    await press("Range");
    await pressHeaderRight();
    expect(book().description).toHaveLength(MAX_BOOK_DESCRIPTION_CHARS);
  });

  it("shortens a very long title so the book can be saved", async () => {
    await open();
    jest
      .mocked(searchBooks)
      .mockResolvedValue([{ title: "a".repeat(MAX_BOOK_TITLE_CHARS + 5) }]);
    await press("Find online");
    await press("a".repeat(MAX_BOOK_TITLE_CHARS + 5));
    await pressHeaderRight();
    expect(book().title).toHaveLength(MAX_BOOK_TITLE_CHARS);
  });

  it("says when nothing is found", async () => {
    await open();
    jest.mocked(searchBooks).mockResolvedValue([]);
    await press("Find online");
    expect(screen.getByText(/No books found/)).toBeTruthy();
  });

  it("can still be edited by hand when offline", async () => {
    await open();
    jest.mocked(searchBooks).mockRejectedValue(new Error("Offline"));
    await press("Find online");
    expect(screen.getByText(/couldn’t search online/)).toBeTruthy();

    await fireEvent.changeText(screen.getByDisplayValue("Rnge"), "Range");
    await pressHeaderRight();
    expect(book().title).toBe("Range");
  });
});
