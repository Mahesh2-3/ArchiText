"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";

import MessageCard from "../Components/MessageCard";
import {
  AngleDown,
  Close,
  Loading,
  Magic,
  PaperPlane,
  Robot,
} from "../Helpers/icons";
import { sendMessage, getProjectMessages } from "../api/Messages";
import { useAppStore } from "../store/useAppStore";
import { toast } from "react-toastify";
import { toastOptions } from "../Helpers/toast";

const MAX_MESSAGE_LENGTH = 4000;

const SUGGESTED_PROMPTS = [
  "Add a Redis caching layer",
  "Add JWT auth & rate limiting",
  "Split backend into microservices",
  "Add monitoring & logging",
];

// Interactive chat panel for communicating with AI to modify architecture blueprints
const Conversation = ({ onClose }) => {
  // Loading states
  const [chatLoading, setChatLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  // Data
  const [conversation, setConversation] = useState([]);
  const [input, setInput] = useState("");

  const projectId = useAppStore((state) => state.currentProject);
  const setArchitectureData = useAppStore((state) => state.setArchitectureData);

  // Refs for scroll & race-condition protection
  const scrollContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const activeProjectIdRef = useRef(projectId);

  const scrollToBottom = useCallback((behavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior, block: "end" });
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 120);
  }, []);

  useEffect(() => {
    activeProjectIdRef.current = projectId;
    let cancelled = false;

    const fetchConversation = async () => {
      if (!projectId) {
        setConversation([]);
        setMessagesLoading(false);
        return;
      }

      setMessagesLoading(true);
      const res = await getProjectMessages(projectId);
      if (cancelled || activeProjectIdRef.current !== projectId) return;

      if (res.success) {
        setConversation(res.data || []);
      } else {
        setConversation([]);
        toast.error(res.error || "Failed to load conversation", toastOptions());
      }
      setMessagesLoading(false);
    };

    fetchConversation();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  // Auto-scroll when messages load, update, or typing indicator appears
  useEffect(() => {
    if (!messagesLoading) {
      scrollToBottom(conversation.length <= 1 ? "auto" : "smooth");
    }
  }, [conversation, chatLoading, messagesLoading, scrollToBottom]);

  // Auto-resize textarea based on content
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);

  // Sends user prompt to AI endpoint and updates message conversation state
  const submitPrompt = useCallback(
    async (rawText, { appendUser = true } = {}) => {
      const trimmed = rawText.trim();
      if (!trimmed || !projectId || chatLoading) return;
      if (trimmed.length > MAX_MESSAGE_LENGTH) {
        toast.error(
          `Message must be under ${MAX_MESSAGE_LENGTH} characters`,
          toastOptions(),
        );
        return;
      }

      const targetProjectId = projectId;
      const nowIso = new Date().toISOString();

      if (appendUser) {
        const userMsg = {
          clientId: `user-${Date.now()}`,
          role: "user",
          content: trimmed,
          createdAt: nowIso,
        };
        setConversation((prev) => [...prev, userMsg]);
        setInput("");
      }

      setChatLoading(true);

      const result = await sendMessage(targetProjectId, trimmed);

      // Ignore stale responses if the user switched projects mid-request
      if (activeProjectIdRef.current !== targetProjectId) {
        setChatLoading(false);
        return;
      }

      if (result.success && result.data) {
        const { message, architecture } = result.data;

        if (architecture) {
          setArchitectureData(architecture);
        }

        setConversation((prev) => [
          ...prev,
          {
            clientId: `ai-${Date.now()}`,
            role: "assistant",
            content: message,
            createdAt: new Date().toISOString(),
          },
        ]);
      } else {
        toast.error(result.error || "Failed to send message", toastOptions());
        setConversation((prev) => [
          ...prev,
          {
            clientId: `err-${Date.now()}`,
            role: "assistant",
            content:
              result.error ||
              "Sorry, I encountered an error while updating your architecture. Please try again.",
            createdAt: new Date().toISOString(),
            isError: true,
            retryPrompt: trimmed,
          },
        ]);
      }

      setChatLoading(false);
    },
    [projectId, chatLoading, setArchitectureData],
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    submitPrompt(input);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitPrompt(input);
    }
  };

  const handleRetry = (retryPrompt, failedKey) => {
    setConversation((prev) =>
      prev.filter((msg, idx) => (msg._id || msg.clientId || idx) !== failedKey),
    );
    submitPrompt(retryPrompt, { appendUser: false });
  };

  const canSend = Boolean(projectId && input.trim() && !chatLoading);

  return (
    <div className="w-full h-full bg-(--bg-main) flex flex-col relative overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-(--border) bg-(--bg-side)/60 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-(--accent)/15 border border-(--accent)/30 flex items-center justify-center text-(--accent) shrink-0">
            <Robot size={15} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p
                className="text-sm font-bold text-(--text-main) truncate"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Project Chat
              </p>
              {projectId && conversation.length > 0 && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-(--bg-card) border border-(--border) text-(--text-muted) shrink-0">
                  {conversation.length}
                </span>
              )}
            </div>
            <p className="text-[11px] text-(--text-muted) truncate">
              {projectId
                ? chatLoading
                  ? "Updating blueprint..."
                  : "AI architecture assistant"
                : "No project selected"}
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-(--text-muted) hover:text-(--text-main) hover:bg-(--accent)/15 transition shrink-0 cursor-pointer"
            title="Close conversation panel"
            aria-label="Close conversation panel"
          >
            <Close size={16} />
          </button>
        )}
      </div>

      {/* No Project Overlay */}
      {!projectId && (
        <div className="z-40 absolute inset-0 top-[57px] backdrop-blur-md bg-(--bg-main)/85 flex flex-col items-center justify-center p-6 text-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-(--bg-card) border border-(--border) flex items-center justify-center text-(--accent) shadow-sm">
            <Magic size={20} />
          </div>
          <h3
            className="text-base font-bold text-(--text-main)"
            style={{ fontFamily: "var(--font-display)" }}
          >
            No Project Selected
          </h3>
          <p className="text-xs text-(--text-muted) max-w-[240px] leading-relaxed">
            Select an existing project or create a new one from the sidebar to
            chat with the AI architect.
          </p>
        </div>
      )}

      {/* Messages List */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="grow overflow-y-auto px-4 py-4 chat-scrollbar relative"
      >
        {messagesLoading ? (
          <div className="flex flex-col gap-4 py-2" aria-label="Loading messages">
            {[false, true, false].map((isRight, i) => (
              <div
                key={i}
                className={`flex gap-2.5 ${isRight ? "flex-row-reverse" : "flex-row"}`}
              >
                <div className="w-7 h-7 rounded-full bg-(--bg-card) animate-pulse shrink-0" />
                <div
                  className={`h-14 rounded-2xl bg-(--bg-card)/70 border border-(--border) animate-pulse ${
                    isRight ? "w-[60%]" : "w-[78%]"
                  }`}
                />
              </div>
            ))}
          </div>
        ) : conversation.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-5 py-6">
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-(--accent)/15 border border-(--accent)/30 flex items-center justify-center text-(--accent)">
                <Magic size={20} />
              </div>
              <h3
                className="text-sm font-bold text-(--text-main)"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Refine your architecture
              </h3>
              <p className="text-xs text-(--text-muted) max-w-[240px] leading-relaxed">
                Ask to add services, databases, APIs, or scaling strategies and
                watch your diagram update live.
              </p>
            </div>

            <div className="w-full flex flex-col gap-2 max-w-[280px]">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submitPrompt(prompt)}
                  disabled={chatLoading || !projectId}
                  className="text-left text-xs px-3.5 py-2.5 rounded-xl bg-(--bg-card)/70 hover:bg-(--bg-card) border border-(--border) hover:border-(--accent)/50 text-(--text-main) transition cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {conversation.map((msg, index) => {
              const msgKey = msg._id || msg.clientId || index;
              return (
                <li key={msgKey} className="w-full">
                  <MessageCard
                    content={msg.content}
                    isUser={msg.role === "user"}
                    createdAt={msg.createdAt}
                    isError={Boolean(msg.isError)}
                    disabledRetry={chatLoading}
                    onRetry={
                      msg.retryPrompt
                        ? () => handleRetry(msg.retryPrompt, msgKey)
                        : undefined
                    }
                  />
                </li>
              );
            })}

            {chatLoading && (
              <li className="w-full chat-message-enter">
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center border bg-(--bg-card) text-(--accent) border-(--border)">
                    <Robot size={13} />
                  </div>
                  <div className="flex items-center gap-2 px-3.5 py-3 rounded-2xl rounded-tl-sm bg-(--bg-card) border border-(--border)">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-(--accent) chat-typing-dot" />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-(--accent) chat-typing-dot"
                        style={{ animationDelay: "0.2s" }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-(--accent) chat-typing-dot"
                        style={{ animationDelay: "0.4s" }}
                      />
                    </div>
                    <span className="text-xs text-(--text-muted)">
                      Thinking...
                    </span>
                  </div>
                </div>
              </li>
            )}
          </ul>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to Bottom Button */}
      {showScrollBottom && projectId && (
        <button
          type="button"
          onClick={() => scrollToBottom("smooth")}
          className="absolute bottom-[108px] right-5 z-20 p-2 rounded-full bg-(--bg-card) border border-(--border) text-(--text-main) hover:border-(--accent) hover:text-(--accent) shadow-lg transition cursor-pointer"
          title="Jump to latest message"
          aria-label="Jump to latest message"
        >
          <AngleDown size={14} />
        </button>
      )}

      {/* Input Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-3 shrink-0 border-t border-(--border) bg-(--bg-side)/50 backdrop-blur-sm"
      >
        <div className="flex items-end gap-2 p-2 rounded-2xl border border-(--border) bg-(--bg-side) focus-within:border-(--accent) focus-within:ring-2 focus-within:ring-(--accent)/20 transition-all">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            maxLength={MAX_MESSAGE_LENGTH}
            disabled={chatLoading || !projectId}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              projectId
                ? "Describe changes to your architecture..."
                : "Select a project to start chatting"
            }
            className="grow min-w-0 max-h-[140px] px-2 py-1.5 bg-transparent outline-none resize-none text-sm text-(--text-main) placeholder:text-(--text-muted) leading-relaxed disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!canSend}
            className="w-9 h-9 rounded-xl bg-(--accent) text-(--accent-text) flex items-center justify-center shrink-0 hover:opacity-90 active:scale-95 transition cursor-pointer shadow-md disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
            title="Send message"
            aria-label="Send message"
          >
            {chatLoading ? (
              <Loading size={16} className="animate-spin" />
            ) : (
              <PaperPlane size={15} />
            )}
          </button>
        </div>

        <div className="mt-1.5 px-1 flex items-center justify-between text-[10px] text-(--text-muted)">
          <span>Enter to send · Shift+Enter for newline</span>
          {input.length > MAX_MESSAGE_LENGTH * 0.8 && (
            <span
              className={
                input.length >= MAX_MESSAGE_LENGTH ? "text-red-400" : ""
              }
            >
              {input.length}/{MAX_MESSAGE_LENGTH}
            </span>
          )}
        </div>
      </form>
    </div>
  );
};

export default Conversation;
