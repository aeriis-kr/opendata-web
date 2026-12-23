export type ChatRequestMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ChatMessage = ChatRequestMessage & {
  id: string;
  status: "done" | "streaming" | "error";
  error?: string;
};

export type ChatState = {
  messages: ChatMessage[];
  remaining: number | null;
  resetAt: string | null;
  statusMessage: string | null;
  streaming: boolean;
  limitReached: boolean;
};

export type ChatAction =
  | { type: "start"; content: string; userId: string; assistantId: string }
  | { type: "meta"; remaining: number; resetAt: string }
  | { type: "status"; message: string }
  | { type: "delta"; text: string }
  | { type: "done" }
  | {
      type: "fail";
      message: string;
      code?: string;
      remaining?: number;
      resetAt?: string;
    };

export const initialChatState: ChatState = {
  messages: [],
  remaining: null,
  resetAt: null,
  statusMessage: null,
  streaming: false,
  limitReached: false,
};

function updateStreamingAssistant(
  messages: ChatMessage[],
  update: (message: ChatMessage) => ChatMessage,
) {
  const index = messages.findLastIndex(
    (message) => message.role === "assistant" && message.status === "streaming",
  );
  if (index < 0) return messages;
  return messages.map((message, messageIndex) =>
    messageIndex === index ? update(message) : message,
  );
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "start":
      return {
        ...state,
        messages: [
          ...state.messages,
          {
            id: action.userId,
            role: "user",
            content: action.content,
            status: "done",
          },
          {
            id: action.assistantId,
            role: "assistant",
            content: "",
            status: "streaming",
          },
        ],
        statusMessage: "질문을 확인하고 있어요.",
        streaming: true,
      };
    case "meta":
      return {
        ...state,
        remaining: action.remaining,
        resetAt: action.resetAt,
        limitReached: action.remaining === 0,
      };
    case "status":
      return { ...state, statusMessage: action.message };
    case "delta":
      return {
        ...state,
        messages: updateStreamingAssistant(state.messages, (message) => ({
          ...message,
          content: message.content + action.text,
        })),
      };
    case "done":
      return {
        ...state,
        messages: updateStreamingAssistant(state.messages, (message) => ({
          ...message,
          status: "done",
        })),
        statusMessage: null,
        streaming: false,
      };
    case "fail":
      return {
        ...state,
        messages: updateStreamingAssistant(state.messages, (message) => ({
          ...message,
          status: "error",
          error: action.message,
        })),
        remaining: action.remaining ?? state.remaining,
        resetAt: action.resetAt ?? state.resetAt,
        statusMessage: null,
        streaming: false,
        limitReached: action.code === "daily_limit" || action.remaining === 0,
      };
  }
}

export function toRequestMessages(
  messages: ChatMessage[],
  currentQuestion: string,
): ChatRequestMessage[] {
  const completed: ChatRequestMessage[] = [];
  for (let index = 0; index < messages.length - 1; index += 1) {
    const user = messages[index];
    const assistant = messages[index + 1];
    if (
      user.role === "user" &&
      assistant.role === "assistant" &&
      assistant.status === "done" &&
      assistant.content.trim()
    ) {
      completed.push(
        { role: "user", content: user.content },
        { role: "assistant", content: assistant.content },
      );
      index += 1;
    }
  }
  return [...completed.slice(-4), { role: "user", content: currentQuestion }];
}
