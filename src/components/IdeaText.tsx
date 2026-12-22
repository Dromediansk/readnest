import { Text, View } from "react-native";

import type { Insight } from "@/types/insight";

type IdeaTextProps = {
  insight: Insight;
  size?: "regular" | "large";
};

const toQuotation = (text: string) =>
  `“${text.trim().replace(/^["“„”]+|["“”]+$/g, "")}”`;

export const IdeaText = ({ insight, size = "regular" }: IdeaTextProps) => {
  const isQuote = insight.kind === "quote";
  const isLarge = size === "large";

  return (
    <View className="gap-3">
      <Text
        className={`text-text ${isQuote ? "font-sansMedium" : "font-sans"} ${
          isLarge ? "text-xl leading-8" : "text-base leading-6"
        }`}
      >
        {isQuote ? toQuotation(insight.content) : insight.content}
      </Text>
      {insight.note ? (
        <View className="border-l-2 border-brand pl-3">
          <Text className="text-base font-sans text-text-muted">
            {insight.note}
          </Text>
        </View>
      ) : null}
    </View>
  );
};
