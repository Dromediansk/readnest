import { Alert, BackHandler } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";

import { CaptureScreen } from "../../../../app/capture";
import { ToastProvider } from "@/components/shared/Toast";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { useSettingsStore } from "@/store/settingsStore";
import { makeBook, resetFactoryCounter } from "@/test-utils/factories";

const press = async (name: string | RegExp) =>
  await fireEvent.press(screen.getByRole("button", { name }));
const typeIdea = async (text: string) =>
  await fireEvent.changeText(screen.getByLabelText("Your idea"), text);
const insights = () => useInsightsStore.getState().insights;

const renderCapture = async (params: { bookId?: string } = {}) => {
  jest.mocked(useLocalSearchParams).mockReturnValue(params);
  return await render(
    <ToastProvider>
      <CaptureScreen />
    </ToastProvider>,
  );
};

/** Returns what the newest Android back handler answers. */
const pressAndroidBack = async () => {
  const { calls } = jest.mocked(BackHandler.addEventListener).mock;
  let handled: boolean | undefined;
  await act(() => {
    const handler = calls[calls.length - 1][1] as () => boolean;
    handled = handler();
  });
  return handled;
};

beforeEach(() => {
  jest.clearAllMocks();
  resetFactoryCounter();
  jest
    .spyOn(BackHandler, "addEventListener")
    .mockReturnValue({ remove: jest.fn() });
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  useBooksStore.setState({
    hasHydrated: true,
    books: [
      makeBook({ id: "finished", title: "Range", status: "finished" }),
      makeBook({
        id: "older",
        title: "Deep Work",
        status: "reading",
        updatedAt: "2026-01-01T00:00:00.000Z",
      }),
      makeBook({
        id: "newer",
        title: "Atomic Habits",
        status: "reading",
        updatedAt: "2026-01-05T00:00:00.000Z",
      }),
    ],
  });
  useInsightsStore.setState({ insights: [], hasHydrated: true });
  useSettingsStore.setState({
    captureMode: "type",
    typedKind: "quote",
    hasHydrated: true,
  });
});

describe("choosing the book", () => {
  it("starts with the book read most recently", async () => {
    await renderCapture();
    expect(screen.getByText("Atomic Habits")).toBeTruthy();
  });

  it("uses the book it was opened from", async () => {
    await renderCapture({ bookId: "finished" });
    expect(screen.getByText("Range")).toBeTruthy();
  });

  it("starts by adding a book when the library is empty", async () => {
    useBooksStore.setState({ books: [] });
    await renderCapture();
    expect(screen.getByLabelText("Book title or author")).toBeTruthy();
  });

  it("keeps the text when the book changes, and adds new books as being read", async () => {
    await renderCapture();
    await typeIdea("Keep me");
    await press(/Change book/);
    await fireEvent.changeText(
      screen.getByLabelText("Book title or author"),
      "New One",
    );
    await press("Add “New One” as a new book");

    expect(screen.getByText("New One")).toBeTruthy();
    expect(screen.getByLabelText("Your idea").props.value).toBe("Keep me");
    expect(useBooksStore.getState().books[0].status).toBe("reading");
  });
});

describe("saving", () => {
  it("stores the idea, says when it returns, and closes", async () => {
    await renderCapture();
    await typeIdea("Systems, not goals");
    await fireEvent.changeText(screen.getByLabelText("Page number"), "p27");
    await press("Save");

    expect(insights()).toHaveLength(1);
    expect(insights()[0]).toMatchObject({
      bookId: "newer",
      content: "Systems, not goals",
      kind: "quote",
      source: "typed",
      page: 27,
    });
    expect(screen.getByText("Saved. Comes back tomorrow.")).toBeTruthy();
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it("saves once when tapped twice", async () => {
    await renderCapture();
    await typeIdea("Once");
    const save = screen.getByRole("button", { name: "Save" });
    await fireEvent.press(save);
    await fireEvent.press(save);
    expect(insights()).toHaveLength(1);
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it("leaves the page out when there is none", async () => {
    await renderCapture();
    await typeIdea("No page");
    await press("Save");
    expect(insights()[0]).not.toHaveProperty("page");
  });

  it.each([
    ["blank", "   "],
    ["too long", "a".repeat(3001)],
  ])("can't save text that is %s, and never cuts it", async (_name, text) => {
    await renderCapture();
    await typeIdea(text);
    await press("Save");
    expect(insights()).toHaveLength(0);
    expect(screen.getByLabelText("Your idea").props.value).toBe(text);
  });

  it("remembers whether the last one was a quote or an idea", async () => {
    await renderCapture();
    await press("My idea");
    await typeIdea("Mine");
    await press("Save");
    expect(insights()[0].kind).toBe("idea");
    expect(useSettingsStore.getState().typedKind).toBe("idea");
  });
});

describe("closing", () => {
  it("closes at once when nothing was typed", async () => {
    await renderCapture();
    await press("Close");
    expect(router.back).toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it("asks before discarding text", async () => {
    await renderCapture();
    await typeIdea("Unsaved");
    await press("Close");
    expect(router.back).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      "Discard this idea?",
      expect.anything(),
      expect.anything(),
    );
  });

  it("asks when Android's back button is pressed too", async () => {
    await renderCapture();
    expect(await pressAndroidBack()).toBe(false);
    await typeIdea("Unsaved");
    expect(await pressAndroidBack()).toBe(true);
    expect(Alert.alert).toHaveBeenCalled();
  });
});
