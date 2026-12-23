import {
  buildSearchQuery,
  createBook,
  findInLibrary,
  isBookBarcode,
  lookupIsbn,
  searchBooks,
} from "@/utils/bookLookup";
import { MAX_BOOK_DESCRIPTION_CHARS } from "@/utils/contants";
import { makeBook } from "@/test-utils/factories";

const fetchMock = jest.fn();
const originalFetch = global.fetch;

const respond = (body: unknown, ok = true) =>
  Promise.resolve({ ok, status: ok ? 200 : 500, json: async () => body });

/** Never answers, but fails when aborted, like the real fetch. */
const hang = (_url: string, init?: RequestInit) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new Error("Aborted")));
  });

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  global.fetch = originalFetch;
});

describe("buildSearchQuery", () => {
  it.each([
    ["atomic hab", "atomic hab*"],
    ["four thousand w", "four thousand"],
    ["deep work ", "deep work"],
    ["Sapiens: A Brief", "Sapiens A Brief*"],
    ["what? (really)", "what really*"],
    ["don't make me think", "don't make me think*"],
    ["Atómové náv", "Atómové náv*"],
    ["ab", null],
    ["?:*", null],
    ["   ", null],
  ])("turns %j into %j", (text, query) => {
    expect(buildSearchQuery(text)).toBe(query);
  });
});

it("searches for a complete title as it is", () => {
  expect(buildSearchQuery("Deep Work", true)).toBe("Deep Work");
});

describe("isBookBarcode", () => {
  it.each([
    ["9780735211292", true],
    ["9791032305690", true],
    ["9790060115615", false], // sheet music
    ["5901234123457", false],
    ["978073521129", false],
  ])("%s: %s", (code, expected) => {
    expect(isBookBarcode(code)).toBe(expected);
  });
});

describe("searchBooks", () => {
  it("asks Open Library and identifies the app, not the reader", async () => {
    fetchMock.mockReturnValue(
      respond({
        docs: [
          {
            title: "Atomic Habits",
            author_name: ["James Clear", "Someone Else"],
            cover_i: 5,
            number_of_pages_median: 320,
          },
          { title: "No Details" },
        ],
      }),
    );

    const results = await searchBooks("atomic hab");

    const [url, init] = fetchMock.mock.calls[0];
    const { origin, pathname, searchParams } = new URL(url);
    expect(origin + pathname).toBe("https://openlibrary.org/search.json");
    expect(searchParams.get("q")).toBe("atomic hab*");
    expect(searchParams.get("limit")).toBe("10");
    // Without `key`, Open Library fails when asked for descriptions.
    expect(searchParams.get("fields")).toBe(
      "key,title,author_name,cover_i,number_of_pages_median,description",
    );
    expect(init.headers).toEqual({
      "User-Agent": "Readnest (info@bitloom.sk)",
    });
    expect(results).toEqual([
      {
        title: "Atomic Habits",
        author: "James Clear",
        cover: "https://covers.openlibrary.org/b/id/5-M.jpg",
        pageCount: 320,
      },
      { title: "No Details" },
    ]);
  });

  // A backup holding any other page count can't be imported.
  it.each([
    [320.5, 321],
    [0, undefined],
    ["320", undefined],
  ])("saves a page count of %p as %p", async (found, saved) => {
    fetchMock.mockReturnValue(
      respond({ docs: [{ title: "Range", number_of_pages_median: found }] }),
    );
    const [result] = await searchBooks("range");
    expect(result.pageCount).toBe(saved);
  });

  it.each([
    ["One.\r\n\r\nTwo. ", "One.\n\nTwo."],
    [
      "Story.\r\n\r\n----------\r\nAlso contained in:\r\n[X](https://x)",
      "Story.",
    ],
    ["Scary. ([source](https://x.com/it.html))\r\n", "Scary."],
    ["Magic.\r\n\r\n([source][1])\r\n\r\n  [1]: https://x.com/a/", "Magic."],
    ["Fear.\r\n[Source][1]\r\n\r\n\r\n[1]: https://x.com", "Fear."],
    [
      "[Homage][1] is by [George Orwell](https://x.com/G_(writer)).\r\n\r\n[1]: http://x.com",
      "Homage is by George Orwell.",
    ],
    ["[The author's] purpose.[2] Next.", "[The author's] purpose.[2] Next."],
    ["  ", undefined],
    [{ value: "Text" }, undefined],
    [undefined, undefined],
  ])("reads the description %j", async (found, saved) => {
    fetchMock.mockReturnValue(
      respond({ docs: [{ title: "Range", description: found }] }),
    );
    const [result] = await searchBooks("range");
    expect(result.description).toBe(saved);
  });

  it("shortens a long description to what a book can hold", async () => {
    const description = "a".repeat(MAX_BOOK_DESCRIPTION_CHARS + 100);
    fetchMock.mockReturnValue(
      respond({ docs: [{ title: "Range", description }] }),
    );
    const [result] = await searchBooks("range");
    expect(result.description).toHaveLength(MAX_BOOK_DESCRIPTION_CHARS);
  });

  it("moves summaries and workbooks below real books", async () => {
    const titles = [
      "Summary of Deep Work",
      "SUMMARY : Deep Work",
      "Companion Workbook : Deep Work",
      "Workbook for Deep Work",
      "Deep Work",
    ];
    fetchMock.mockReturnValue(
      respond({ docs: titles.map((title) => ({ title })) }),
    );
    expect((await searchBooks("deep work"))[0].title).toBe("Deep Work");
  });

  it("doesn't call out when there is nothing to search for", async () => {
    expect(await searchBooks("?")).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails when Open Library answers with an error", async () => {
    fetchMock.mockReturnValue(respond({}, false));
    await expect(searchBooks("atomic")).rejects.toThrow();
  });

  it("gives up after 6 seconds", async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(hang);
    const search = expect(searchBooks("atomic")).rejects.toThrow();
    jest.advanceTimersByTime(6000);
    await search;
    jest.useRealTimers();
  });

  it("stops when the caller cancels", async () => {
    fetchMock.mockImplementation(hang);
    const controller = new AbortController();
    const search = expect(
      searchBooks("atomic", { signal: controller.signal }),
    ).rejects.toThrow();
    controller.abort();
    await search;
  });
});

describe("lookupIsbn", () => {
  const ISBN = "9780735211292";
  const FULL = {
    [`ISBN:${ISBN}`]: {
      title: "Atomic Habits",
      authors: [{ name: "James Clear" }],
      number_of_pages: 320,
      cover: { medium: "http://covers.openlibrary.org/b/id/7-M.jpg" },
    },
  };

  type Answers = { record?: unknown; byIsbn?: unknown; byTitle?: unknown };

  /** An Error rejects, a function runs as is, anything else is the body. */
  const answer = ({ record = {}, byIsbn, byTitle }: Answers) =>
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      const { pathname, searchParams } = new URL(url);
      const body =
        pathname === "/api/books"
          ? record
          : searchParams.get("q") === `isbn:${ISBN}`
            ? (byIsbn ?? { docs: [] })
            : (byTitle ?? { docs: [] });
      if (body instanceof Error) return Promise.reject(body);
      return typeof body === "function" ? body(url, init) : respond(body);
    });

  it("reads a full record", async () => {
    answer({ record: FULL });
    expect(await lookupIsbn(ISBN)).toEqual({
      title: "Atomic Habits",
      author: "James Clear",
      pageCount: 320,
      cover: "https://covers.openlibrary.org/b/id/7-M.jpg",
      isbn: ISBN,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("adds the description found by ISBN", async () => {
    answer({
      record: FULL,
      byIsbn: { docs: [{ title: "Atomic Habits", description: "Tiny." }] },
    });
    expect((await lookupIsbn(ISBN))?.description).toBe("Tiny.");
  });

  it("finds the book when the description search fails", async () => {
    answer({ record: FULL, byIsbn: new Error("500") });
    const result = await lookupIsbn(ISBN);
    expect(result?.title).toBe("Atomic Habits");
    expect(result?.description).toBeUndefined();
  });

  it("waits at most 2.5 seconds for a description", async () => {
    jest.useFakeTimers();
    answer({ record: FULL, byIsbn: hang });
    const lookup = lookupIsbn(ISBN);
    await jest.advanceTimersByTimeAsync(2500);
    expect((await lookup)?.title).toBe("Atomic Habits");
    jest.useRealTimers();
  });

  it("fills in a missing author and cover from a title search", async () => {
    answer({
      record: { [`ISBN:${ISBN}`]: { title: "Atomic Habits" } },
      byTitle: {
        docs: [
          { title: "Atomic Habits", author_name: ["James Clear"], cover_i: 5 },
        ],
      },
    });
    expect(await lookupIsbn(ISBN)).toEqual({
      title: "Atomic Habits",
      author: "James Clear",
      cover: "https://covers.openlibrary.org/b/id/5-M.jpg",
      isbn: ISBN,
    });
  });

  it("doesn't borrow details from a different book", async () => {
    answer({
      record: { [`ISBN:${ISBN}`]: { title: "Range" } },
      byTitle: { docs: [{ title: "Range Rover", author_name: ["A"] }] },
    });
    expect(await lookupIsbn(ISBN)).toEqual({ title: "Range", isbn: ISBN });
  });

  it("doesn't borrow a description from a book with the same title", async () => {
    answer({
      record: {
        [`ISBN:${ISBN}`]: {
          title: "Range",
          authors: [{ name: "David Epstein" }],
        },
      },
      byIsbn: new Error("500"),
      byTitle: {
        docs: [
          {
            title: "Range",
            author_name: ["Someone Else"],
            description: "A cowboy novel.",
          },
        ],
      },
    });
    const result = await lookupIsbn(ISBN);
    expect(result?.author).toBe("David Epstein");
    expect(result?.description).toBeUndefined();
  });

  it("still returns the title when that search fails", async () => {
    answer({
      record: { [`ISBN:${ISBN}`]: { title: "Range" } },
      byTitle: new Error("Offline"),
    });
    expect(await lookupIsbn(ISBN)).toEqual({ title: "Range", isbn: ISBN });
  });

  it("returns null for an unknown book and fails when offline", async () => {
    answer({ record: {} });
    expect(await lookupIsbn(ISBN)).toBeNull();

    answer({ record: new Error("Offline"), byIsbn: new Error("Offline") });
    await expect(lookupIsbn(ISBN)).rejects.toThrow("Offline");
  });
});

describe("findInLibrary", () => {
  const books = [
    makeBook({ id: "a", title: "Atómové návyky!", author: "James Clear" }),
    makeBook({ id: "b", title: "Range", author: "X", isbn: "9780735214484" }),
  ];

  it("matches by ISBN", () => {
    expect(
      findInLibrary(books, { title: "Other", isbn: "9780735214484" })?.id,
    ).toBe("b");
  });

  it("matches title and author, ignoring case, accents and punctuation", () => {
    expect(
      findInLibrary(books, { title: "atomove navyky", author: "James  clear" })
        ?.id,
    ).toBe("a");
  });

  it("doesn't match another author's book", () => {
    expect(
      findInLibrary(books, { title: "Range", author: "Someone" }),
    ).toBeUndefined();
  });
});

describe("createBook", () => {
  it("fills in what is missing", () => {
    expect(createBook({ title: " Range " }, "reading")).toMatchObject({
      title: "Range",
      author: "Unknown",
      genre: "Unknown",
      status: "reading",
      finishedAt: null,
      insightIds: [],
    });
  });

  it("saves the description", () => {
    const book = createBook({ title: "Range", description: "Text" }, "to-read");
    expect(book.description).toBe("Text");
  });

  it("keeps lengths the edit form accepts", () => {
    const book = createBook(
      { title: "t".repeat(200), author: "a".repeat(200), pageCount: 9 },
      "to-read",
    );
    expect(book.title).toHaveLength(120);
    expect(book.author).toHaveLength(80);
    expect(book.pageCount).toBe(9);
  });
});
