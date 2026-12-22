import { render, screen, userEvent } from "@testing-library/react-native";
import { router } from "expo-router";

import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { makeInsight } from "@/test-utils/factories";
import { Insight } from "../Insight";

beforeEach(() => {
  useBooksStore.setState({ books: [], hasHydrated: true });
  useInsightsStore.setState({ insights: [], hasHydrated: true });
  jest.clearAllMocks();
});

describe("Insight", () => {
  it("renders insight content", async () => {
    const insight = makeInsight({ content: "Great character development" });
    await render(<Insight bookId="bk-1" insight={insight} />);

    expect(screen.getByText("Great character development")).toBeTruthy();
  });

  it("renders tags", async () => {
    const insight = makeInsight({ tags: ["sci-fi", "space"] });
    await render(<Insight bookId="bk-1" insight={insight} />);

    expect(screen.getByText("sci-fi")).toBeTruthy();
    expect(screen.getByText("space")).toBeTruthy();
  });

  it("calls onTagPress with the tag value when a tag is pressed", async () => {
    const onTagPress = jest.fn();
    const insight = makeInsight({ tags: ["sci-fi"] });
    await render(
      <Insight bookId="bk-1" insight={insight} onTagPress={onTagPress} />,
    );

    const user = userEvent.setup();
    await user.press(screen.getByLabelText("Filter ideas by tag sci-fi"));
    expect(onTagPress).toHaveBeenCalledWith("sci-fi");
  });

  it("navigates to edit screen on press", async () => {
    const insight = makeInsight({ id: "ins-1" });
    await render(<Insight bookId="bk-1" insight={insight} />);

    const user = userEvent.setup();
    await user.press(screen.getByLabelText("Edit idea"));
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/books/[id]/insights/[insightId]/edit",
      params: { id: "bk-1", insightId: "ins-1" },
    });
  });

  it("has a delete button with correct accessibility", async () => {
    const insight = makeInsight();
    await render(<Insight bookId="bk-1" insight={insight} />);

    expect(screen.getByLabelText("Delete idea")).toBeTruthy();
  });

  it("shows a quote in quotation marks, with its page and note", async () => {
    const insight = makeInsight({
      content: "Systems, not goals",
      kind: "quote",
      page: 27,
      note: "Build the routine",
    });
    await render(<Insight bookId="bk-1" insight={insight} />);

    expect(screen.getByText("“Systems, not goals”")).toBeTruthy();
    expect(screen.getByText("p. 27")).toBeTruthy();
    expect(screen.getByText("Build the routine")).toBeTruthy();
  });

  it("doesn't double quotation marks the reader typed", async () => {
    const insight = makeInsight({ content: '"Already"', kind: "quote" });
    await render(<Insight bookId="bk-1" insight={insight} />);
    expect(screen.getByText("“Already”")).toBeTruthy();
  });
});
