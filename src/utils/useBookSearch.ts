import { useCallback, useEffect, useRef, useState } from "react";

import type { Book } from "@/types/book";
import { searchBooks, type BookResult } from "./bookLookup";
import { getKnownAuthor } from "./helpers";

type BookSearch = {
  state: "idle" | "searching" | "done" | "failed";
  results: BookResult[];
};

export const getBookQuery = (book: Pick<Book, "title" | "author">): string =>
  `${book.title} ${getKnownAuthor(book)}`.trim();

/** One online search at a time, for a whole title. A new one replaces the last. */
export const useBookSearch = () => {
  const [search, setSearch] = useState<BookSearch>({
    state: "idle",
    results: [],
  });
  const pending = useRef<AbortController>(null);
  useEffect(() => () => pending.current?.abort(), []);

  const run = useCallback((query: string) => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const finish = (next: BookSearch) => {
      if (!controller.signal.aborted) setSearch(next);
    };
    setSearch({ state: "searching", results: [] });
    searchBooks(query, { signal: controller.signal, isComplete: true }).then(
      (results) => finish({ state: "done", results }),
      () => finish({ state: "failed", results: [] }),
    );
  }, []);

  return { ...search, run };
};
