import { fireEvent, render, screen } from "@testing-library/react-native";

import { IdeasTabScreen } from "../../../app/(tabs)/ideas";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { makeBook, makeInsight } from "@/test-utils/factories";

describe("IdeasTabScreen", () => {
  it("finds ideas by their text, tags and the reader's own words", async () => {
    useBooksStore.setState({
      books: [makeBook({ id: "book-1" })],
      hasHydrated: true,
    });
    useInsightsStore.setState({
      insights: [
        makeInsight({ content: "First idea", tags: ["habits"] }),
        makeInsight({ content: "Second idea", tags: [], note: "Mine alone" }),
      ],
      hasHydrated: true,
    });
    await render(<IdeasTabScreen />);
    expect(screen.getByText("2 ideas in total")).toBeTruthy();

    const search = screen.getByLabelText("Search your ideas");
    await fireEvent.changeText(search, "habits");
    expect(screen.getByText("First idea")).toBeTruthy();
    expect(screen.queryByText("Second idea")).toBeNull();

    await fireEvent.changeText(search, "mine alone");
    expect(screen.getByText("Second idea")).toBeTruthy();
    expect(screen.getByText("1 result")).toBeTruthy();
  });
});
