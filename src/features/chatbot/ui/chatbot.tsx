"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { Bot, LoaderCircle, Send, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { ChatApiError, streamChat } from "../api/chatApi";
import {
  chatReducer,
  initialChatState,
  toRequestMessages,
} from "../model/chat";

const fallbackError = "답변을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.";

export function Chatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [open, state.messages, state.statusMessage]);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function submit() {
    const question = input.trim();
    if (!question || state.streaming || state.limitReached) return;

    const requestMessages = toRequestMessages(state.messages, question);
    const id = crypto.randomUUID();
    dispatch({
      type: "start",
      content: question,
      userId: `user-${id}`,
      assistantId: `assistant-${id}`,
    });
    setInput("");

    const controller = new AbortController();
    abortRef.current = controller;
    let finished = false;
    try {
      for await (const event of streamChat(
        requestMessages,
        controller.signal,
      )) {
        if (event.type === "meta") {
          dispatch({
            type: "meta",
            remaining: event.remaining,
            resetAt: event.resetAt,
          });
        } else if (event.type === "status") {
          dispatch({ type: "status", message: event.message });
        } else if (event.type === "delta") {
          dispatch({ type: "delta", text: event.text });
        } else if (event.type === "done") {
          finished = true;
          dispatch({ type: "done" });
        } else if (event.type === "error") {
          finished = true;
          dispatch({ type: "fail", message: event.message });
        }
      }
      if (!finished) dispatch({ type: "fail", message: fallbackError });
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof ChatApiError) {
        dispatch({
          type: "fail",
          message: error.message,
          code: error.code,
          remaining: error.remaining,
          resetAt: error.resetAt,
        });
      } else {
        dispatch({ type: "fail", message: fallbackError });
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  const disabled = state.streaming || state.limitReached;
  const quotaLabel =
    state.remaining === null
      ? "하루 최대 3회"
      : state.remaining === 0
        ? "오늘 3회 사용 완료"
        : `오늘 ${state.remaining}회 남음`;

  if (!open) {
    return (
      <Button
        type="button"
        size="icon"
        className="fixed right-4 bottom-[68px] z-50 size-14 rounded-full shadow-lg md:right-6 md:bottom-[76px]"
        aria-label="공공데이터 챗봇 열기"
        aria-expanded={false}
        onClick={() => setOpen(true)}
      >
        <Bot className="size-6" aria-hidden="true" />
      </Button>
    );
  }

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="chatbot-title"
      className="fixed inset-x-4 top-4 bottom-[68px] z-50 flex flex-col overflow-hidden rounded-xl border bg-background shadow-2xl md:inset-x-auto md:top-auto md:right-6 md:bottom-[76px] md:h-[600px] md:max-h-[calc(100dvh-100px)] md:w-[380px]"
    >
      <header className="flex items-center justify-between border-b px-4 py-3">
        <div className="min-w-0">
          <h2 id="chatbot-title" className="truncate text-base font-semibold">
            공공데이터 챗봇
          </h2>
          <p className="text-xs text-muted-foreground">{quotaLabel}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="공공데이터 챗봇 닫기"
          onClick={() => setOpen(false)}
        >
          <X aria-hidden="true" />
        </Button>
      </header>

      <div className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {state.messages.length === 0 ? (
          <div className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
            원하는 공공데이터를 자연어로 물어보세요. 관련 API를 찾아 실제 조회
            결과를 바탕으로 답해드려요.
          </div>
        ) : null}

        {state.messages.map((message) => {
          const showStatus =
            message.role === "assistant" &&
            message.status === "streaming" &&
            !message.content &&
            state.statusMessage;

          return (
            <div
              key={message.id}
              className={
                message.role === "user" ? "flex justify-end" : "flex"
              }
            >
              {showStatus ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="inline-flex max-w-[92%] items-center gap-2 rounded-xl border border-primary/15 bg-primary/5 px-3 py-2 text-sm font-medium text-primary shadow-sm"
                >
                  <LoaderCircle
                    className="size-4 shrink-0 animate-spin"
                    aria-hidden="true"
                  />
                  <span>{state.statusMessage}</span>
                </div>
              ) : (
                <div
                  className={
                    message.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground"
                      : "max-w-[92%] rounded-2xl rounded-bl-sm bg-muted px-3 py-2 text-sm"
                  }
                >
                  {message.role === "assistant" ? (
                    <div className="space-y-2 break-words [&_a]:text-primary [&_a]:underline [&_li]:ml-4 [&_ol]:list-decimal [&_p]:whitespace-pre-wrap [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_td]:border [&_td]:p-1.5 [&_th]:border [&_th]:p-1.5 [&_ul]:list-disc">
                      {message.content ? (
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {message.content}
                        </ReactMarkdown>
                      ) : null}
                      {message.error ? (
                        <p role="alert" className="text-destructive">
                          {message.error}
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words">
                      {message.content}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}

        <div ref={endRef} />
      </div>

      <div className="border-t p-3">
        <div className="flex items-end gap-2">
          <Textarea
            ref={inputRef}
            value={input}
            maxLength={1_000}
            rows={2}
            disabled={disabled}
            aria-label="공공데이터 질문"
            placeholder={
              state.limitReached
                ? "오늘 사용 횟수를 모두 사용했습니다."
                : "예: 서울의 오늘 대기질을 알려줘"
            }
            className="max-h-28 min-h-11 resize-none"
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
          />
          <Button
            type="button"
            size="icon"
            className="size-11"
            disabled={disabled || !input.trim()}
            aria-label="질문 보내기"
            onClick={() => void submit()}
          >
            <Send aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}
