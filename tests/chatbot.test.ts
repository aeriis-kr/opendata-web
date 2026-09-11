import { describe, expect, test } from "bun:test";

import {
  parseSseBlock,
  parseSseStream,
} from "../src/features/chatbot/api/chatApi";
import {
  chatReducer,
  initialChatState,
  toRequestMessages,
} from "../src/features/chatbot/model/chat";

describe("chat SSE", () => {
  test("parses a single event", () => {
    expect(parseSseBlock('event: delta\ndata: {"text":"서울"}')).toEqual({
      type: "delta",
      text: "서울",
    });
  });

  test("handles split chunks and multiple events", async () => {
    const encoder = new TextEncoder();
    const chunks = [
      'event: meta\ndata: {"remaining":2,"resetAt":"midnight"}\n\nevent: del',
      'ta\ndata: {"text":"서"}\n\nevent: delta\ndata: {"text":"울"}\n\n',
    ];
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
        controller.close();
      },
    });

    const events = [];
    for await (const event of parseSseStream(stream)) events.push(event);

    expect(events).toEqual([
      { type: "meta", remaining: 2, resetAt: "midnight" },
      { type: "delta", text: "서" },
      { type: "delta", text: "울" },
    ]);
  });
});

describe("chat state", () => {
  test("builds one completed assistant answer from deltas", () => {
    let state = chatReducer(initialChatState, {
      type: "start",
      content: "서울 날씨",
      userId: "u1",
      assistantId: "a1",
    });
    state = chatReducer(state, { type: "meta", remaining: 2, resetAt: "z" });
    state = chatReducer(state, { type: "delta", text: "서" });
    state = chatReducer(state, { type: "delta", text: "울" });
    state = chatReducer(state, { type: "done" });

    expect(state.messages[1]).toMatchObject({
      role: "assistant",
      content: "서울",
      status: "done",
    });
    expect(state.remaining).toBe(2);
    expect(state.streaming).toBe(false);
    expect(toRequestMessages(state.messages, "강남구만")).toEqual([
      { role: "user", content: "서울 날씨" },
      { role: "assistant", content: "서울" },
      { role: "user", content: "강남구만" },
    ]);
  });

  test("omits failed turns from later model context", () => {
    let state = chatReducer(initialChatState, {
      type: "start",
      content: "실패할 질문",
      userId: "u1",
      assistantId: "a1",
    });
    state = chatReducer(state, {
      type: "fail",
      message: "조회에 실패했습니다.",
    });

    expect(toRequestMessages(state.messages, "새 질문")).toEqual([
      { role: "user", content: "새 질문" },
    ]);
    expect(state.messages[1].status).toBe("error");
  });

  test("locks input after daily limit exhaustion", () => {
    let state = chatReducer(initialChatState, {
      type: "start",
      content: "네 번째 질문",
      userId: "u4",
      assistantId: "a4",
    });
    state = chatReducer(state, {
      type: "fail",
      code: "daily_limit",
      message: "오늘 사용할 수 있는 3회를 모두 사용했습니다.",
      remaining: 0,
      resetAt: "midnight",
    });

    expect(state.remaining).toBe(0);
    expect(state.limitReached).toBe(true);
    expect(state.streaming).toBe(false);
  });
});
