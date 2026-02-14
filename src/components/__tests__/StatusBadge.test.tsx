import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";

import { StatusBadge } from "../StatusBadge";

describe("StatusBadge", () => {
  it('renders "To Read" for status "to-read"', () => {
    render(<StatusBadge status="to-read" />);
    expect(screen.getByText("To Read")).toBeTruthy();
  });

  it('renders "Reading" for status "reading"', () => {
    render(<StatusBadge status="reading" />);
    expect(screen.getByText("Reading")).toBeTruthy();
  });

  it('renders "Finished" for status "finished"', () => {
    render(<StatusBadge status="finished" />);
    expect(screen.getByText("Finished")).toBeTruthy();
  });

  it("renders as a button when onPress is provided", () => {
    render(<StatusBadge status="reading" onPress={jest.fn()} />);
    expect(
      screen.getByRole("button", { name: /status: reading/i }),
    ).toBeTruthy();
  });

  it("does not render a button role when onPress is undefined", () => {
    render(<StatusBadge status="reading" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("calls onPress when tapped", () => {
    const onPress = jest.fn();
    render(<StatusBadge status="reading" onPress={onPress} />);

    fireEvent.press(screen.getByRole("button"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
