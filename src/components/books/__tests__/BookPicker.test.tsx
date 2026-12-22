import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { BookPicker } from "../BookPicker";
import { lookupIsbn, searchBooks, type BookResult } from "@/utils/bookLookup";
import { useBooksStore } from "@/store/booksStore";
import { makeBook, resetFactoryCounter } from "@/test-utils/factories";

jest.mock("@/utils/bookLookup", () => ({
  ...jest.requireActual("@/utils/bookLookup"),
  searchBooks: jest.fn(),
  lookupIsbn: jest.fn(),
}));

const ISBN = "9780735211292";
const onPick = jest.fn();

const type = async (text: string) =>
  await fireEvent.changeText(
    screen.getByLabelText("Book title or author"),
    text,
  );
const wait = async (ms: number) =>
  await act(async () => jest.advanceTimersByTime(ms));
const press = async (name: string | RegExp) =>
  await fireEvent.press(screen.getByRole("button", { name }));
const scanBarcode = async () => {
  await press("Scan barcode");
  await act(async () =>
    screen.getByTestId("camera").props.onBarcodeScanned({ data: ISBN }),
  );
};
const books = () => useBooksStore.getState().books;

beforeEach(() => {
  jest.useFakeTimers();
  resetFactoryCounter();
  jest.clearAllMocks();
  jest.mocked(searchBooks).mockResolvedValue([]);
  useBooksStore.setState({
    books: [
      makeBook({ id: "atomic", title: "Atomic Habits", author: "James Clear" }),
    ],
    hasHydrated: true,
  });
});

afterEach(() => jest.useRealTimers());

const renderPicker = async (props = {}) =>
  await render(
    <BookPicker newBookStatus="reading" onPick={onPick} {...props} />,
  );

describe("BookPicker", () => {
  it("shows library matches before the online search answers", async () => {
    jest.mocked(searchBooks).mockReturnValue(new Promise(() => {}));
    await renderPicker();
    await type("clear atom");
    await press("Atomic Habits by James Clear");
    expect(onPick).toHaveBeenCalledWith("atomic");
  });

  it("adds a typed title when the search fails", async () => {
    jest.mocked(searchBooks).mockRejectedValue(new Error("Offline"));
    await renderPicker();
    await type("Range");
    await wait(400);
    expect(screen.getByText(/couldn’t search online/i)).toBeTruthy();

    await press("Add “Range” as a new book");

    expect(books()).toHaveLength(2);
    expect(books()[0]).toMatchObject({ title: "Range", status: "reading" });
    expect(onPick).toHaveBeenCalledWith(books()[0].id);
  });

  it("adds a book once when tapped twice", async () => {
    await renderPicker();
    await type("Range");
    const add = screen.getByRole("button", { name: /Add “Range”/ });
    await fireEvent.press(add);
    await fireEvent.press(add);
    expect(books()).toHaveLength(2);
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it("waits for a pause in typing before searching", async () => {
    await renderPicker();
    await type("Ran");
    await wait(200);
    await type("Range");
    await wait(400);
    expect(searchBooks).toHaveBeenCalledTimes(1);
    expect(searchBooks).toHaveBeenCalledWith("Range", expect.anything());
  });

  it("ignores an answer to an earlier search", async () => {
    let answerFirst: (results: BookResult[]) => void = () => {};
    jest
      .mocked(searchBooks)
      .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
      .mockResolvedValueOnce([{ title: "Deep Work" }]);
    await renderPicker();
    await type("Range");
    await wait(400);
    await type("Deep Work");
    await wait(400);
    await act(async () => answerFirst([{ title: "Range Rover" }]));

    expect(screen.getByText("Deep Work")).toBeTruthy();
    expect(screen.queryByText("Range Rover")).toBeNull();
  });

  it("saves an online result with its details", async () => {
    jest.mocked(searchBooks).mockResolvedValue([
      {
        title: "Range",
        author: "David Epstein",
        cover: "https://x/1.jpg",
        pageCount: 339,
      },
    ]);
    await renderPicker({ newBookStatus: "to-read" });
    await type("Rang");
    await wait(400);
    await press("Range by David Epstein");
    expect(books()[0]).toMatchObject({
      title: "Range",
      author: "David Epstein",
      cover: "https://x/1.jpg",
      pageCount: 339,
      status: "to-read",
    });
  });

  it("picks the library's book instead of adding it twice", async () => {
    jest
      .mocked(searchBooks)
      .mockResolvedValue([{ title: "ATOMIC HABITS", author: "James Clear" }]);
    await renderPicker();
    await type("xyz");
    await wait(400);
    await press("ATOMIC HABITS by James Clear");
    expect(books()).toHaveLength(1);
    expect(onPick).toHaveBeenCalledWith("atomic");
  });

  describe("barcode", () => {
    it("shows the book and adds it", async () => {
      jest.mocked(lookupIsbn).mockResolvedValue({
        title: "Range",
        author: "David Epstein",
        isbn: ISBN,
      });
      await renderPicker();
      await scanBarcode();
      expect(screen.getByText("Range")).toBeTruthy();
      await press("Add book");
      expect(books()[0]).toMatchObject({ title: "Range", isbn: ISBN });
    });

    it("picks a book already in the library without looking it up", async () => {
      useBooksStore.setState({ books: [makeBook({ id: "mine", isbn: ISBN })] });
      await renderPicker();
      await scanBarcode();
      expect(onPick).toHaveBeenCalledWith("mine");
      expect(lookupIsbn).not.toHaveBeenCalled();
    });

    it.each([
      ["unknown", () => Promise.resolve(null)],
      ["offline", () => Promise.reject(new Error("Offline"))],
    ])("asks for the title and keeps the ISBN: %s", async (_name, answer) => {
      jest.mocked(lookupIsbn).mockImplementation(answer);
      await renderPicker();
      await scanBarcode();
      await fireEvent.changeText(screen.getByLabelText("Book title"), "Range");
      await press("Add book");
      expect(books()[0]).toMatchObject({ title: "Range", isbn: ISBN });
    });
  });
});
