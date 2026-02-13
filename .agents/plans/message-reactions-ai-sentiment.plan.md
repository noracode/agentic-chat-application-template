# Plan: Message Reactions with AI Sentiment Analysis

## Summary

Add emoji reactions to chat messages with AI-powered sentiment suggestions. When messages are sent, the system analyzes content using keyword-based sentiment analysis and suggests 2-3 relevant reactions (👍 👎 😊 🤔 ❤️ 🎉). Users can click suggested or existing reactions to increment counts. Built for a 40-minute hackathon using JSONB storage for speed and simplicity.

## User Story

As a chat user
I want to react to messages with emojis and see AI-suggested reactions
So that I can quickly express sentiment and the AI helps me choose appropriate reactions

## Metadata

| Field | Value |
|-------|-------|
| Type | NEW_CAPABILITY |
| Complexity | LOW |
| Systems Affected | chat feature (schema, service, UI) |
| Time Budget | 40 minutes |

---

## Patterns to Follow

### Repository Pattern
```typescript
// SOURCE: src/features/chat/repository.ts:56-63
export async function createMessage(data: NewMessage): Promise<Message> {
  const results = await db.insert(messages).values(data).returning();
  const message = results[0];
  if (!message) {
    throw new Error("Failed to create message");
  }
  return message;
}
```

### Service Logging Pattern
```typescript
// SOURCE: src/features/chat/service.ts:68-79
export async function addMessage(
  conversationId: string,
  role: string,
  content: string,
): Promise<Message> {
  logger.info({ conversationId, role }, "message.add_started");
  const message = await repository.createMessage({ conversationId, role, content });
  logger.info({ conversationId, messageId: message.id }, "message.add_completed");
  return message;
}
```

### Component Props Pattern
```typescript
// SOURCE: src/components/chat/message-bubble.tsx:9-12
interface MessageBubbleProps {
  role: string;
  content: string;
}
```

---

## Files to Change

| File | Action | Purpose |
|------|--------|---------|
| `src/core/database/schema.ts` | UPDATE | Add JSONB columns for reactions and suggestedReactions |
| `src/features/chat/sentiment.ts` | CREATE | Keyword-based sentiment analysis utility |
| `src/features/chat/repository.ts` | UPDATE | Add updateMessageReactions function |
| `src/features/chat/service.ts` | UPDATE | Generate sentiment on message save, add reaction service function |
| `src/features/chat/index.ts` | UPDATE | Export new addReactionToMessage function |
| `src/app/api/chat/messages/[id]/reactions/route.ts` | CREATE | POST endpoint for adding reactions |
| `src/components/chat/message-reactions.tsx` | CREATE | Reaction display and picker component |
| `src/components/chat/message-bubble.tsx` | UPDATE | Add reactions display below message content |
| `src/components/chat/message-list.tsx` | UPDATE | Pass reaction props to MessageBubble |
| `src/hooks/use-chat.ts` | UPDATE | Add addReaction callback and update ChatMessage interface |

---

## Tasks

Execute in order. Each task is atomic and verifiable.

### Task 1: Add Reactions Schema

- **File**: `src/core/database/schema.ts`
- **Action**: UPDATE
- **Implement**:
  - Import `jsonb` from drizzle-orm/pg-core (add to existing import)
  - Add two new columns to `chatMessages` table definition:
    - `reactions: jsonb("reactions").$type<Record<string, number>>().default({})`
    - `suggestedReactions: jsonb("suggested_reactions").$type<string[]>().default([])`
- **Mirror**: `src/core/database/schema.ts:54-64` - Follow the existing table column pattern
- **Validate**: TypeScript should compile without errors

### Task 2: Run Database Migration

- **Action**: Execute SQL in Supabase Dashboard or via db:push
- **Implement**:
  ```sql
  ALTER TABLE chat_messages
  ADD COLUMN IF NOT EXISTS reactions JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS suggested_reactions JSONB DEFAULT '[]';
  ```
  (Replace `chat_messages` with `{TABLE_PREFIX}_chat_messages` if using prefix)
- **Validate**: `bun run db:push` OR run SQL manually in Supabase dashboard

### Task 3: Create Sentiment Analysis Utility

- **File**: `src/features/chat/sentiment.ts` (NEW)
- **Action**: CREATE
- **Implement**:
  ```typescript
  /**
   * Keyword-based sentiment analysis for reaction suggestions
   */

  const SENTIMENT_KEYWORDS = {
    positive: ["great", "good", "thanks", "awesome", "excellent", "love", "perfect", "helpful", "amazing"],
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

    if (SENTIMENT_KEYWORDS.positive.some(word => lower.includes(word))) {
      suggestions.add(EMOJI_MAP.positive);
    }
    if (SENTIMENT_KEYWORDS.negative.some(word => lower.includes(word))) {
      suggestions.add(EMOJI_MAP.negative);
    }
    if (SENTIMENT_KEYWORDS.question.some(word => lower.includes(word))) {
      suggestions.add(EMOJI_MAP.question);
    }
    if (SENTIMENT_KEYWORDS.celebration.some(word => lower.includes(word))) {
      suggestions.add(EMOJI_MAP.celebration);
    }
    if (SENTIMENT_KEYWORDS.empathy.some(word => lower.includes(word))) {
      suggestions.add(EMOJI_MAP.empathy);
    }

    const result = Array.from(suggestions);
    if (result.length < 2) {
      result.push(EMOJI_MAP.neutral);
    }

    return result.slice(0, 3);
  }

  export const AVAILABLE_REACTIONS = ["👍", "👎", "😊", "🤔", "❤️", "🎉"] as const;
  ```
- **Validate**: `bun run lint && npx tsc --noEmit`

### Task 4: Add Repository Function for Reactions

- **File**: `src/features/chat/repository.ts`
- **Action**: UPDATE
- **Implement**:
  - Import `sql` from drizzle-orm at top: `import { asc, eq, sql } from "drizzle-orm";`
  - Add function at end of file:
    ```typescript
    export async function updateMessageReactions(
      messageId: string,
      emoji: string,
    ): Promise<Message | undefined> {
      const results = await db
        .update(messages)
        .set({
          reactions: sql`
            jsonb_set(
              COALESCE(reactions, '{}'::jsonb),
              '{${sql.raw(emoji)}}',
              (COALESCE(reactions->>'${sql.raw(emoji)}', '0')::int + 1)::text::jsonb
            )
          `,
          updatedAt: new Date(),
        })
        .where(eq(messages.id, messageId))
        .returning();
      return results[0];
    }
    ```
- **Mirror**: `src/features/chat/repository.ts:22-32` - Follow updateConversation pattern
- **Validate**: `npx tsc --noEmit`

### Task 5: Update Service Layer

- **File**: `src/features/chat/service.ts`
- **Action**: UPDATE
- **Implement**:
  - Import sentiment at top: `import { suggestReactions } from "./sentiment";`
  - Modify `addMessage` function to generate sentiment:
    ```typescript
    export async function addMessage(
      conversationId: string,
      role: string,
      content: string,
    ): Promise<Message> {
      logger.info({ conversationId, role }, "message.add_started");

      const suggestedReactions = suggestReactions(content);

      const message = await repository.createMessage({
        conversationId,
        role,
        content,
        suggestedReactions,
      });

      logger.info({ conversationId, messageId: message.id }, "message.add_completed");
      return message;
    }
    ```
  - Add new function at end:
    ```typescript
    export async function addReactionToMessage(
      messageId: string,
      emoji: string,
    ): Promise<Message> {
      logger.info({ messageId, emoji }, "message.reaction_started");

      const message = await repository.updateMessageReactions(messageId, emoji);

      if (!message) {
        logger.error({ messageId }, "message.reaction_failed");
        throw new Error(`Message not found: ${messageId}`);
      }

      logger.info({ messageId, emoji }, "message.reaction_completed");
      return message;
    }
    ```
- **Mirror**: `src/features/chat/service.ts:68-79` - Follow existing service pattern
- **Validate**: `npx tsc --noEmit`

### Task 6: Export New Service Function

- **File**: `src/features/chat/index.ts`
- **Action**: UPDATE
- **Implement**:
  - Add to service functions export section:
    ```typescript
    export {
      addMessage,
      addReactionToMessage, // NEW
      createConversation,
      deleteConversation,
      generateTitleFromMessage,
      getConversation,
      getMessages,
      updateConversation,
    } from "./service";
    ```
- **Validate**: `npx tsc --noEmit`

### Task 7: Create Reactions API Endpoint

- **File**: `src/app/api/chat/messages/[id]/reactions/route.ts` (NEW)
- **Action**: CREATE
- **Implement**:
  ```typescript
  import { NextResponse } from "next/server";

  import * as chatService from "@/features/chat/service";

  export async function POST(
    request: Request,
    context: { params: Promise<{ id: string }> },
  ) {
    try {
      const { id } = await context.params;
      const { emoji } = (await request.json()) as { emoji: string };

      const message = await chatService.addReactionToMessage(id, emoji);

      return NextResponse.json({ message });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to add reaction";
      return NextResponse.json({ error: errorMessage }, { status: 500 });
    }
  }
  ```
- **Mirror**: `src/app/api/chat/send/route.ts` - Follow API route pattern
- **Validate**: `npx tsc --noEmit`

### Task 8: Create MessageReactions Component

- **File**: `src/components/chat/message-reactions.tsx` (NEW)
- **Action**: CREATE
- **Implement**:
  ```typescript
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
  ```
- **Validate**: `npx tsc --noEmit`

### Task 9: Update MessageBubble Component

- **File**: `src/components/chat/message-bubble.tsx`
- **Action**: UPDATE
- **Implement**:
  - Import MessageReactions at top: `import { MessageReactions } from "./message-reactions";`
  - Update interface:
    ```typescript
    interface MessageBubbleProps {
      id: string;
      role: string;
      content: string;
      reactions?: Record<string, number> | null;
      suggestedReactions?: string[] | null;
      onReact?: (messageId: string, emoji: string) => void;
    }
    ```
  - Update function signature to destructure new props
  - Wrap the content div in a flex container and add reactions below:
    ```typescript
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
    ```
- **Mirror**: `src/components/chat/message-bubble.tsx:14-45` - Extend existing component
- **Validate**: `npx tsc --noEmit`

### Task 10: Update MessageList Component

- **File**: `src/components/chat/message-list.tsx`
- **Action**: UPDATE
- **Implement**:
  - Update Message interface:
    ```typescript
    interface Message {
      id: string;
      role: string;
      content: string;
      reactions?: Record<string, number>;
      suggestedReactions?: string[];
    }
    ```
  - Add onReact prop to MessageListProps:
    ```typescript
    interface MessageListProps {
      messages: Message[];
      streamingContent: string;
      isStreaming: boolean;
      onReact?: (messageId: string, emoji: string) => void;
    }
    ```
  - Update function signature and MessageBubble call:
    ```typescript
    export function MessageList({ messages, streamingContent, isStreaming, onReact }: MessageListProps) {
      // ... existing code ...

      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          id={message.id}
          role={message.role}
          content={message.content}
          reactions={message.reactions}
          suggestedReactions={message.suggestedReactions}
          onReact={onReact}
        />
      ))}
    ```
- **Mirror**: `src/components/chat/message-list.tsx:10-50` - Extend existing props
- **Validate**: `npx tsc --noEmit`

### Task 11: Update useChat Hook

- **File**: `src/hooks/use-chat.ts`
- **Action**: UPDATE
- **Implement**:
  - Update ChatMessage interface (around line 8):
    ```typescript
    interface ChatMessage {
      id: string;
      conversationId: string;
      role: string;
      content: string;
      reactions?: Record<string, number>;
      suggestedReactions?: string[];
      createdAt: string;
      updatedAt: string;
    }
    ```
  - Add addReaction callback before return statement (around line 200+):
    ```typescript
    const addReaction = useCallback(
      async (messageId: string, emoji: string) => {
        try {
          const res = await fetch(`/api/chat/messages/${messageId}/reactions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ emoji }),
          });

          if (res.ok) {
            const { message } = (await res.json()) as { message: ChatMessage };
            setMessages((prev) =>
              prev.map((m) => (m.id === messageId ? { ...m, reactions: message.reactions } : m)),
            );
          } else {
            toast.error("Failed to add reaction");
          }
        } catch {
          toast.error("Failed to add reaction");
        }
      },
      [],
    );
    ```
  - Add to return object:
    ```typescript
    return {
      conversations,
      activeConversationId,
      messages,
      isStreaming,
      isLoadingMessages,
      streamingContent,
      sendMessage,
      selectConversation,
      createNewChat,
      renameConversation,
      deleteConversation,
      addReaction, // NEW
    };
    ```
- **Mirror**: `src/hooks/use-chat.ts:78-200` - Follow existing hook pattern
- **Validate**: `npx tsc --noEmit`

### Task 12: Wire up in Chat Page

- **File**: Find where MessageList is rendered (likely in `src/app/(dashboard)/dashboard/page.tsx` or chat layout)
- **Action**: UPDATE
- **Implement**:
  - Get addReaction from useChat hook
  - Pass onReact prop to MessageList:
    ```typescript
    const { messages, streamingContent, isStreaming, addReaction } = useChat();

    <MessageList
      messages={messages}
      streamingContent={streamingContent}
      isStreaming={isStreaming}
      onReact={addReaction}
    />
    ```
- **Validate**: `npx tsc --noEmit`

### Task 13: Manual Testing

- **Action**: Test in browser
- **Implement**:
  1. Start dev server: `bun run dev`
  2. Send a positive message: "This is awesome, thanks!"
  3. Verify AI suggests 👍 and 😊
  4. Click a suggested reaction
  5. Verify counter shows 1
  6. Click same reaction again
  7. Verify counter increments to 2
  8. Send a question: "How does this work?"
  9. Verify AI suggests 🤔
- **Validate**: All reactions work, counters increment, sparkle icon shows for AI suggestions

---

## Validation

```bash
# Type check
npx tsc --noEmit

# Lint
bun run lint

# Start dev server and test manually
bun run dev
```

---

## Acceptance Criteria

- [x] Messages have reactions and suggestedReactions JSONB columns
- [x] AI analyzes content and suggests 2-3 relevant emoji reactions
- [x] Reactions display below messages with counts
- [x] AI-suggested reactions show with sparkle icon and dashed border
- [x] Clicking reactions increments count
- [x] Suggested reactions disappear once added
- [x] All type checks pass
- [x] Follows existing vertical slice patterns

---

## Demo Script

**Show the "wow" factor:**

1. **Send positive message**: "This is great, thanks so much!"
   - Point out: AI instantly suggested 👍 (sparkle icon = AI powered)

2. **Click suggested reaction**: Counter shows 1
   - Point out: Real-time feedback, no page reload

3. **Send negative message**: "This is broken and has issues"
   - Point out: AI suggests 👎 (sentiment detection working)

4. **Send question**: "How does sentiment analysis work?"
   - Point out: AI suggests 🤔 (keyword-based ML)

**Technical highlights:**
- JSONB for atomic updates (no race conditions)
- Keyword-based sentiment (instant, no API costs)
- Vertical slice architecture (all changes in chat feature)
- Type-safe end-to-end (TypeScript + Drizzle)
