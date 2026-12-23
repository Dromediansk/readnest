import { randomUUID } from "expo-crypto";

import type { Book, BookStatus } from "@/types/book";
import {
  MAX_BOOK_AUTHOR_CHARS,
  MAX_BOOK_DESCRIPTION_CHARS,
  MAX_BOOK_TITLE_CHARS,
} from "@/utils/contants";

const API = "https://openlibrary.org";
const TIMEOUT_MS = 6000;
// A scanned book is shown without its description rather than late.
const DESCRIPTION_TIMEOUT_MS = 2500;
const MAX_RESULTS = 10;
// Without `key`, Open Library fails when asked for descriptions.
const SEARCH_FIELDS =
  "key,title,author_name,cover_i,number_of_pages_median,description";
const MIN_WORD_CHARS = 3;
// Open Library asks apps to say who they are. Nothing here is about the reader.
const HEADERS = { "User-Agent": "Readnest (info@bitloom.sk)" };

export type BookResult = {
  title: string;
  author?: string;
  cover?: string;
  pageCount?: number;
  isbn?: string;
  description?: string;
};

type SearchDoc = {
  title: string;
  author_name?: string[];
  cover_i?: number;
  number_of_pages_median?: number;
  description?: unknown;
};

type IsbnRecord = {
  title: string;
  authors?: { name: string }[];
  cover?: { medium?: string };
  number_of_pages?: number;
};

/** Books use 978 and 979. 9790 is sheet music. */
export const isBookBarcode = (code: string): boolean =>
  /^(978\d|979[1-9])\d{9}$/.test(code);

/**
 * Open Library only matches whole words, so a half-typed last word needs a
 * wildcard. Very short ones time out there and are left out instead.
 */
export const buildSearchQuery = (
  text: string,
  isComplete = /\s$/.test(text),
): string | null => {
  const words = text
    .replace(/[^\p{L}\p{M}\p{N}'’\s-]/gu, " ")
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
  if (words.join(" ").length < MIN_WORD_CHARS) return null;

  if (isComplete) return words.join(" ");

  const last = words[words.length - 1];
  const rest = words.slice(0, -1);
  if (last.length >= MIN_WORD_CHARS) return [...rest, `${last}*`].join(" ");
  return rest.join(" ") || null;
};

const fetchJson = async (
  url: string,
  signal?: AbortSignal,
  timeoutMs = TIMEOUT_MS,
) => {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);
  if (signal?.aborted) abort();
  signal?.addEventListener("abort", abort);

  try {
    const response = await fetch(url, {
      headers: HEADERS,
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Open Library: ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
};

/** Backups accept only whole page counts above 0. */
const toPageCount = (pages: unknown): { pageCount?: number } => {
  const pageCount = typeof pages === "number" ? Math.round(pages) : 0;
  return pageCount > 0 ? { pageCount } : {};
};

/** Open Library writes links in Markdown. The app shows plain text. */
const removeLinks = (text: string) =>
  text
    // Link addresses on their own line: "[1]: https://…"
    .replace(/^[ \t]*\[\w+\]:[ \t]*\S+.*$/gm, "")
    // Credits: "([source](https://…))" or "[Source][1]"
    .replace(/\(?\[source\](?:\[\w+\]|\([^\s)]*\))\)?/gi, "")
    // Other links keep their words: "[Title][1]" or "[Title](https://…)"
    .replace(
      /\[([^[\]]+)\](?:\[\w+\]|\(https?:(?:[^\s()]|\([^\s()]*\))*\))/g,
      "$1",
    );

/** Some descriptions end with a list of links below a line of dashes. */
const toDescription = (text: unknown): { description?: string } => {
  if (typeof text !== "string") return {};
  const prose = text
    .replace(/\r\n/g, "\n")
    .replace(/\n\s*-{3,}[\s\S]*$/, "");
  const description = removeLinks(prose)
    .trim()
    .slice(0, MAX_BOOK_DESCRIPTION_CHARS)
    .trim();
  return description ? { description } : {};
};

const toResult = (doc: SearchDoc): BookResult => ({
  title: doc.title,
  ...(doc.author_name?.[0] && { author: doc.author_name[0] }),
  ...(doc.cover_i && {
    cover: `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`,
  }),
  ...toPageCount(doc.number_of_pages_median),
  ...toDescription(doc.description),
});

const isCompanion = ({ title }: BookResult) =>
  /^(summary|workbook)\b|companion workbook/i.test(title);

const runSearch = async (
  query: string,
  signal?: AbortSignal,
  timeoutMs?: number,
): Promise<BookResult[]> => {
  const params = new URLSearchParams({
    q: query,
    fields: SEARCH_FIELDS,
    limit: String(MAX_RESULTS),
  });
  const { docs } = (await fetchJson(
    `${API}/search.json?${params}`,
    signal,
    timeoutMs,
  )) as {
    docs: SearchDoc[];
  };
  const results = docs.map(toResult);
  return [
    ...results.filter((result) => !isCompanion(result)),
    ...results.filter(isCompanion),
  ];
};

type SearchOptions = {
  signal?: AbortSignal;
  /** The text is a whole title, not something still being typed. */
  isComplete?: boolean;
};

export const searchBooks = async (
  text: string,
  { signal, isComplete }: SearchOptions = {},
): Promise<BookResult[]> => {
  const query = buildSearchQuery(text, isComplete);
  return query ? runSearch(query, signal) : [];
};

const normalize = (value: string | undefined) =>
  (value ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toLowerCase();

/** The ISBN record has no description, but a search by ISBN does. */
const findDescription = async (
  isbn: string,
  signal?: AbortSignal,
): Promise<{ description?: string }> => {
  try {
    const [match] = await runSearch(
      `isbn:${isbn}`,
      signal,
      DESCRIPTION_TIMEOUT_MS,
    );
    return match?.description ? { description: match.description } : {};
  } catch {
    return {};
  }
};

/** null = Open Library doesn't know the book. Fails when offline. */
export const lookupIsbn = async (
  isbn: string,
  signal?: AbortSignal,
): Promise<BookResult | null> => {
  const descriptionSearch = findDescription(isbn, signal);
  const key = `ISBN:${isbn}`;
  const params = new URLSearchParams({
    bibkeys: key,
    format: "json",
    jscmd: "data",
  });
  const records = (await fetchJson(
    `${API}/api/books?${params}`,
    signal,
  )) as Record<string, IsbnRecord>;
  const record = records[key];
  if (!record) return null;

  const author = record.authors?.[0]?.name;
  const cover = record.cover?.medium?.replace(/^http:/, "https:");
  const result: BookResult = {
    title: record.title,
    ...(author && { author }),
    ...(cover && { cover }),
    ...toPageCount(record.number_of_pages),
    isbn,
  };
  if (author && cover) return { ...result, ...(await descriptionSearch) };

  try {
    const matches = await searchBooks(record.title, {
      signal,
      isComplete: true,
    });
    const match = matches.find(
      ({ title }) => normalize(title) === normalize(record.title),
    );
    // A title match may be another book, so its description isn't used.
    const { description: _, ...details } = match ?? {};
    return { ...details, ...result, ...(await descriptionSearch) };
  } catch {
    return { ...result, ...(await descriptionSearch) };
  }
};

export const findInLibrary = (
  books: Book[],
  result: BookResult,
): Book | undefined =>
  books.find((book) => !!result.isbn && book.isbn === result.isbn) ??
  books.find(
    (book) =>
      normalize(book.title) === normalize(result.title) &&
      normalize(book.author) === normalize(result.author ?? "Unknown"),
  );

export const searchLibrary = (books: Book[], text: string): Book[] => {
  const words = normalize(text).split(" ").filter(Boolean);
  return books.filter((book) => {
    const haystack = `${normalize(book.title)} ${normalize(book.author)}`;
    return words.every((word) => haystack.includes(word));
  });
};

/** Trims an online title and author to what a saved book can hold. */
export const fitToLimits = ({ title, author }: BookResult) => ({
  title: title.trim().slice(0, MAX_BOOK_TITLE_CHARS),
  author: author?.trim().slice(0, MAX_BOOK_AUTHOR_CHARS) || undefined,
});

export const createBook = (result: BookResult, status: BookStatus): Book => {
  const now = new Date().toISOString();
  const { title, author = "Unknown" } = fitToLimits(result);
  return {
    id: randomUUID(),
    title,
    author,
    genre: "Unknown",
    status,
    createdAt: now,
    updatedAt: now,
    finishedAt: null,
    insightIds: [],
    ...(result.cover && { cover: result.cover }),
    ...(result.isbn && { isbn: result.isbn }),
    ...(result.pageCount && { pageCount: result.pageCount }),
    ...(result.description && { description: result.description }),
  };
};
