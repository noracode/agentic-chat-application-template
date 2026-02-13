"use client";

import { Sparkles } from "lucide-react";

interface MessageReactionsProps {
  messageId: string;
  reactions: Record<string, number> | null;
  suggestedReactions: string[] | null;
  onReact: (emoji: string) => void;
}

export function MessageReactions({
  reactions,
  suggestedReactions,
  onReact,
}: MessageReactionsProps) {
  const reactionEntries = reactions ? Object.entries(reactions) : [];
  const suggestions = suggestedReactions ?? [];

  return (
    <div className="flex flex-wrap items-center gap-1 mt-1.5">
      {reactionEntries.map(([emoji, count]) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onReact(emoji)}
          className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-muted hover:bg-muted/80 transition-colors"
        >
          <span>{emoji}</span>
          <span className="font-medium">{count}</span>
        </button>
      ))}

      {suggestions.length > 0 && (
        <div className="flex items-center gap-1 ml-1">
          <Sparkles className="size-3 text-muted-foreground" />
          {suggestions
            .filter((emoji) => !reactions?.[emoji])
            .slice(0, 3)
            .map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onReact(emoji)}
                className="inline-flex items-center px-2 py-0.5 text-sm rounded-full border border-dashed border-muted-foreground/30 hover:bg-muted/50 transition-colors opacity-60 hover:opacity-100"
                title="AI suggested"
              >
                {emoji}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
