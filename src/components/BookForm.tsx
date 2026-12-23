import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Keyboard, Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { type BookGenre, type BookStatus } from "@/types/book";
import { fitToLimits, type BookResult } from "@/utils/bookLookup";
import { themeColors } from "@/utils/colors";
import {
  MAX_BOOK_AUTHOR_CHARS,
  MAX_BOOK_DESCRIPTION_CHARS,
  MAX_BOOK_TITLE_CHARS,
} from "@/utils/contants";
import { FindOnline } from "./books/FindOnline";
import { FormGenresSection } from "./FormGenresSection";
import { DateField } from "./shared/DateField";
import { CharacterCountHint } from "./shared/CharacterCountHint";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

export type BookFormValues = {
  title: string;
  author: string;
  description: string;
  genre: BookGenre;
  status: BookStatus;
  createdAt?: string;
  finishedAt?: string;
  cover?: string;
  pageCount?: number;
};

export type BookFormHandle = {
  submit: () => void;
};

type BookFormProps = {
  initialValues?: Partial<BookFormValues>;
  /** Offers to fill in the details from an online search. */
  canFindOnline?: boolean;
  onCanSubmitChange?: (canSubmit: boolean) => void;
  onSubmit: (values: BookFormValues) => void;
};

const STATUSES: { value: BookStatus; label: string }[] = [
  { value: "to-read", label: "To Read" },
  { value: "reading", label: "Reading" },
  { value: "finished", label: "Finished" },
];

export const BookForm = forwardRef<BookFormHandle, BookFormProps>(
  (
    { initialValues, canFindOnline = false, onCanSubmitChange, onSubmit },
    ref
  ) => {
    const [title, setTitle] = useState(initialValues?.title ?? "");
    const [author, setAuthor] = useState(initialValues?.author ?? "");
    const [description, setDescription] = useState(
      initialValues?.description ?? ""
    );
    const [genre, setGenre] = useState<BookGenre>(
      initialValues?.genre ?? "Unknown"
    );
    const [createdAt, setCreatedAt] = useState<Date>(
      initialValues?.createdAt ? new Date(initialValues.createdAt) : new Date()
    );
    const [finishedAt, setFinishedAt] = useState<Date>(
      initialValues?.finishedAt
        ? new Date(initialValues.finishedAt)
        : new Date()
    );
    const [status, setStatus] = useState<BookStatus>(
      initialValues?.status ?? "to-read"
    );

    const [cover, setCover] = useState(initialValues?.cover);
    const [pageCount, setPageCount] = useState(initialValues?.pageCount);

    const filledInDescription = useRef("");

    const fillIn = (result: BookResult) => {
      const fitted = fitToLimits(result);
      setTitle(fitted.title);
      if (fitted.author) setAuthor(fitted.author);
      if (result.cover) setCover(result.cover);
      if (result.pageCount) setPageCount(result.pageCount);

      // Replace a description from an earlier pick, never the reader's own.
      const isReplaceable =
        !description.trim() || description === filledInDescription.current;
      if (isReplaceable) {
        filledInDescription.current = fitted.description ?? "";
        setDescription(filledInDescription.current);
      }
    };

    const [isBookDetailsExpanded, setIsBookDetailsExpanded] = useState(true);
    const [isAdditionalDetailsExpanded, setIsAdditionalDetailsExpanded] =
      useState(true);

    const canSave = useMemo(() => {
      return (
        title.trim().length > 0 &&
        title.length <= MAX_BOOK_TITLE_CHARS &&
        author.length <= MAX_BOOK_AUTHOR_CHARS &&
        description.length <= MAX_BOOK_DESCRIPTION_CHARS
      );
    }, [author, description, title]);

    useEffect(() => {
      onCanSubmitChange?.(canSave);
    }, [canSave, onCanSubmitChange]);

    const handleSubmit = useCallback(() => {
      if (!canSave) return;

      onSubmit({
        title: title.trim(),
        author: author.trim(),
        description: description.trim(),
        genre,
        status,
        createdAt: createdAt.toISOString(),
        finishedAt:
          status === "finished" ? finishedAt.toISOString() : undefined,
        cover,
        pageCount,
      });
    }, [
      author,
      canSave,
      cover,
      createdAt,
      description,
      finishedAt,
      genre,
      onSubmit,
      pageCount,
      status,
      title,
    ]);

    useImperativeHandle(
      ref,
      () => ({
        submit: handleSubmit,
      }),
      [handleSubmit]
    );

    return (
      <KeyboardAwareScrollView
        bottomOffset={62}
        keyboardShouldPersistTaps="handled"
        className="flex-1 px-4 py-4"
      >
        {/* Book Details Section */}
        <View className="mb-3">
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              setIsBookDetailsExpanded((prev) => !prev);
            }}
            className="mb-2 flex-row items-center justify-between rounded-control border border-border bg-surface-muted px-card py-4"
            accessibilityRole="button"
            accessibilityLabel={`${isBookDetailsExpanded ? "Collapse" : "Expand"} Book Details`}
          >
            <Text className="text-base font-sansSemibold text-text">
              Book Details
            </Text>
            <Ionicons
              name={isBookDetailsExpanded ? "chevron-up" : "chevron-down"}
              size={20}
              color={themeColors.text.muted}
            />
          </Pressable>

          {isBookDetailsExpanded && (
            <View className="px-4">
              <View className="mb-5">
                <Text className="mb-2 text-sm font-sansMedium text-text">
                  Book name *
                </Text>
                <TextInput
                  testID="book-title-input"
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Harry Potter and the Sorcerer's Stone"
                  placeholderTextColor={themeColors.text.placeholder}
                  className="rounded-control border border-border bg-surface px-card py-field text-base font-sans text-text"
                  autoCapitalize="words"
                  returnKeyType="done"
                  autoFocus
                  maxLength={MAX_BOOK_TITLE_CHARS}
                />
                <CharacterCountHint
                  current={title.length}
                  max={MAX_BOOK_TITLE_CHARS}
                />
              </View>

              <View className="mb-5">
                <Text className="mb-2 text-sm font-sansMedium text-text">
                  Author
                </Text>
                <TextInput
                  testID="book-author-input"
                  value={author}
                  onChangeText={setAuthor}
                  placeholder="J.K. Rowling"
                  placeholderTextColor={themeColors.text.placeholder}
                  className="rounded-control border border-border bg-surface px-card py-field text-base font-sans text-text"
                  autoCapitalize="words"
                  maxLength={MAX_BOOK_AUTHOR_CHARS}
                />
                <CharacterCountHint
                  current={author.length}
                  max={MAX_BOOK_AUTHOR_CHARS}
                />
              </View>

              {canFindOnline && (
                <FindOnline title={title} author={author} onPick={fillIn} />
              )}

              <View className="mb-6">
                <Text className="mb-2 text-sm font-sansMedium text-text">
                  Genre
                </Text>
                <FormGenresSection genre={genre} setGenre={setGenre} />
              </View>
            </View>
          )}
        </View>

        {/* Additional Details Section */}
        <View className="mb-3">
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              setIsAdditionalDetailsExpanded((prev) => !prev);
            }}
            className="mb-2 flex-row items-center justify-between rounded-control border border-border bg-surface-muted px-card py-4"
            accessibilityRole="button"
            accessibilityLabel={`${isAdditionalDetailsExpanded ? "Collapse" : "Expand"} Additional Details`}
          >
            <Text className="text-base font-sansSemibold text-text">
              Additional Details
            </Text>
            <Ionicons
              name={isAdditionalDetailsExpanded ? "chevron-up" : "chevron-down"}
              size={20}
              color={themeColors.text.muted}
            />
          </Pressable>

          {isAdditionalDetailsExpanded && (
            <View className="px-4">
              <View className="mb-5">
                <Text className="mb-2 text-sm font-sansMedium text-text">
                  Description
                </Text>
                <TextInput
                  testID="book-description-input"
                  value={description}
                  onChangeText={setDescription}
                  placeholder="The story of a young wizard, Harry Potter, who discovers he's a wizard and attends Hogwarts School of Witchcraft and Wizardry..."
                  placeholderTextColor={themeColors.text.placeholder}
                  className="h-32 rounded-control border border-border bg-surface px-card py-field text-base font-sans text-text"
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                  maxLength={MAX_BOOK_DESCRIPTION_CHARS}
                />
                <CharacterCountHint
                  current={description.length}
                  max={MAX_BOOK_DESCRIPTION_CHARS}
                />
              </View>

              <View className="mb-6">
                <DateField
                  label="Creation Date"
                  date={createdAt}
                  setDate={setCreatedAt}
                />
              </View>

              <View className="mb-6">
                <Text className="mb-2 text-sm font-sansMedium text-text">
                  Status
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {STATUSES.map((s) => {
                    const selected = s.value === status;
                    return (
                      <Pressable
                        key={s.value}
                        onPress={() => setStatus(s.value)}
                        className={
                          selected
                            ? "rounded-full bg-brand px-card py-2"
                            : "rounded-full border border-border bg-surface px-card py-2"
                        }
                        accessibilityRole="button"
                        accessibilityLabel={`Set status to ${s.label}`}
                      >
                        <Text
                          className={
                            selected
                              ? "text-sm font-sansSemibold text-text-inverse"
                              : "text-sm font-sansSemibold text-text"
                          }
                        >
                          {s.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {status === "finished" && (
                <View className="mb-6">
                  <DateField
                    label="When did you finish the book?"
                    date={finishedAt}
                    setDate={setFinishedAt}
                  />
                </View>
              )}
            </View>
          )}
        </View>
      </KeyboardAwareScrollView>
    );
  }
);

BookForm.displayName = "BookForm";
