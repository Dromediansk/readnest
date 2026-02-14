import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { makeBook, makeInsight, resetFactoryCounter } from "@/test-utils/factories";

beforeEach(() => {
  resetFactoryCounter();
  useBooksStore.setState({ books: [], hasHydrated: true });
  useInsightsStore.setState({ insights: [], hasHydrated: true });
});

describe("booksStore", () => {
  describe("addBook", () => {
    it("prepends a book to the books array", () => {
      const book = makeBook({ id: "bk-1" });
      useBooksStore.getState().addBook(book);

      const { books } = useBooksStore.getState();
      expect(books).toHaveLength(1);
      expect(books[0].id).toBe("bk-1");
    });

    it("adds new books to the front", () => {
      const book1 = makeBook({ id: "bk-1" });
      const book2 = makeBook({ id: "bk-2" });
      useBooksStore.getState().addBook(book1);
      useBooksStore.getState().addBook(book2);

      const { books } = useBooksStore.getState();
      expect(books).toHaveLength(2);
      expect(books[0].id).toBe("bk-2");
      expect(books[1].id).toBe("bk-1");
    });
  });

  describe("updateBook", () => {
    it("updates the matching book by id", () => {
      const book = makeBook({ id: "bk-1", title: "Old Title" });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      useBooksStore.getState().updateBook("bk-1", { title: "New Title" });

      const updated = useBooksStore.getState().books[0];
      expect(updated.title).toBe("New Title");
    });

    it("sets updatedAt to current timestamp", () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));

      const book = makeBook({ id: "bk-1" });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      useBooksStore.getState().updateBook("bk-1", { title: "Updated" });

      const updated = useBooksStore.getState().books[0];
      expect(updated.updatedAt).toBe("2026-01-01T00:00:00.000Z");

      jest.useRealTimers();
    });

    it("does not modify other books", () => {
      const book1 = makeBook({ id: "bk-1", title: "Book 1" });
      const book2 = makeBook({ id: "bk-2", title: "Book 2" });
      useBooksStore.setState({ books: [book1, book2], hasHydrated: true });

      useBooksStore.getState().updateBook("bk-1", { title: "Modified" });

      const books = useBooksStore.getState().books;
      expect(books[1].title).toBe("Book 2");
    });
  });

  describe("removeBook", () => {
    it("removes the book with the given id", () => {
      const book = makeBook({ id: "bk-1" });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      useBooksStore.getState().removeBook("bk-1");

      expect(useBooksStore.getState().books).toHaveLength(0);
    });

    it("cascades: removes insights belonging to the book from insightsStore", () => {
      const book = makeBook({ id: "bk-1", insightIds: ["ins-1", "ins-2"] });
      useBooksStore.setState({ books: [book], hasHydrated: true });
      useInsightsStore.setState({
        insights: [
          makeInsight({ id: "ins-1", bookId: "bk-1" }),
          makeInsight({ id: "ins-2", bookId: "bk-1" }),
          makeInsight({ id: "ins-3", bookId: "bk-other" }),
        ],
        hasHydrated: true,
      });

      useBooksStore.getState().removeBook("bk-1");

      const remaining = useInsightsStore.getState().insights;
      expect(remaining).toHaveLength(1);
      expect(remaining[0].id).toBe("ins-3");
    });

    it("does not affect other books", () => {
      const book1 = makeBook({ id: "bk-1" });
      const book2 = makeBook({ id: "bk-2" });
      useBooksStore.setState({ books: [book1, book2], hasHydrated: true });

      useBooksStore.getState().removeBook("bk-1");

      const books = useBooksStore.getState().books;
      expect(books).toHaveLength(1);
      expect(books[0].id).toBe("bk-2");
    });
  });

  describe("getBookById", () => {
    it("returns the book with matching id", () => {
      const book = makeBook({ id: "bk-1", title: "Found" });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      expect(useBooksStore.getState().getBookById("bk-1")?.title).toBe(
        "Found",
      );
    });

    it("returns undefined if no match", () => {
      expect(
        useBooksStore.getState().getBookById("nonexistent"),
      ).toBeUndefined();
    });
  });

  describe("setBooks", () => {
    it("replaces the entire books array", () => {
      const books = [makeBook({ id: "bk-1" }), makeBook({ id: "bk-2" })];
      useBooksStore.getState().setBooks(books);

      expect(useBooksStore.getState().books).toHaveLength(2);
    });
  });
});
