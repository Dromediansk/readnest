import { Linking } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useCameraPermissions } from "expo-camera";

import { BarcodeScanner } from "../BarcodeScanner";

const scan = async (data: string) =>
  await act(() =>
    screen.getByTestId("camera").props.onBarcodeScanned({ data }),
  );

describe("BarcodeScanner", () => {
  it("reports a book once, however often the camera reads it", async () => {
    const onScan = jest.fn();
    await render(<BarcodeScanner onScan={onScan} onClose={jest.fn()} />);
    const { onBarcodeScanned } = screen.getByTestId("camera").props;
    await act(() => {
      onBarcodeScanned({ data: "9780735211292" });
      onBarcodeScanned({ data: "9780735211292" });
    });
    expect(onScan).toHaveBeenCalledTimes(1);
    expect(onScan).toHaveBeenCalledWith("9780735211292");
  });

  it("ignores barcodes that aren't books", async () => {
    const onScan = jest.fn();
    await render(<BarcodeScanner onScan={onScan} onClose={jest.fn()} />);
    await scan("5901234123457");
    expect(onScan).not.toHaveBeenCalled();
  });

  it("explains a denied camera and opens settings", async () => {
    const openSettings = jest
      .spyOn(Linking, "openSettings")
      .mockResolvedValue(undefined);
    jest
      .mocked(useCameraPermissions)
      .mockReturnValue([
        { granted: false, canAskAgain: false, status: "denied" },
        jest.fn(),
      ] as never);

    await render(<BarcodeScanner onScan={jest.fn()} onClose={jest.fn()} />);

    expect(screen.queryByTestId("camera")).toBeNull();
    await fireEvent.press(
      screen.getByRole("button", { name: "Open settings" }),
    );
    expect(openSettings).toHaveBeenCalled();
  });
});
