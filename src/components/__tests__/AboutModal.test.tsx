import { render, screen, fireEvent } from "@testing-library/react-native";

import { AboutModal } from "../AboutModal";

jest.mock("expo-application", () => ({
  applicationName: "Readnest",
  nativeApplicationVersion: "1.2.3",
  nativeBuildVersion: "42",
}));

describe("AboutModal", () => {
  const defaultProps = {
    visible: true,
    onClose: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the About title when visible", async () => {
    await render(<AboutModal {...defaultProps} />);

    expect(screen.getByText("About")).toBeTruthy();
  });

  it("renders the app name when visible", async () => {
    await render(<AboutModal {...defaultProps} />);

    expect(screen.getByText("Readnest")).toBeTruthy();
  });

  it("renders version text", async () => {
    await render(<AboutModal {...defaultProps} />);

    // In the test environment __DEV__ is true, so the build number is included
    expect(screen.getByText("Version 1.2.3 (42)")).toBeTruthy();
  });

  it("renders the tagline text", async () => {
    await render(<AboutModal {...defaultProps} />);

    expect(
      screen.getByText("Track your books, keep the ideas that matter."),
    ).toBeTruthy();
  });

  it("does not render when visible is false", async () => {
    await render(<AboutModal {...defaultProps} visible={false} />);

    expect(screen.queryByText("About")).toBeNull();
  });

  it("calls onClose when the close button is pressed", async () => {
    await render(<AboutModal {...defaultProps} />);

    await fireEvent.press(screen.getByLabelText("Close"));

    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the backdrop is pressed", async () => {
    await render(<AboutModal {...defaultProps} />);

    await fireEvent.press(screen.getByLabelText("Close about modal"));

    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });
});
