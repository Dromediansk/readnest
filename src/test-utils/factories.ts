import type { Book } from "@/types/book";
import type { Insight } from "@/types/insight";

let counter = 0;

export const makeBook = (overrides: Partial<Book> = {}): Book => ({
  id: `book-${++counter}`,
  title: "Test Book",
  author: "Test Author",
  genre: "Fiction",
  status: "to-read",
  createdAt: "2025-12-01T00:00:00.000Z",
  updatedAt: "2025-12-01T00:00:00.000Z",
  finishedAt: null,
  insightIds: [],
  ...overrides,
});

export const makeInsight = (overrides: Partial<Insight> = {}): Insight => ({
  id: `insight-${++counter}`,
  bookId: "book-1",
  content: "Test insight content",
  tags: ["test"],
  createdAt: "2025-12-15T00:00:00.000Z",
  ...overrides,
});

export const resetFactoryCounter = () => {
  counter = 0;
};
