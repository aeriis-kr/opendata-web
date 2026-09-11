import type { ChatRequestMessage } from "../model/chat";

export type ChatStreamEvent =
  | { type: "meta"; remaining: number; resetAt: string }
  | { type: "status"; phase: string; message: string }
  | { type: "delta"; text: string }
  | { type: "done" }
  | { type: "error"; message: string };

type ErrorPayload = {
  code?: string;
  message?: string;
  remaining?: number;
  resetAt?: string;
};

export class ChatApiError extends Error {
  constructor(
    message: string,
    readonly code?: string,
    readonly remaining?: number,
    readonly resetAt?: string,
  ) {
    super(message);
  }
}

export function parseSseBlock(block: string): ChatStreamEvent | null {
  const lines = block.split(/\r?\n/);
  const type = lines
    .find((line) => line.startsWith("event:"))
    ?.slice(6)
    .trim();
  const rawData = lines
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trimStart())
    .join("\n");
  if (!type || !rawData) return null;

  const data = JSON.parse(rawData) as Record<string, unknown>;
  switch (type) {
    case "meta":
      return {
        type,
        remaining: Number(data.remaining),
        resetAt: String(data.resetAt),
      };
    case "status":
      return {
        type,
        phase: String(data.phase),
        message: String(data.message),
      };
    case "delta":
      return { type, text: String(data.text) };
    case "done":
      return { type };
    case "error":
      return { type, message: String(data.message) };
    default:
      return null;
  }
}

export async function* parseSseStream(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer = (buffer + decoder.decode(value, { stream: true })).replace(
        /\r\n/g,
        "\n",
      );
      let boundary = buffer.indexOf("\n\n");
      while (boundary >= 0) {
        const event = parseSseBlock(buffer.slice(0, boundary));
        if (event) yield event;
        buffer = buffer.slice(boundary + 2);
        boundary = buffer.indexOf("\n\n");
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) {
      const event = parseSseBlock(buffer);
      if (event) yield event;
    }
  } finally {
    reader.releaseLock();
  }
}

export async function* streamChat(
  messages: ChatRequestMessage[],
  signal: AbortSignal,
) {
  const baseUrl = process.env.NEXT_PUBLIC_CHAT_API_URL?.replace(/\/$/, "");
  if (!baseUrl) {
    throw new ChatApiError("챗봇 API 주소가 설정되지 않았습니다.");
  }
  const response = await fetch(`${baseUrl}/api/v1/chat`, {
    method: "POST",
    headers: {
      Accept: "text/event-stream",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages }),
    signal,
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ErrorPayload;
    throw new ChatApiError(
      payload.message ?? "챗봇 요청에 실패했습니다.",
      payload.code,
      payload.remaining,
      payload.resetAt,
    );
  }
  if (!response.body) throw new ChatApiError("응답 스트림이 없습니다.");

  yield* parseSseStream(response.body);
}
