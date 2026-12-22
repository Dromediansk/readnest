import type { ReactElement } from "react";
import { act, screen } from "@testing-library/react-native";

/** The header isn't rendered in tests, so press its right button directly. */
export const pressHeaderRight = async () => {
  const [header] = screen.container.queryAll(
    ({ type }) => type === "Stack.Screen",
  );
  const button = header.props.options.headerRight({}) as ReactElement<{
    onPress: () => void;
  }>;
  await act(() => button.props.onPress());
};
