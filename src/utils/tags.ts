import type { Insight } from "@/types/insight";

export type TagInput = string[] | string | undefined;

export function normalizeTags(tags: TagInput): string[] {
  const values = Array.isArray(tags)
    ? tags
    : typeof tags === "string"
      ? tags.split(",")
      : [];

  const result: string[] = [];
  const seen = new Set<string>();

  for (const value of values) {
    const normalized = value.trim().toLowerCase();
    if (!normalized) continue;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }

  return result;
}

export function buildInsightTagCounts(
  insights: Insight[],
): Map<string, number> {
  const counts = new Map<string, number>();

  for (const insight of insights) {
    const tags = insight.tags ?? [];
    const unique = new Set(
      tags.map((t) => t.trim().toLowerCase()).filter(Boolean),
    );

    for (const tag of unique) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return counts;
}

export function countInsightsMatchingAnyTags(
  insights: Insight[],
  candidateTags: string[],
): number {
  if (candidateTags.length === 0) return 0;

  const tagSet = new Set(
    candidateTags.map((t) => t.trim().toLowerCase()).filter(Boolean),
  );
  if (tagSet.size === 0) return 0;

  let matched = 0;

  for (const insight of insights) {
    const tags = insight.tags ?? [];
    if (tags.some((t) => tagSet.has(t.trim().toLowerCase()))) {
      matched += 1;
    }
  }

  return matched;
}

export function pickBestCommonTag(
  candidateTags: string[],
  tagCounts: Map<string, number>,
): { tag: string; count: number } | null {
  const normalizedCandidates = normalizeTags(candidateTags);
  if (normalizedCandidates.length === 0) return null;

  let bestTag: string | null = null;
  let bestCount = 0;

  for (const tag of normalizedCandidates) {
    const count = tagCounts.get(tag) ?? 0;
    if (count > bestCount) {
      bestTag = tag;
      bestCount = count;
    }
  }

  if (!bestTag || bestCount <= 0) return null;
  return { tag: bestTag, count: bestCount };
}
