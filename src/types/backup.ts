import type { Book } from "@/types/book";
import type { Insight } from "@/types/insight";

export type BackupMeta = {
  app: "readnest";
  formatVersion: number;
  exportedAt: string;
  appVersion: string | null;
  bookCount: number;
  insightCount: number;
};

export type BackupData = {
  meta: BackupMeta;
  books: Book[];
  insights: Insight[];
};
