import React, { createRef } from "react";
import { render, screen, fireEvent, act } from "@testing-library/react-native";

import { BookForm, type BookFormHandle } from "../BookForm";

// Mock DateField to avoid native date picker
jest.mock("../shared/DateField", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Text } = require("react-native");
  return {
    __esModule: true,
    DateField: ({ label }: { label: string }) => <Text>{label}</Text>,
  };
});

// Mock CharacterCountHint
jest.mock("../shared/CharacterCountHint", () => {
  return {
    __esModule: true,
    CharacterCountHint: () => null,
  };
});

// Mock FormGenresSection to avoid complex picker
jest.mock("../FormGenresSection", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Text } = require("react-native");
  return {
    __esModule: true,
    FormGenresSection: () => <Text>GenreSelector</Text>,
  };
});

describe("BookForm", () => {
  it("renders all major form fields", () => {
    render(<BookForm onSubmit={jest.fn()} />);

    expect(screen.getByText("Book Details")).toBeTruthy();
    expect(screen.getByText("Book name *")).toBeTruthy();
    expect(screen.getByText("Author")).toBeTruthy();
    expect(screen.getByText("GenreSelector")).toBeTruthy();
    expect(screen.getByText("Additional Details")).toBeTruthy();
    expect(screen.getByText("Description")).toBeTruthy();
    expect(screen.getByText("Status")).toBeTruthy();
  });

  it("populates fields from initialValues", () => {
    render(
      <BookForm
        initialValues={{ title: "Dune", author: "Frank Herbert" }}
        onSubmit={jest.fn()}
      />,
    );

    expect(screen.getByDisplayValue("Dune")).toBeTruthy();
    expect(screen.getByDisplayValue("Frank Herbert")).toBeTruthy();
  });

  it("reports canSubmit=false when title is empty via onCanSubmitChange", () => {
    const onCanSubmitChange = jest.fn();
    render(
      <BookForm onSubmit={jest.fn()} onCanSubmitChange={onCanSubmitChange} />,
    );

    // Initial call: title is empty → canSave = false
    expect(onCanSubmitChange).toHaveBeenCalledWith(false);
  });

  it("reports canSubmit=true when title has content", () => {
    const onCanSubmitChange = jest.fn();
    render(
      <BookForm
        initialValues={{ title: "Dune" }}
        onSubmit={jest.fn()}
        onCanSubmitChange={onCanSubmitChange}
      />,
    );

    expect(onCanSubmitChange).toHaveBeenCalledWith(true);
  });

  it("ref.submit() calls onSubmit with form values when canSave is true", () => {
    const onSubmit = jest.fn();
    const ref = createRef<BookFormHandle>();

    render(
      <BookForm
        ref={ref}
        initialValues={{ title: "Dune", author: "Frank Herbert" }}
        onSubmit={onSubmit}
      />,
    );

    act(() => {
      ref.current?.submit();
    });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Dune",
        author: "Frank Herbert",
      }),
    );
  });

  it("ref.submit() does nothing when title is empty", () => {
    const onSubmit = jest.fn();
    const ref = createRef<BookFormHandle>();

    render(<BookForm ref={ref} onSubmit={onSubmit} />);

    act(() => {
      ref.current?.submit();
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows the Finished date field only when status is 'finished'", () => {
    render(<BookForm onSubmit={jest.fn()} />);

    // Default status is "to-read", so finished date should not appear
    expect(
      screen.queryByText("When did you finish the book?"),
    ).toBeNull();

    // Tap the "Finished" status button
    fireEvent.press(screen.getByRole("button", { name: /set status to finished/i }));

    expect(
      screen.getByText("When did you finish the book?"),
    ).toBeTruthy();
  });

  it("trims title and author on submit", () => {
    const onSubmit = jest.fn();
    const ref = createRef<BookFormHandle>();

    render(
      <BookForm
        ref={ref}
        initialValues={{ title: "  Dune  ", author: "  Frank Herbert  " }}
        onSubmit={onSubmit}
      />,
    );

    act(() => {
      ref.current?.submit();
    });

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Dune",
        author: "Frank Herbert",
      }),
    );
  });
});
