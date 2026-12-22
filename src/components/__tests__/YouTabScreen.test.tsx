import type { ReactElement } from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react-native";
import { router } from "expo-router";

import { YouTabScreen } from "../../../app/(tabs)/you";
import { ToastProvider } from "@/components/shared/Toast";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { makeBook, makeInsight } from "@/test-utils/factories";
import { exportData, importData } from "@/utils/backup";

jest.mock("expo-application", () => ({
  applicationName: "Readnest",
  nativeApplicationVersion: "1.2.3",
  nativeBuildVersion: "42",
}));

jest.mock("expo-web-browser", () => ({
  openBrowserAsync: jest.fn(),
}));

jest.mock("@/utils/backup", () => ({
  exportData: jest.fn().mockResolvedValue(undefined),
  importData: jest
    .fn()
    .mockResolvedValue({ success: false, cancelled: true, error: "cancelled" }),
}));

const renderWithProviders = async (ui: ReactElement) =>
  await render(<ToastProvider>{ui}</ToastProvider>);

jest.mock("@/components/AboutModal", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View, Text } = require("react-native");
  return {
    __esModule: true,
    AboutModal: ({
      visible,
      onClose,
    }: {
      visible: boolean;
      onClose: () => void;
    }) =>
      visible ? (
        <View>
          <Text onPress={onClose} accessibilityLabel="Close about modal">
            AboutModal
          </Text>
        </View>
      ) : null,
  };
});

jest.mock("@/components/ContactModal", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View, Text } = require("react-native");
  return {
    __esModule: true,
    ContactModal: ({
      visible,
      onClose,
    }: {
      visible: boolean;
      onClose: () => void;
    }) =>
      visible ? (
        <View>
          <Text onPress={onClose} accessibilityLabel="Close contact modal">
            ContactModal
          </Text>
        </View>
      ) : null,
  };
});

describe("YouTabScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the app name in the compact header", async () => {
    await renderWithProviders(<YouTabScreen />);

    expect(screen.getByText("Readnest")).toBeTruthy();
  });

  it("sums up the last three months", async () => {
    const now = new Date().toISOString();
    useBooksStore.setState({
      books: [makeBook({ id: "book-1", status: "finished", finishedAt: now })],
      hasHydrated: true,
    });
    useInsightsStore.setState({
      insights: [
        makeInsight({ content: "Newest idea", createdAt: now }),
        makeInsight({ createdAt: "2020-01-01T00:00:00.000Z" }),
      ],
      hasHydrated: true,
    });
    await renderWithProviders(<YouTabScreen />);

    expect(screen.getByText("Last 3 months in your reading")).toBeTruthy();
    expect(screen.getByText("Ideas saved")).toBeTruthy();
    expect(screen.getByText("Newest idea")).toBeTruthy();
  });

  it("opens the recent activity", async () => {
    await renderWithProviders(<YouTabScreen />);
    await fireEvent.press(
      screen.getByRole("button", { name: "Recent activity" }),
    );
    expect(router.push).toHaveBeenCalledWith("/recent-activity");
  });

  it("renders all menu rows including Data actions", async () => {
    await renderWithProviders(<YouTabScreen />);

    expect(screen.getByText("Export")).toBeTruthy();
    expect(screen.getByText("Import")).toBeTruthy();
    expect(screen.getByText("About")).toBeTruthy();
    expect(screen.getByText("Contact")).toBeTruthy();
    expect(screen.getByText("Support the Developer")).toBeTruthy();
    expect(screen.getByText("Privacy Policy")).toBeTruthy();
  });

  it("tapping Export row calls exportData", async () => {
    await renderWithProviders(<YouTabScreen />);

    await fireEvent.press(screen.getByLabelText("Export library backup"));

    await waitFor(() => {
      expect(exportData).toHaveBeenCalledTimes(1);
    });
  });

  it("tapping Import row calls importData", async () => {
    await renderWithProviders(<YouTabScreen />);

    await fireEvent.press(screen.getByLabelText("Import library backup"));

    await waitFor(() => {
      expect(importData).toHaveBeenCalledTimes(1);
    });
  });

  it("renders footer text", async () => {
    await renderWithProviders(<YouTabScreen />);

    expect(screen.getByText("Made with care by Bitloom")).toBeTruthy();
  });

  it("tapping About row opens the AboutModal", async () => {
    await renderWithProviders(<YouTabScreen />);

    expect(screen.queryByText("AboutModal")).toBeNull();

    await fireEvent.press(screen.getByLabelText("View app information"));

    expect(screen.getByText("AboutModal")).toBeTruthy();
  });

  it("tapping Contact row opens the ContactModal", async () => {
    await renderWithProviders(<YouTabScreen />);

    expect(screen.queryByText("ContactModal")).toBeNull();

    await fireEvent.press(screen.getByLabelText("View contact information"));

    expect(screen.getByText("ContactModal")).toBeTruthy();
  });

  it("tapping Privacy Policy row navigates to /privacy-policy", async () => {
    await renderWithProviders(<YouTabScreen />);

    await fireEvent.press(screen.getByLabelText("View privacy policy"));

    expect(router.push).toHaveBeenCalledWith("/privacy-policy");
  });

  it("AboutModal is dismissed when its onClose is called", async () => {
    await renderWithProviders(<YouTabScreen />);

    await fireEvent.press(screen.getByLabelText("View app information"));
    expect(screen.getByText("AboutModal")).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("Close about modal"));
    expect(screen.queryByText("AboutModal")).toBeNull();
  });

  it("ContactModal is dismissed when its onClose is called", async () => {
    await renderWithProviders(<YouTabScreen />);

    await fireEvent.press(screen.getByLabelText("View contact information"));
    expect(screen.getByText("ContactModal")).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("Close contact modal"));
    expect(screen.queryByText("ContactModal")).toBeNull();
  });
});
