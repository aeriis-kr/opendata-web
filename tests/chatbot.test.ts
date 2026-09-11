import { describe, expect, test } from "bun:test";

import {
  parseSseBlock,
  parseSseStream,
  streamChat,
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

describe("chat endpoint", () => {
  test("uses the chat API URL instead of the document API URL", async () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    const chatApiUrl = process.env.NEXT_PUBLIC_CHAT_API_URL;
    const fetch = globalThis.fetch;
    const expectedUrl = "https://chat.example.test/api/v1/chat";
    process.env.NEXT_PUBLIC_API_URL = "https://mcp.example.test";
    process.env.NEXT_PUBLIC_CHAT_API_URL = "https://chat.example.test";
    globalThis.fetch = async (input) =>
      String(input) === expectedUrl
        ? new Response("event: done\ndata: {}\n\n")
        : new Response(JSON.stringify({ message: "잘못된 챗봇 주소입니다." }), {
            status: 404,
          });

    try {
      const events = [];
      for await (const event of streamChat(
        [{ role: "user", content: "서울 데이터" }],
        new AbortController().signal,
      )) {
        events.push(event);
      }

      expect(events).toEqual([{ type: "done" }]);
    } finally {
      globalThis.fetch = fetch;
      if (apiUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
      else process.env.NEXT_PUBLIC_API_URL = apiUrl;
      if (chatApiUrl === undefined) delete process.env.NEXT_PUBLIC_CHAT_API_URL;
      else process.env.NEXT_PUBLIC_CHAT_API_URL = chatApiUrl;
    }
  });

  test("rejects an unset chat API URL before requesting", async () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    const chatApiUrl = process.env.NEXT_PUBLIC_CHAT_API_URL;
    const fetch = globalThis.fetch;
    process.env.NEXT_PUBLIC_API_URL = "https://mcp.example.test";
    delete process.env.NEXT_PUBLIC_CHAT_API_URL;
    globalThis.fetch = async () => new Response("event: done\ndata: {}\n\n");

    try {
      await expect(
        streamChat(
          [{ role: "user", content: "서울 데이터" }],
          new AbortController().signal,
        ).next(),
      ).rejects.toThrow("챗봇 API 주소가 설정되지 않았습니다.");
    } finally {
      globalThis.fetch = fetch;
      if (apiUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
      else process.env.NEXT_PUBLIC_API_URL = apiUrl;
      if (chatApiUrl === undefined) delete process.env.NEXT_PUBLIC_CHAT_API_URL;
      else process.env.NEXT_PUBLIC_CHAT_API_URL = chatApiUrl;
    }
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
