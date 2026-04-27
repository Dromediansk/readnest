import {
  makeBook,
  makeInsight,
  resetFactoryCounter,
} from "@/test-utils/factories";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { validateBackup, buildBackupData } from "../backup";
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
