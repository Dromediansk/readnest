import { router } from "expo-router";

import { BookPicker } from "@/components/books/BookPicker";
import { useBooksStore } from "@/store/booksStore";

export const AddBookScreen = () => {
  const { hasHydrated } = useBooksStore();

  // Saving before the library has loaded would overwrite it.
  if (!hasHydrated) return null;
  return (
    <BookPicker
      newBookStatus="to-read"
      onPick={(id) =>
        router.replace({ pathname: "/books/[id]", params: { id } })
      }
      onManual={() => router.replace("/add-book-manual")}
    />
  );
};

export default AddBookScreen;
