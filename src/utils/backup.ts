import { Alert } from "react-native";
import dayjs from "dayjs";
import * as Application from "expo-application";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";

import type { Book } from "@/types/book";
import type { Insight } from "@/types/insight";
import type { BackupData, BackupMeta } from "@/types/backup";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { BOOK_GENRES, BOOK_STATUSES } from "@/utils/contants";
import { toLocalDate } from "@/utils/localDate";
import { spreadReviews } from "@/utils/review";

const CURRENT_FORMAT_VERSION = 2;

const REQUIRED_BOOK_KEYS: (keyof Book)[] = [
  "id",
  "title",
  "author",
  "genre",
  "status",
  "createdAt",
  "updatedAt",
  "finishedAt",
  "insightIds",
];

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const REQUIRED_INSIGHT_KEYS: (keyof Insight)[] = [
  "id",
  "bookId",
  "content",
  "tags",
  "createdAt",
];

const isOptional = (
  value: unknown,
  isValid: (value: unknown) => boolean,
): boolean => value === undefined || isValid(value);

const isString = (value: unknown) => typeof value === "string";
const isPositiveInteger = (value: unknown) =>
  Number.isInteger(value) && (value as number) > 0;
const isLocalDate = (value: unknown) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  dayjs(value).isValid();
const isOneOf = (options: string[]) => (value: unknown) =>
  options.includes(value as string);

const isReview = (value: unknown) =>
  isPlainObject(value) &&
  Number.isInteger(value.step) &&
  (value.step as number) >= 0 &&
  (value.dueAt === null || isLocalDate(value.dueAt)) &&
  isOptional(value.lastReviewedAt, isString) &&
  isOptional(value.lastOutcome, isOneOf(["keep", "sharpen", "apply", "letgo"]));

const isExperiment = (value: unknown) =>
  isPlainObject(value) &&
  isString(value.note) &&
  isString(value.startedAt) &&
  isLocalDate(value.reflectAt) &&
  isOptional(value.reflection, isString) &&
  isOptional(value.result, isOneOf(["worked", "didnt"]));

// Fields added in format version 2. Older files don't have them.
const OPTIONAL_INSIGHT_FIELDS: [keyof Insight, (value: unknown) => boolean][] =
  [
    ["updatedAt", isString],
    ["kind", isOneOf(["quote", "idea"])],
    ["source", isOneOf(["typed", "scan"])],
    ["page", isPositiveInteger],
    ["note", isString],
    ["review", isReview],
    ["experiment", isExperiment],
  ];

const OPTIONAL_BOOK_FIELDS: [keyof Book, (value: unknown) => boolean][] = [
  ["cover", isString],
  ["isbn", isString],
  ["pageCount", isPositiveInteger],
];

const findInvalidField = (
  entry: Record<string, unknown>,
  fields: [string, (value: unknown) => boolean][],
) => fields.find(([key, isValid]) => !isOptional(entry[key], isValid))?.[0];

const linkInsights = (books: Book[], insights: Insight[]): Book[] => {
  const idsByBook = new Map<string, Set<string>>();
  for (const { id, bookId } of insights) {
    idsByBook.set(bookId, (idsByBook.get(bookId) ?? new Set()).add(id));
  }
  return books.map((book) => ({
    ...book,
    insightIds: Array.from(idsByBook.get(book.id) ?? []),
  }));
};

export const validateBackup = (
  data: unknown,
  now: Date = new Date(),
): { valid: true; backup: BackupData } | { valid: false; error: string } => {
  if (typeof data !== "object" || data === null) {
    return { valid: false, error: "Invalid backup file format." };
  }

  const obj = data as Record<string, unknown>;

  if (!obj.meta || !obj.books || !obj.insights) {
    return {
      valid: false,
      error: "Missing required fields: meta, books, or ideas.",
    };
  }

  const meta = obj.meta as Record<string, unknown>;

  if (meta.app !== "readnest") {
    return { valid: false, error: "This file is not a Readnest backup." };
  }

  if (
    !Number.isFinite(meta.formatVersion) ||
    (meta.formatVersion as number) > CURRENT_FORMAT_VERSION
  ) {
    return {
      valid: false,
      error:
        "Unsupported backup format version. Please update the app and try again.",
    };
  }

  if (!Array.isArray(obj.books) || !Array.isArray(obj.insights)) {
    return { valid: false, error: "Books and ideas must be arrays." };
  }

  if (!Number.isFinite(meta.bookCount) || meta.bookCount !== obj.books.length) {
    return { valid: false, error: "Book count does not match metadata." };
  }

  if (
    !Number.isFinite(meta.insightCount) ||
    meta.insightCount !== obj.insights.length
  ) {
    return { valid: false, error: "Idea count does not match metadata." };
  }

  const rawBooks = obj.books as unknown[];
  const books: Record<string, unknown>[] = [];
  for (const rawBook of rawBooks) {
    if (!isPlainObject(rawBook)) {
      return {
        valid: false,
        error: "Books must contain only valid objects.",
      };
    }

    // Editing an unfinished book in 1.0.0 dropped finishedAt from exports.
    const book: Record<string, unknown> = {
      ...rawBook,
      finishedAt: rawBook.finishedAt ?? null,
    };

    for (const key of REQUIRED_BOOK_KEYS) {
      if (!(key in book)) {
        return {
          valid: false,
          error: `Book "${book.title ?? book.id ?? "unknown"}" is missing required field "${key}".`,
        };
      }
    }
    if (typeof book.id !== "string") {
      return {
        valid: false,
        error: `Book "${book.title ?? "unknown"}" has invalid id.`,
      };
    }
    if (
      typeof book.status !== "string" ||
      !BOOK_STATUSES.includes(book.status)
    ) {
      return {
        valid: false,
        error: `Book "${book.title}" has invalid status "${book.status}".`,
      };
    }
    if (typeof book.genre !== "string" || !BOOK_GENRES.includes(book.genre)) {
      return {
        valid: false,
        error: `Book "${book.title}" has invalid genre "${book.genre}".`,
      };
    }
    if (
      typeof book.createdAt !== "string" ||
      typeof book.updatedAt !== "string"
    ) {
      return {
        valid: false,
        error: `Book "${book.title}" has invalid createdAt or updatedAt.`,
      };
    }
    if (book.finishedAt !== null && typeof book.finishedAt !== "string") {
      return {
        valid: false,
        error: `Book "${book.title}" has invalid finishedAt.`,
      };
    }
    if (
      !Array.isArray(book.insightIds) ||
      book.insightIds.some((id) => typeof id !== "string")
    ) {
      return {
        valid: false,
        error: `Book "${book.title}" has invalid insightIds.`,
      };
    }
    const invalidField = findInvalidField(book, OPTIONAL_BOOK_FIELDS);
    if (invalidField) {
      return {
        valid: false,
        error: `Book "${book.title}" has invalid ${invalidField}.`,
      };
    }
    books.push(book);
  }

  const rawInsights = obj.insights as unknown[];
  const insights: Record<string, unknown>[] = [];
  const bookIdSet = new Set(books.map((b) => b.id as string));

  for (const insight of rawInsights) {
    if (!isPlainObject(insight)) {
      return {
        valid: false,
        error: "Ideas must contain only valid objects.",
      };
    }

    for (const key of REQUIRED_INSIGHT_KEYS) {
      if (!(key in insight)) {
        return {
          valid: false,
          error: `Idea "${insight.id ?? "unknown"}" is missing required field "${key}".`,
        };
      }
    }
    if (typeof insight.id !== "string" || typeof insight.bookId !== "string") {
      return {
        valid: false,
        error: `Idea "${insight.id ?? "unknown"}" has invalid id or bookId.`,
      };
    }
    if (typeof insight.createdAt !== "string") {
      return {
        valid: false,
        error: `Idea "${insight.id}" has invalid createdAt.`,
      };
    }
    if (
      !Array.isArray(insight.tags) ||
      insight.tags.some((tag) => typeof tag !== "string")
    ) {
      return {
        valid: false,
        error: `Idea "${insight.id}" has invalid tags.`,
      };
    }
    const bookId = insight.bookId;
    if (!bookIdSet.has(bookId)) {
      return {
        valid: false,
        error: `Idea "${insight.id}" references non-existent book "${bookId}".`,
      };
    }
    const invalidField = findInvalidField(insight, OPTIONAL_INSIGHT_FIELDS);
    if (invalidField) {
      return {
        valid: false,
        error: `Idea "${insight.id}" has invalid ${invalidField}.`,
      };
    }
    insights.push(insight);
  }

  const scheduledInsights = spreadReviews(
    insights as unknown as Insight[],
    toLocalDate(now),
  );

  return {
    valid: true,
    backup: {
      meta: obj.meta as BackupMeta,
      // Rebuild book.insightIds from the actual insights so book↔insight links
      // are always bidirectionally consistent after import.
      books: linkInsights(books as unknown as Book[], scheduledInsights),
      insights: scheduledInsights,
    },
  };
};

export const buildBackupData = (): BackupData => {
  const books = useBooksStore.getState().books;
  const insights = useInsightsStore.getState().insights;

  const meta: BackupMeta = {
    app: "readnest",
    formatVersion: CURRENT_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    appVersion: Application.nativeApplicationVersion,
    bookCount: books.length,
    insightCount: insights.length,
  };

  return { meta, books, insights };
};

const NOT_LOADED_ERROR =
  "Your library hasn’t loaded yet. Please close the app, open it and try again.";

const isLibraryLoaded = () =>
  useBooksStore.getState().hasHydrated &&
  useInsightsStore.getState().hasHydrated;

export const exportData = async (): Promise<void> => {
  if (!isLibraryLoaded()) throw new Error(NOT_LOADED_ERROR);

  const data = buildBackupData();
  const json = JSON.stringify(data);

  const filename = `readnest-backup-${dayjs().format("YYYY-MM-DD")}.json`;
  const file = new File(Paths.cache, filename);

  try {
    file.create({ overwrite: true });
    await file.write(json);

    await Sharing.shareAsync(file.uri, {
      mimeType: "application/json",
      dialogTitle: "Export Readnest backup",
    });
  } finally {
    try {
      file.delete();
    } catch {
      // best-effort cleanup; ignore if creation failed or the OS already
      // removed the cache file
    }
  }
};

export const mergeData = (backup: BackupData) => {
  const currentBooks = useBooksStore.getState().books;
  const currentInsights = useInsightsStore.getState().insights;

  const bookMap = new Map(currentBooks.map((b) => [b.id, b]));
  let booksAdded = 0;
  for (const book of backup.books) {
    const existing = bookMap.get(book.id);
    if (!existing) {
      bookMap.set(book.id, book);
      booksAdded++;
    } else if (book.updatedAt > existing.updatedAt) {
      bookMap.set(book.id, book);
    }
  }

  // On id collision keep the current version — merge never overwrites local
  // insight edits or review state.
  const insightMap = new Map(currentInsights.map((i) => [i.id, i]));
  let insightsAdded = 0;
  for (const insight of backup.insights) {
    if (!insightMap.has(insight.id)) {
      insightMap.set(insight.id, insight);
      insightsAdded++;
    }
  }

  const insights = Array.from(insightMap.values());
  useBooksStore
    .getState()
    .setBooks(linkInsights(Array.from(bookMap.values()), insights));
  useInsightsStore.getState().setInsights(insights);

  return { booksAdded, insightsAdded };
};

export const replaceData = (backup: BackupData) => {
  useBooksStore.getState().setBooks(backup.books);
  useInsightsStore.getState().setInsights(backup.insights);
};

type ImportMode = "replace" | "merge";

const promptImportMode = (): Promise<ImportMode | null> =>
  new Promise((resolve) => {
    Alert.alert("Import Mode", "How would you like to import this backup?", [
      {
        text: "Cancel",
        style: "cancel",
        onPress: () => resolve(null),
      },
      {
        text: "Merge",
        onPress: () => resolve("merge"),
      },
      {
        text: "Replace",
        style: "destructive",
        onPress: () => resolve("replace"),
      },
    ]);
  });

const confirmReplace = (): Promise<boolean> =>
  new Promise((resolve) => {
    Alert.alert(
      "Replace All Data?",
      "This will replace your current library with the backup data. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        {
          text: "Replace",
          style: "destructive",
          onPress: () => resolve(true),
        },
      ],
    );
  });

export type ImportResult =
  | { success: true; mode: "replace"; bookCount: number; insightCount: number }
  | {
      success: true;
      mode: "merge";
      booksAdded: number;
      insightsAdded: number;
    }
  | { success: false; cancelled?: boolean; error: string };

export const importData = async (): Promise<ImportResult> => {
  // Saving before the library has loaded would overwrite it.
  if (!isLibraryLoaded()) return { success: false, error: NOT_LOADED_ERROR };

  const result = await DocumentPicker.getDocumentAsync({
    type: "application/json",
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.length) {
    return { success: false, cancelled: true, error: "Import cancelled." };
  }

  const fileUri = result.assets[0].uri;
  const file = new File(fileUri);

  let content: string;
  try {
    content = await file.text();
  } catch {
    return {
      success: false,
      error:
        "Could not read the selected file. Please try again or choose a different backup file.",
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return { success: false, error: "Could not read the file. Invalid JSON." };
  }

  const validation = validateBackup(parsed);
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const backup = validation.backup;

  const mode = await promptImportMode();
  if (!mode) {
    return { success: false, cancelled: true, error: "Import cancelled." };
  }

  if (mode === "replace") {
    const confirmed = await confirmReplace();
    if (!confirmed) {
      return { success: false, cancelled: true, error: "Import cancelled." };
    }
    replaceData(backup);
    return {
      success: true,
      mode: "replace",
      bookCount: backup.books.length,
      insightCount: backup.insights.length,
    };
  }

  const { booksAdded, insightsAdded } = mergeData(backup);
  return { success: true, mode: "merge", booksAdded, insightsAdded };
};
