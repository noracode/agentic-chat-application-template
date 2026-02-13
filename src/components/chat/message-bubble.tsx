"use client";

import { Bot, User } from "lucide-react";

import { cn } from "@/lib/utils";

import { MarkdownContent } from "./markdown-content";
import { MessageReactions } from "./message-reactions";

interface MessageBubbleProps {
  id: string;
  role: string;
  content: string;
  reactions?: Record<string, number> | null;
  suggestedReactions?: string[] | null;
  onReact?: (messageId: string, emoji: string) => void;
}

export function MessageBubble({
  id,
  role,
  content,
  reactions,
  suggestedReactions,
  onReact,
}: MessageBubbleProps) {
  const isUser = role === "user";

  return (
    <div className={cn("flex gap-3 px-4 py-3", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <div className="bg-muted ring-primary/20 flex size-8 shrink-0 items-center justify-center rounded-full ring-1">
          <Bot className="text-muted-foreground size-4" />
        </div>
      )}
      <div className="flex flex-col gap-0 max-w-[80%]">
        <div
          className={cn(
            "rounded-2xl px-4 py-2.5",
            isUser
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
              : "bg-muted text-foreground",
          )}
        >
          {isUser ? (
            <p className="text-sm whitespace-pre-wrap">{content}</p>
          ) : (
            <MarkdownContent content={content} />
          )}
        </div>
        {onReact && (
          <MessageReactions
            messageId={id}
            reactions={reactions ?? null}
            suggestedReactions={suggestedReactions ?? null}
            onReact={(emoji) => onReact(id, emoji)}
          />
        )}
      </div>
      {isUser && (
        <div className="bg-primary flex size-8 shrink-0 items-center justify-center rounded-full">
          <User className="text-primary-foreground size-4" />
        </div>
      )}
    </div>
  );
}
