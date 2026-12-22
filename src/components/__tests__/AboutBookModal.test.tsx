import { render, screen, fireEvent } from "@testing-library/react-native";

import { AboutBookModal } from "../AboutBookModal";

describe("AboutBookModal", () => {
  const defaultProps = {
    visible: true,
    onClose: jest.fn(),
    title: "Dune",
    author: "Frank Herbert",
    description: "A desert planet story.",
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders title, author, and description when visible", async () => {
    await render(<AboutBookModal {...defaultProps} />);

    expect(screen.getByText("Dune")).toBeTruthy();
    expect(screen.getByText("Frank Herbert")).toBeTruthy();
    expect(screen.getByText("A desert planet story.")).toBeTruthy();
  });

  it("shows fallback text when description is empty", async () => {
    await render(<AboutBookModal {...defaultProps} description="" />);

    expect(
      screen.getByText("No description available for this book yet."),
    ).toBeTruthy();
  });

  it("shows fallback text when description is null", async () => {
    await render(<AboutBookModal {...defaultProps} description={null} />);

    expect(
      screen.getByText("No description available for this book yet."),
    ).toBeTruthy();
  });

  it("calls onClose when the backdrop is pressed", async () => {
    await render(<AboutBookModal {...defaultProps} />);

    await fireEvent.press(screen.getByLabelText("Close about modal"));
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the close button is pressed", async () => {
    await render(<AboutBookModal {...defaultProps} />);

    await fireEvent.press(screen.getByLabelText("Close"));
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });
});
