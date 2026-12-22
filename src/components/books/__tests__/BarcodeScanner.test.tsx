import { Linking } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useCameraPermissions } from "expo-camera";

import { BarcodeScanner } from "../BarcodeScanner";

const scan = (data: string) =>
  act(() => screen.getByTestId("camera").props.onBarcodeScanned({ data }));

describe("BarcodeScanner", () => {
  it("reports a book once, however often the camera reads it", () => {
    const onScan = jest.fn();
    render(<BarcodeScanner onScan={onScan} onClose={jest.fn()} />);
    const { onBarcodeScanned } = screen.getByTestId("camera").props;
    act(() => {
      onBarcodeScanned({ data: "9780735211292" });
      onBarcodeScanned({ data: "9780735211292" });
    });
    expect(onScan).toHaveBeenCalledTimes(1);
    expect(onScan).toHaveBeenCalledWith("9780735211292");
  });

  it("ignores barcodes that aren't books", () => {
    const onScan = jest.fn();
    render(<BarcodeScanner onScan={onScan} onClose={jest.fn()} />);
    scan("5901234123457");
    expect(onScan).not.toHaveBeenCalled();
  });

  it("explains a denied camera and opens settings", () => {
    const openSettings = jest
      .spyOn(Linking, "openSettings")
      .mockResolvedValue(undefined);
    jest
      .mocked(useCameraPermissions)
      .mockReturnValue([
        { granted: false, canAskAgain: false, status: "denied" },
        jest.fn(),
      ] as never);

    render(<BarcodeScanner onScan={jest.fn()} onClose={jest.fn()} />);

    expect(screen.queryByTestId("camera")).toBeNull();
    fireEvent.press(screen.getByRole("button", { name: "Open settings" }));
    expect(openSettings).toHaveBeenCalled();
  });
});
