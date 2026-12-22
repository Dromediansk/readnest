import { Pressable, StyleSheet, Text } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { ToastProvider, useToast } from "@/components/shared/Toast";

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 50, bottom: 24, left: 0, right: 0 }),
}));

const ShowToast = () => {
  const { show } = useToast();
  return (
    <Pressable onPress={() => show({ message: "Saved." })}>
      <Text>Show</Text>
    </Pressable>
  );
};

const showToast = async () => {
  await render(
    <ToastProvider>
      <ShowToast />
    </ToastProvider>,
  );
  await fireEvent.press(screen.getByText("Show"));
};

describe("Toast", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("sits at the bottom, above the tab bar and the add button", async () => {
    await showToast();

    const style = StyleSheet.flatten(
      screen.getByTestId("toast-container").props.style,
    );
    expect(style.top).toBeUndefined();
    expect(style.bottom).toBe(24 + 96);
  });

  it("disappears by itself", async () => {
    await showToast();
    expect(screen.getByLabelText("Saved.")).toBeTruthy();

    await act(() => {
      jest.advanceTimersByTime(5500);
    });

    expect(screen.queryByLabelText("Saved.")).toBeNull();
  });
});
