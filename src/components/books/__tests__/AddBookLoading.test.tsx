import type { ReactElement } from "react";
import { render, screen } from "@testing-library/react-native";

import { AddBookScreen } from "../../../../app/add-book";
import { AddBookManualScreen } from "../../../../app/add-book-manual";
import { useBooksStore } from "@/store/booksStore";

const screens: [string, ReactElement, RegExp][] = [
  ["search", <AddBookScreen key="search" />, /Title or author/],
  ["form", <AddBookManualScreen key="form" />, /Harry Potter and/],
];

// Saving before the library has loaded would overwrite it.
describe.each(screens)("add a book by %s", (_name, ui, field) => {
  it("waits until the library has loaded", () => {
    useBooksStore.setState({ books: [], hasHydrated: false });
    render(ui);
    expect(screen.queryByPlaceholderText(field)).toBeNull();
  });

  it("opens once it has", () => {
    useBooksStore.setState({ books: [], hasHydrated: true });
    render(ui);
    expect(screen.getByPlaceholderText(field)).toBeTruthy();
  });
});
