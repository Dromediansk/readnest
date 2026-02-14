import React from "react";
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

  it("renders title, author, and description when visible", () => {
    render(<AboutBookModal {...defaultProps} />);

    expect(screen.getByText("Dune")).toBeTruthy();
    expect(screen.getByText("Frank Herbert")).toBeTruthy();
    expect(screen.getByText("A desert planet story.")).toBeTruthy();
  });

  it("shows fallback text when description is empty", () => {
    render(<AboutBookModal {...defaultProps} description="" />);

    expect(
      screen.getByText("No description available for this book yet."),
    ).toBeTruthy();
  });

  it("shows fallback text when description is null", () => {
    render(<AboutBookModal {...defaultProps} description={null} />);

    expect(
      screen.getByText("No description available for this book yet."),
    ).toBeTruthy();
  });

  it("calls onClose when the backdrop is pressed", () => {
    render(<AboutBookModal {...defaultProps} />);

    fireEvent.press(screen.getByLabelText("Close about modal"));
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the close button is pressed", () => {
    render(<AboutBookModal {...defaultProps} />);

    fireEvent.press(screen.getByLabelText("Close"));
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });
});
