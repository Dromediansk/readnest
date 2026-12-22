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

const type = (text: string) =>
  fireEvent.changeText(screen.getByLabelText("Book title or author"), text);
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const press = (name: string | RegExp) =>
  fireEvent.press(screen.getByRole("button", { name }));
const scanBarcode = async () => {
  press("Scan barcode");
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

const renderPicker = (props = {}) =>
  render(<BookPicker newBookStatus="reading" onPick={onPick} {...props} />);

describe("BookPicker", () => {
  it("shows library matches before the online search answers", () => {
    jest.mocked(searchBooks).mockReturnValue(new Promise(() => {}));
    renderPicker();
    type("clear atom");
    press("Atomic Habits by James Clear");
    expect(onPick).toHaveBeenCalledWith("atomic");
  });

  it("adds a typed title when the search fails", async () => {
    jest.mocked(searchBooks).mockRejectedValue(new Error("Offline"));
    renderPicker();
    type("Range");
    await wait(400);
    expect(screen.getByText(/couldn’t search online/i)).toBeTruthy();

    press("Add “Range” as a new book");

    expect(books()).toHaveLength(2);
    expect(books()[0]).toMatchObject({ title: "Range", status: "reading" });
    expect(onPick).toHaveBeenCalledWith(books()[0].id);
  });

  it("adds a book once when tapped twice", () => {
    renderPicker();
    type("Range");
    const add = screen.getByRole("button", { name: /Add “Range”/ });
    fireEvent.press(add);
    fireEvent.press(add);
    expect(books()).toHaveLength(2);
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it("waits for a pause in typing before searching", async () => {
    renderPicker();
    type("Ran");
    await wait(200);
    type("Range");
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
    renderPicker();
    type("Range");
    await wait(400);
    type("Deep Work");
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
    renderPicker({ newBookStatus: "to-read" });
    type("Rang");
    await wait(400);
    press("Range by David Epstein");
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
    renderPicker();
    type("xyz");
    await wait(400);
    press("ATOMIC HABITS by James Clear");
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
      renderPicker();
      await scanBarcode();
      expect(screen.getByText("Range")).toBeTruthy();
      press("Add book");
      expect(books()[0]).toMatchObject({ title: "Range", isbn: ISBN });
    });

    it("picks a book already in the library without looking it up", async () => {
      useBooksStore.setState({ books: [makeBook({ id: "mine", isbn: ISBN })] });
      renderPicker();
      await scanBarcode();
      expect(onPick).toHaveBeenCalledWith("mine");
      expect(lookupIsbn).not.toHaveBeenCalled();
    });

    it.each([
      ["unknown", () => Promise.resolve(null)],
      ["offline", () => Promise.reject(new Error("Offline"))],
    ])("asks for the title and keeps the ISBN: %s", async (_name, answer) => {
      jest.mocked(lookupIsbn).mockImplementation(answer);
      renderPicker();
      await scanBarcode();
      fireEvent.changeText(screen.getByLabelText("Book title"), "Range");
      press("Add book");
      expect(books()[0]).toMatchObject({ title: "Range", isbn: ISBN });
    });
  });
});
