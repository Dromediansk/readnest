import { router } from "expo-router";

import { BookPicker } from "@/components/books/BookPicker";

export const AddBookScreen = () => (
  <BookPicker
    newBookStatus="to-read"
    onPick={(id) => router.replace({ pathname: "/books/[id]", params: { id } })}
    onManual={() => router.replace("/add-book-manual")}
  />
);

export default AddBookScreen;
