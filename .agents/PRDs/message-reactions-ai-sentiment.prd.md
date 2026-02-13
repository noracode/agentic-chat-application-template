# Message Reactions with AI Sentiment Analysis

## Problem Statement

Chat app users currently interact with AI through text-only input, which lacks expressiveness and feels mechanical. Users cannot quickly express emotional reactions or sentiment without typing additional messages, making conversations feel less human and engaging. The cost of not solving this is a sterile user experience that fails to leverage the emotional and social aspects of conversation.

## Key Hypothesis

We believe **emoji reactions with AI-powered sentiment suggestions** will **make chat interactions more human and expressive** for **chat app users**.
We'll know we're right when **users actively click and add reactions to messages**.

## Users

**Primary User**: Chat app users who want more engaging, human-like interactions with AI assistants.

**Job to Be Done**: When I chat with AI, I want to quickly express my reaction, so I can make the conversation more engaging.

**Non-Users**:
- Users who prefer purely text-based, formal interactions
- Users who find emoji/reactions distracting

## Solution

Add emoji reaction functionality to chat messages with an AI twist: the system analyzes message sentiment using keyword-based ML and automatically suggests 2-3 contextually relevant emoji reactions (👍 👎 😊 🤔 ❤️ 🎉). Users can click suggested or already-added reactions to increment counters. This provides instant emotional expression without breaking conversation flow, while the AI suggestions reduce decision fatigue and make the feature feel intelligent.

### MVP Scope

| Priority | Capability | Rationale |
|----------|------------|-----------|
| Must | Add emoji reactions to any message | Core value - enables emotional expression |
| Must | AI suggests 2-3 reactions based on sentiment | Differentiator - makes feature feel smart |
| Must | Display reaction counts on messages | Social proof - shows engagement |
| Must | Keyword-based sentiment analysis | Speed - instant suggestions without API calls |
| Must | JSONB storage for reactions | Performance - atomic updates, no race conditions |
| Should | Sparkle icon indicating AI suggestions | Visual cue - teaches users about AI feature |
| Should | Suggested reactions disappear once added | UX polish - reduces visual clutter |
| Won't | Remove reactions | Time constraint - add-only is sufficient for MVP |
| Won't | User tracking (who reacted) | Time constraint - auth is optional anyway |
| Won't | Animated reactions | Time constraint - static is sufficient |
| Won't | Custom emoji picker | Time constraint - fixed set of 6 emojis is enough |
| Won't | Tests | Time constraint - manual testing only for hackathon |

## Success Metrics

| Metric | Target | How Measured |
|--------|--------|--------------|
| Feature adoption | Users add reactions in demo | Manual observation during demo/testing |
| AI suggestion relevance | Suggestions feel appropriate | Qualitative feedback during demo |
| Implementation time | Complete in 40 minutes | Actual time tracking during build |

## Constraints

- **Time**: 40 minutes maximum (hackathon context)
- **Scope**: Must stay ruthlessly focused on MVP - no scope creep
- **Technical**: Must use existing architecture patterns (vertical slice)
- **Polish**: Functional > perfect - prioritize working demo over edge cases

## Open Questions

- [ ] Should reactions work on streaming messages (in-progress AI responses)?
- [ ] Should we show reactions on user messages or only AI messages?
- [ ] What happens to reactions if a message is deleted?
- [ ] Should there be rate limiting on reaction additions?

## Implementation Phases

| # | Phase | Description | Status | Depends |
|---|-------|-------------|--------|---------|
| 1 | Database Schema | Add JSONB columns for reactions and suggestedReactions | pending | - |
| 2 | Sentiment Analysis | Create keyword-based sentiment utility | pending | - |
| 3 | Backend Services | Repository + service layer for reactions | pending | 1 |
| 4 | API Endpoint | POST /api/chat/messages/[id]/reactions | pending | 3 |
| 5 | UI Components | MessageReactions component with AI suggestions | pending | - |
| 6 | Integration | Wire components to hooks and API | pending | 4, 5 |
| 7 | Testing & Demo | Manual testing and demo preparation | pending | 6 |

## Technical Architecture

**Pattern**: Vertical slice within `src/features/chat/`

**Key Files**:
- `src/features/chat/sentiment.ts` - Keyword-based ML
- `src/features/chat/repository.ts` - JSONB update queries
- `src/features/chat/service.ts` - Business logic + logging
- `src/components/chat/message-reactions.tsx` - UI component
- `src/app/api/chat/messages/[id]/reactions/route.ts` - API endpoint

**Data Model**:
```typescript
reactions: {
  "👍": 3,
  "❤️": 1
}

suggestedReactions: ["👍", "😊", "🤔"]
```

## Demo Script

**Show the "wow" factor:**

1. Send positive message: "This is great, thanks so much!"
   - Point out: AI instantly suggested 👍 (sparkle icon = AI powered)

2. Click suggested reaction: Counter shows 1
   - Point out: Real-time feedback, no page reload

3. Send negative message: "This is broken and has issues"
   - Point out: AI suggests 👎 (sentiment detection working)

4. Send question: "How does sentiment analysis work?"
   - Point out: AI suggests 🤔 (keyword-based ML)

**Technical highlights to mention:**
- JSONB for atomic updates (no race conditions)
- Keyword-based sentiment (instant, no API costs)
- Vertical slice architecture (clean separation)
- Type-safe end-to-end (TypeScript + Drizzle)

## Risk Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Run out of time | Medium | High | Ruthless scope cuts, skip tests/polish |
| Sentiment keywords miss edge cases | High | Low | Document as "best effort", improve post-hackathon |
| JSONB update SQL bugs | Low | High | Test thoroughly in Task 4, have fallback simple update |
| TypeScript compilation errors | Medium | Medium | Follow existing patterns exactly, run tsc after each task |

## Post-MVP Enhancements

*Not for hackathon, but future considerations:*

- Remove reactions (toggle off)
- User tracking (show who reacted)
- Animated reaction pop-in effects
- OpenRouter API for more accurate sentiment
- Custom emoji picker with search
- Reaction analytics dashboard
- Share conversations with reactions preserved

---

*Generated: 2026-02-13*
*Status: DRAFT - ready for 40-minute hackathon implementation*
