import dueIdeas from "../../../e2e/fixtures/e2e-review.json";
import dueExperiment from "../../../e2e/fixtures/e2e-experiment.json";

import { validateBackup } from "@/utils/backup";
import { getTodayReview } from "@/utils/review";

const TODAY = "2026-12-23";

const reviewOf = (fixture: unknown) => {
  const result = validateBackup(fixture);
  if (!result.valid) throw new Error(result.error);
  return getTodayReview({ ...result.backup, today: TODAY });
};

// The Maestro flows import these files, and Jest is what runs on each PR.
describe("E2E backup fixtures", () => {
  it("has more due ideas than fit in one day", () => {
    const { cards, experiments, hasMore } = reviewOf(dueIdeas);

    expect(cards).toHaveLength(5);
    expect(cards[0].content).toBe("First due idea.");
    expect(experiments).toHaveLength(0);
    expect(hasMore).toBe(true);
  });

  it("has an experiment to ask about", () => {
    const { cards, experiments } = reviewOf(dueExperiment);

    expect(experiments).toHaveLength(1);
    expect(cards).toHaveLength(0);
  });
});
