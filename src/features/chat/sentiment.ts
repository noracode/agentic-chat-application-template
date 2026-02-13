/**
 * Keyword-based sentiment analysis for reaction suggestions
 */

const SENTIMENT_KEYWORDS = {
  positive: [
    "great",
    "good",
    "thanks",
    "awesome",
    "excellent",
    "love",
    "perfect",
    "helpful",
    "amazing",
  ],
  negative: ["bad", "wrong", "error", "issue", "problem", "fail", "broken", "bug"],
  question: ["?", "how", "what", "why", "when", "where", "can you", "could you"],
  celebration: ["success", "won", "completed", "finished", "done", "achieved"],
  empathy: ["sorry", "unfortunately", "sad", "apologize"],
};

const EMOJI_MAP = {
  positive: "👍",
  negative: "👎",
  question: "🤔",
  celebration: "🎉",
  empathy: "❤️",
  neutral: "😊",
};

export function suggestReactions(content: string): string[] {
  const lower = content.toLowerCase();
  const suggestions = new Set<string>();

  if (SENTIMENT_KEYWORDS.positive.some((word) => lower.includes(word))) {
    suggestions.add(EMOJI_MAP.positive);
  }
  if (SENTIMENT_KEYWORDS.negative.some((word) => lower.includes(word))) {
    suggestions.add(EMOJI_MAP.negative);
  }
  if (SENTIMENT_KEYWORDS.question.some((word) => lower.includes(word))) {
    suggestions.add(EMOJI_MAP.question);
  }
  if (SENTIMENT_KEYWORDS.celebration.some((word) => lower.includes(word))) {
    suggestions.add(EMOJI_MAP.celebration);
  }
  if (SENTIMENT_KEYWORDS.empathy.some((word) => lower.includes(word))) {
    suggestions.add(EMOJI_MAP.empathy);
  }

  const result = Array.from(suggestions);
  if (result.length < 2) {
    result.push(EMOJI_MAP.neutral);
  }

  return result.slice(0, 3);
}

export const AVAILABLE_REACTIONS = ["👍", "👎", "😊", "🤔", "❤️", "🎉"] as const;
