import { render, screen, fireEvent } from "@testing-library/react-native";
import { router } from "expo-router";

import { BookCard } from "../BookCard";
import { makeBook } from "@/test-utils/factories";

describe("BookCard", () => {
  it("renders book title, author, and genre", async () => {
    const book = makeBook({
      title: "Dune",
      author: "Frank Herbert",
      genre: "Sci-Fi",
    });
    await render(<BookCard book={book} />);

    expect(screen.getByText("Dune")).toBeTruthy();
    expect(screen.getByText("Frank Herbert")).toBeTruthy();
    expect(screen.getByText("Sci-Fi")).toBeTruthy();
  });

  it("renders insight count from insightIds length", async () => {
    const book = makeBook({ insightIds: ["i1", "i2", "i3"] });
    await render(<BookCard book={book} />);

    expect(screen.getByText("3")).toBeTruthy();
  });

  it("renders 0 when insightIds is empty", async () => {
    const book = makeBook({ insightIds: [] });
    await render(<BookCard book={book} />);

    expect(screen.getByText("0")).toBeTruthy();
  });

  it("navigates to /books/[id] on press", async () => {
    const book = makeBook({ id: "bk-42" });
    await render(<BookCard book={book} />);

    await fireEvent.press(
      screen.getByRole("button", { name: /view details/i }),
    );

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/books/[id]",
      params: { id: "bk-42" },
    });
  });

  it("has correct accessibility label", async () => {
    const book = makeBook({ title: "Dune" });
    await render(<BookCard book={book} />);

    expect(screen.getByLabelText("View details for Dune")).toBeTruthy();
  });
});
