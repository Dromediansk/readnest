import {
  makeBook,
  makeInsight,
  resetFactoryCounter,
} from "@/test-utils/factories";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import * as Sharing from "expo-sharing";
import { File } from "expo-file-system";

import {
  validateBackup,
  buildBackupData,
  exportData,
  mergeData,
  replaceData,
} from "../backup";
import type { BackupData } from "@/types/backup";

jest.mock("expo-application", () => ({
  nativeApplicationVersion: "1.0.0",
}));

jest.mock("expo-sharing", () => ({
  shareAsync: jest.fn(),
}));

jest.mock("expo-document-picker", () => ({
  getDocumentAsync: jest.fn(),
}));

jest.mock("expo-file-system", () => ({
  File: jest.fn(),
  Paths: { cache: "/mock-cache" },
}));

const buildValidBackup = (overrides: Partial<BackupData> = {}): BackupData => {
  const books = overrides.books ?? [makeBook({ id: "b1", insightIds: ["i1"] })];
  const insights = overrides.insights ?? [
    makeInsight({ id: "i1", bookId: "b1" }),
  ];

  return {
    meta: {
      app: "readnest",
      formatVersion: 1,
      exportedAt: "2026-01-01T00:00:00.000Z",
      appVersion: "1.0.0",
      bookCount: books.length,
      insightCount: insights.length,
      ...(overrides.meta ?? {}),
    },
    books,
    insights,
  };
};

beforeEach(() => {
  resetFactoryCounter();
  useBooksStore.setState({ books: [], hasHydrated: true });
  useInsightsStore.setState({ insights: [], hasHydrated: true });
});

describe("validateBackup", () => {
  it("accepts a valid backup", () => {
    const backup = buildValidBackup();
    const result = validateBackup(backup);
    expect(result.valid).toBe(true);
  });

  it("rejects non-object input", () => {
    const result = validateBackup("not an object");
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("Invalid backup file format");
    }
  });

  it("rejects null input", () => {
    const result = validateBackup(null);
    expect(result.valid).toBe(false);
  });

  it("rejects backup missing meta", () => {
    const result = validateBackup({ books: [], insights: [] });
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("Missing required fields");
    }
  });

  it("rejects backup with wrong app name", () => {
    const backup = buildValidBackup();
    (backup.meta as Record<string, unknown>).app = "other-app";
    const result = validateBackup(backup);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("not a Readnest backup");
    }
  });

  it("rejects unsupported format version", () => {
    const backup = buildValidBackup();
    backup.meta.formatVersion = 99;
    const result = validateBackup(backup);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("Unsupported backup format version");
    }
  });

  it("rejects mismatched book count", () => {
    const backup = buildValidBackup();
    backup.meta.bookCount = 999;
    const result = validateBackup(backup);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("Book count does not match");
    }
  });

  it("rejects mismatched insight count", () => {
    const backup = buildValidBackup();
    backup.meta.insightCount = 999;
    const result = validateBackup(backup);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("Insight count does not match");
    }
  });

  it("rejects books with missing required fields", () => {
    const book = makeBook({ id: "b1" });
    delete (book as Record<string, unknown>).title;
    const backup = buildValidBackup({
      books: [book],
      insights: [],
    });
    backup.meta.bookCount = 1;
    backup.meta.insightCount = 0;
    const result = validateBackup(backup);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain('missing required field "title"');
    }
  });

  it("rejects books with invalid status", () => {
    const book = makeBook({
      id: "b1",
      status: "invalid-status" as never,
    });
    const backup = buildValidBackup({ books: [book], insights: [] });
    backup.meta.bookCount = 1;
    backup.meta.insightCount = 0;
    const result = validateBackup(backup);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("invalid status");
    }
  });

  it("rejects books with invalid genre", () => {
    const book = makeBook({
      id: "b1",
      genre: "Imaginary" as never,
    });
    const backup = buildValidBackup({ books: [book], insights: [] });
    backup.meta.bookCount = 1;
    backup.meta.insightCount = 0;
    const result = validateBackup(backup);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("invalid genre");
    }
  });

  it("rejects insights with missing required fields", () => {
    const book = makeBook({ id: "b1", insightIds: ["i1"] });
    const insight = makeInsight({ id: "i1", bookId: "b1" });
    delete (insight as Record<string, unknown>).content;
    const backup = buildValidBackup({ books: [book], insights: [insight] });
    const result = validateBackup(backup);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain('missing required field "content"');
    }
  });

  it("rejects insights referencing non-existent books", () => {
    const book = makeBook({ id: "b1", insightIds: ["i1"] });
    const insight = makeInsight({ id: "i1", bookId: "non-existent" });
    const backup = buildValidBackup({ books: [book], insights: [insight] });
    const result = validateBackup(backup);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("references non-existent book");
    }
  });

  it("accepts backup with empty arrays", () => {
    const backup = buildValidBackup({ books: [], insights: [] });
    backup.meta.bookCount = 0;
    backup.meta.insightCount = 0;
    const result = validateBackup(backup);
    expect(result.valid).toBe(true);
  });

  it("rejects when books is not an array", () => {
    const backup = buildValidBackup();
    (backup as Record<string, unknown>).books = "not-an-array";
    const result = validateBackup(backup);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("must be arrays");
    }
  });

  it("rejects insights with non-array tags", () => {
    const book = makeBook({ id: "b1", insightIds: ["i1"] });
    const insight = makeInsight({ id: "i1", bookId: "b1" });
    (insight as Record<string, unknown>).tags = "not-an-array";
    const backup = buildValidBackup({ books: [book], insights: [insight] });
    const result = validateBackup(backup);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("invalid tags");
    }
  });
});

describe("buildBackupData", () => {
  it("builds backup with correct metadata", () => {
    const book = makeBook({ id: "b1" });
    const insight = makeInsight({ id: "i1", bookId: "b1" });

    useBooksStore.setState({ books: [book] });
    useInsightsStore.setState({ insights: [insight] });

    const backup = buildBackupData();

    expect(backup.meta.app).toBe("readnest");
    expect(backup.meta.formatVersion).toBe(1);
    expect(backup.meta.appVersion).toBe("1.0.0");
    expect(backup.meta.bookCount).toBe(1);
    expect(backup.meta.insightCount).toBe(1);
    expect(backup.meta.exportedAt).toBeDefined();
  });

  it("includes all books and insights", () => {
    const books = [makeBook({ id: "b1" }), makeBook({ id: "b2" })];
    const insights = [
      makeInsight({ id: "i1", bookId: "b1" }),
      makeInsight({ id: "i2", bookId: "b2" }),
    ];

    useBooksStore.setState({ books });
    useInsightsStore.setState({ insights });

    const backup = buildBackupData();

    expect(backup.books).toHaveLength(2);
    expect(backup.insights).toHaveLength(2);
    expect(backup.meta.bookCount).toBe(2);
    expect(backup.meta.insightCount).toBe(2);
  });

  it("handles empty library", () => {
    const backup = buildBackupData();

    expect(backup.books).toHaveLength(0);
    expect(backup.insights).toHaveLength(0);
    expect(backup.meta.bookCount).toBe(0);
    expect(backup.meta.insightCount).toBe(0);
  });

  it("produces valid backup that passes validation", () => {
    const book = makeBook({ id: "b1", insightIds: ["i1"] });
    const insight = makeInsight({ id: "i1", bookId: "b1" });

    useBooksStore.setState({ books: [book] });
    useInsightsStore.setState({ insights: [insight] });

    const backup = buildBackupData();
    const result = validateBackup(backup);
    expect(result.valid).toBe(true);
  });
});

describe("replaceData", () => {
  it("replaces all current books and insights with backup contents", () => {
    useBooksStore.setState({
      books: [makeBook({ id: "current-1" })],
    });
    useInsightsStore.setState({
      insights: [makeInsight({ id: "current-i", bookId: "current-1" })],
    });

    const backup: BackupData = {
      meta: {
        app: "readnest",
        formatVersion: 1,
        exportedAt: "2026-04-01T00:00:00.000Z",
        appVersion: "1.0.0",
        bookCount: 1,
        insightCount: 1,
      },
      books: [makeBook({ id: "imported-1", insightIds: ["imported-i"] })],
      insights: [makeInsight({ id: "imported-i", bookId: "imported-1" })],
    };

    replaceData(backup);

    expect(useBooksStore.getState().books).toEqual([
      expect.objectContaining({ id: "imported-1" }),
    ]);
    expect(useInsightsStore.getState().insights).toEqual([
      expect.objectContaining({ id: "imported-i" }),
    ]);
  });

  it("clears the library when replacing with an empty backup", () => {
    useBooksStore.setState({ books: [makeBook({ id: "b1" })] });
    useInsightsStore.setState({
      insights: [makeInsight({ id: "i1", bookId: "b1" })],
    });

    replaceData({
      meta: {
        app: "readnest",
        formatVersion: 1,
        exportedAt: "2026-04-01T00:00:00.000Z",
        appVersion: "1.0.0",
        bookCount: 0,
        insightCount: 0,
      },
      books: [],
      insights: [],
    });

    expect(useBooksStore.getState().books).toEqual([]);
    expect(useInsightsStore.getState().insights).toEqual([]);
  });
});

describe("mergeData", () => {
  const buildBackup = (
    books: BackupData["books"],
    insights: BackupData["insights"],
  ): BackupData => ({
    meta: {
      app: "readnest",
      formatVersion: 1,
      exportedAt: "2026-04-01T00:00:00.000Z",
      appVersion: "1.0.0",
      bookCount: books.length,
      insightCount: insights.length,
    },
    books,
    insights,
  });

  it("adds new books and insights without touching existing ones", () => {
    const existingBook = makeBook({ id: "existing-b" });
    const existingInsight = makeInsight({
      id: "existing-i",
      bookId: "existing-b",
    });
    useBooksStore.setState({ books: [existingBook] });
    useInsightsStore.setState({ insights: [existingInsight] });

    const newBook = makeBook({ id: "new-b" });
    const newInsight = makeInsight({ id: "new-i", bookId: "new-b" });

    const result = mergeData(buildBackup([newBook], [newInsight]));

    expect(result).toEqual({ booksAdded: 1, insightsAdded: 1 });
    const ids = useBooksStore.getState().books.map((b) => b.id);
    expect(ids).toEqual(expect.arrayContaining(["existing-b", "new-b"]));
    expect(ids).toHaveLength(2);
  });

  it("on book id collision, keeps the version with the newer updatedAt", () => {
    const current = makeBook({
      id: "b1",
      title: "current",
      updatedAt: "2025-12-01T00:00:00.000Z",
    });
    useBooksStore.setState({ books: [current] });
    useInsightsStore.setState({ insights: [] });

    const newer = makeBook({
      id: "b1",
      title: "newer",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    const result = mergeData(buildBackup([newer], []));

    expect(result.booksAdded).toBe(0);
    expect(useBooksStore.getState().books[0].title).toBe("newer");
  });

  it("on book id collision, keeps current when imported updatedAt is older", () => {
    const current = makeBook({
      id: "b1",
      title: "current",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    useBooksStore.setState({ books: [current] });
    useInsightsStore.setState({ insights: [] });

    const older = makeBook({
      id: "b1",
      title: "older",
      updatedAt: "2025-12-01T00:00:00.000Z",
    });

    mergeData(buildBackup([older], []));

    expect(useBooksStore.getState().books[0].title).toBe("current");
  });

  it("on insight id collision, always keeps the current insight", () => {
    const book = makeBook({ id: "b1" });
    const current = makeInsight({
      id: "i1",
      bookId: "b1",
      content: "local edit",
    });
    useBooksStore.setState({ books: [book] });
    useInsightsStore.setState({ insights: [current] });

    const imported = makeInsight({
      id: "i1",
      bookId: "b1",
      content: "imported version",
    });

    const result = mergeData(buildBackup([book], [imported]));

    expect(result.insightsAdded).toBe(0);
    expect(useInsightsStore.getState().insights[0].content).toBe("local edit");
  });
});

describe("exportData", () => {
  it("finishes writing the backup file before opening the share sheet", async () => {
    const calls: string[] = [];
    let resolveWrite: () => void = () => {};

    const fileInstance = {
      uri: "file:///mock-cache/readnest-backup.json",
      create: jest.fn(),
      // expo-file-system (SDK 58): File.write() is async
      write: jest.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveWrite = () => {
              calls.push("write-done");
              resolve();
            };
          }),
      ),
      delete: jest.fn(),
    };
    (File as unknown as jest.Mock).mockImplementation(() => fileInstance);
    (Sharing.shareAsync as jest.Mock).mockImplementation(async () => {
      calls.push("share");
    });

    const exporting = exportData();
    await Promise.resolve();
    expect(Sharing.shareAsync).not.toHaveBeenCalled();

    resolveWrite();
    await exporting;

    expect(calls).toEqual(["write-done", "share"]);
    expect(fileInstance.delete).toHaveBeenCalledTimes(1);
  });
});
