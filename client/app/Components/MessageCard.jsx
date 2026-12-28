"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { FaCheck, FaCopy, FaRedo } from "react-icons/fa";
import { Robot, User } from "../Helpers/icons";

const formatTimestamp = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

// Renders individual user or AI chat message bubbles with markdown, copy, and retry controls
const MessageCard = ({
  content,
  isUser,
  createdAt,
  isError = false,
  onRetry,
  disabledRetry = false,
}) => {
  const [copied, setCopied] = useState(false);
  const timeLabel = formatTimestamp(createdAt);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in insecure contexts
    }
  };

  return (
    <div
      className={`chat-message-enter group flex gap-2.5 w-full ${
        isUser ? "flex-row-reverse" : "flex-row"
      }`}
    >
      {/* Avatar */}
      <div
        className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center border mt-0.5 text-xs ${
          isUser
            ? "bg-(--accent) text-(--accent-text) border-(--accent)"
            : isError
              ? "bg-red-500/15 text-red-400 border-red-500/40"
              : "bg-(--bg-card) text-(--accent) border-(--border)"
        }`}
        aria-hidden="true"
      >
        {isUser ? <User size={11} /> : <Robot size={13} />}
      </div>

      {/* Bubble + metadata */}
      <div
        className={`flex flex-col gap-1 min-w-0 max-w-[82%] ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        <div
          className={`flex items-center gap-2 px-1 text-[11px] text-(--text-muted) ${
            isUser ? "flex-row-reverse" : "flex-row"
          }`}
        >
          <span className="font-semibold">
            {isUser ? "You" : isError ? "ArchiText AI · Error" : "ArchiText AI"}
          </span>
          {timeLabel && <span className="opacity-75">{timeLabel}</span>}
        </div>

        <div
          className={`relative w-full px-3.5 py-2.5 rounded-2xl border shadow-sm transition-colors ${
            isUser
              ? "bg-(--accent)/15 border-(--accent)/35 rounded-tr-sm text-(--text-main)"
              : isError
                ? "bg-red-500/10 border-red-500/35 rounded-tl-sm text-(--text-main)"
                : "bg-(--bg-card) border-(--border) rounded-tl-sm text-(--text-main)"
          }`}
        >
          <div className="prose prose-invert prose-sm max-w-none w-full text-(--text-main) break-words prose-p:my-1.5 prose-p:leading-relaxed prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5 prose-headings:text-(--text-main) prose-headings:font-semibold prose-strong:text-(--text-main) prose-code:text-(--accent) prose-code:bg-black/25 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none prose-pre:bg-(--bg-side) prose-pre:border prose-pre:border-(--border) prose-pre:rounded-lg prose-a:text-(--accent)">
            <ReactMarkdown
              components={{
                a: ({ node, ...props }) => (
                  <a {...props} target="_blank" rel="noopener noreferrer" />
                ),
              }}
            >
              {content}
            </ReactMarkdown>
          </div>
        </div>

        {/* Action bar */}
        <div
          className={`flex items-center gap-2 px-1 transition-opacity ${
            isError
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 text-[11px] text-(--text-muted) hover:text-(--text-main) transition cursor-pointer"
            title="Copy message"
          >
            {copied ? (
              <>
                <FaCheck size={10} className="text-(--accent)" />
                <span className="text-(--accent)">Copied</span>
              </>
            ) : (
              <>
                <FaCopy size={10} />
                <span>Copy</span>
              </>
            )}
          </button>

          {isError && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={disabledRetry}
              className="flex items-center gap-1 text-[11px] font-medium text-red-400 hover:text-red-300 disabled:opacity-50 transition cursor-pointer disabled:cursor-not-allowed"
              title="Retry prompt"
            >
              <FaRedo size={10} />
              <span>Retry</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageCard;
