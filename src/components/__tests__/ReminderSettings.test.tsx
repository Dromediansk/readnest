import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { Linking } from "react-native";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import * as Notifications from "expo-notifications";

import { ReminderSettings } from "@/components/ReminderSettings";
import { useSettingsStore } from "@/store/settingsStore";

jest.mock("@react-native-community/datetimepicker", () => ({
  __esModule: true,
  default: "DateTimePicker",
  DateTimePickerAndroid: { open: jest.fn() },
}));

jest.mock("react-native/Libraries/Utilities/Platform", () => ({
  __esModule: true,
  default: {
    OS: "android",
    select: (options: Record<string, unknown>) =>
      options.android ?? options.native ?? options.default,
  },
}));

const permission = (granted: boolean) =>
  ({ granted }) as Notifications.NotificationPermissionsStatus;

const renderSettings = async (reminderEnabled: boolean, granted: boolean) => {
  useSettingsStore.setState({
    hasHydrated: true,
    reminderEnabled,
    reminderTime: "08:00",
  });
  jest
    .mocked(Notifications.getPermissionsAsync)
    .mockResolvedValue(permission(granted));
  jest
    .mocked(Notifications.requestPermissionsAsync)
    .mockResolvedValue(permission(granted));
  await render(<ReminderSettings />);
  await act(async () => {});
};

const toggle = () => screen.getByLabelText("Daily reminder");

beforeEach(() => jest.clearAllMocks());

describe("ReminderSettings", () => {
  it("turns on, shows the time, and turns off", async () => {
    await renderSettings(false, true);
    expect(screen.queryByText("08:00")).toBeNull();

    await fireEvent(toggle(), "valueChange", true);
    await waitFor(() => expect(screen.getByText("08:00")).toBeTruthy());

    await fireEvent(toggle(), "valueChange", false);
    expect(useSettingsStore.getState().reminderEnabled).toBe(false);
  });

  it("changes the time", async () => {
    await renderSettings(true, true);
    await fireEvent.press(
      screen.getByRole("button", { name: "Reminder time, 08:00" }),
    );
    const [options] = jest.mocked(DateTimePickerAndroid.open).mock.calls[0];
    await act(() =>
      options.onChange?.({ type: "set" } as never, new Date(2026, 0, 15, 7, 5)),
    );
    expect(useSettingsStore.getState().reminderTime).toBe("07:05");
  });

  it("says so when the phone blocks notifications", async () => {
    const openSettings = jest
      .spyOn(Linking, "openSettings")
      .mockResolvedValue();
    await renderSettings(true, false);
    expect(
      screen.getByText("Notifications are turned off for Readnest."),
    ).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Open settings" }),
    );
    expect(openSettings).toHaveBeenCalled();
  });

  it("explains a refusal", async () => {
    await renderSettings(false, false);
    expect(
      screen.queryByText("Notifications are turned off for Readnest."),
    ).toBeNull();
    await fireEvent(toggle(), "valueChange", true);
    await waitFor(() =>
      expect(
        screen.getByText("Notifications are turned off for Readnest."),
      ).toBeTruthy(),
    );
    expect(useSettingsStore.getState().reminderEnabled).toBe(false);
  });
});
