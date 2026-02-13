import { NextResponse } from "next/server";

import * as chatService from "@/features/chat/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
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
