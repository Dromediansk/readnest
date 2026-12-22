import { fireEvent, render, screen } from "@testing-library/react-native";

import { BookCover } from "../BookCover";

const hidden = { includeHiddenElements: true };

describe("BookCover", () => {
  it("shows the title on a tile when there is no cover", async () => {
    await render(<BookCover book={{ title: "Range" }} size="small" />);
    expect(screen.getByText("Range", hidden)).toBeTruthy();
    expect(screen.queryByTestId("book-cover", hidden)).toBeNull();
  });

  it("falls back to the tile when the cover can't load", async () => {
    await render(
      <BookCover
        book={{ title: "Range", cover: "https://x/1.jpg" }}
        size="medium"
      />,
    );
    expect(screen.queryByText("Range", hidden)).toBeNull();
    await fireEvent(screen.getByTestId("book-cover", hidden), "error");
    expect(screen.getByText("Range", hidden)).toBeTruthy();
  });
});
