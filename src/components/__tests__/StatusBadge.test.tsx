import { render, screen, fireEvent } from "@testing-library/react-native";

import { StatusBadge } from "../StatusBadge";

describe("StatusBadge", () => {
  it('renders "To Read" for status "to-read"', async () => {
    await render(<StatusBadge status="to-read" />);
    expect(screen.getByText("To Read")).toBeTruthy();
  });

  it('renders "Reading" for status "reading"', async () => {
    await render(<StatusBadge status="reading" />);
    expect(screen.getByText("Reading")).toBeTruthy();
  });

  it('renders "Finished" for status "finished"', async () => {
    await render(<StatusBadge status="finished" />);
    expect(screen.getByText("Finished")).toBeTruthy();
  });

  it("renders as a button when onPress is provided", async () => {
    await render(<StatusBadge status="reading" onPress={jest.fn()} />);
    expect(
      screen.getByRole("button", { name: /status: reading/i }),
    ).toBeTruthy();
  });

  it("does not render a button role when onPress is undefined", async () => {
    await render(<StatusBadge status="reading" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("calls onPress when tapped", async () => {
    const onPress = jest.fn();
    await render(<StatusBadge status="reading" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
