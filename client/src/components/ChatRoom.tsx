import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { MESSAGE_TIME_FORMATTER } from "../constants";
import type { Message, PrivateChat } from "../types";

type ChatRoomProps = {
  username: string;
  chatTitle: string;
  chatConnected: boolean;
  selectedRoomId: string;
  messages: Message[];
  typingUsers: Record<string, string[]>;
  message: string;
  activePrivateChat: PrivateChat | undefined;
  canSendMessage: boolean;
  onMessageChange: (value: string) => void;
  onSendMessage: (event: FormEvent<HTMLFormElement>) => void;
  onLeavePrivateChat: (roomId: string) => void;
};

export function ChatRoom({
  username,
  chatTitle,
  chatConnected,
  selectedRoomId,
  messages,
  typingUsers,
  message,
  activePrivateChat,
  canSendMessage,
  onMessageChange,
  onSendMessage,
  onLeavePrivateChat,
}: ChatRoomProps) {
  const messageListRef = useRef<HTMLDivElement>(null);
  const [reactedMessages, setReactedMessages] = useState<Record<number, boolean>>({});
  // Messages are shared across rooms, so filter before rendering the active conversation.
  const roomMessages = messages.filter((item) => item.roomId === selectedRoomId);

  function toggleReaction(messageId: number) {
    setReactedMessages((previous) => ({
      ...previous,
      [messageId]: !previous[messageId],
    }));
  }

  useEffect(() => {
    messageListRef.current?.scrollTo({
      top: messageListRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  return (
    <section className="chat-room">
      <div className="room-header">
        <div>
          <h2>{chatTitle}</h2>
          <p>
            {activePrivateChat
              ? activePrivateChat.status === "logged-out"
                ? `@${activePrivateChat.username} logged out. This chat is kept here.`
                : activePrivateChat.status === "left"
                  ? `@${activePrivateChat.username} left this chat.`
                  : activePrivateChat.status === "disconnected"
                    ? `@${activePrivateChat.username} disconnected. This chat is kept here.`
                    : `Private chat with @${activePrivateChat.username}`
              : "Your space to connect"}
          </p>
        </div>

        <div className="room-header-actions">
          {activePrivateChat && (
            <button
              className="leave-chat-header-button"
              type="button"
              onClick={() => onLeavePrivateChat(activePrivateChat.roomId)}
            >
              Leave chat
            </button>
          )}
          <span className="online-indicator">
            <span className={chatConnected && canSendMessage ? "connected" : ""} />
            {activePrivateChat && activePrivateChat.status !== "online"
              ? "Chat unavailable"
              : chatConnected
                ? "Live chat"
                : "Connecting..."}
          </span>
        </div>
      </div>

      <div className="message-list" ref={messageListRef}>
        {roomMessages.length === 0 ? (
          <div className="empty-chat">
            <div className="empty-chat-icon">✦</div>
            <h3>Welcome to Orbit, {username}!</h3>
            <p>
              {activePrivateChat && !canSendMessage
                ? "Your conversation is kept here, but you can’t send messages while they’re away."
                : "Send a message to get your conversation started."}
            </p>
          </div>
        ) : (
          roomMessages.map((item) => (
            <div
              key={item.id}
              className={`message-row ${item.sender === "me" ? "my-message" : ""}`}
            >
              <div className="message-content">
                {item.sender === "other" && (
                  <span className="message-author">@{item.username}</span>
                )}
                <div
                  className="message-bubble"
                  style={
                    item.sender === "other" && item.color
                      ? { backgroundColor: item.color }
                      : undefined
                  }
                >
                  {item.text}
                </div>
                <button
                  type="button"
                  className={`message-reaction ${reactedMessages[item.id] ? "reacted" : ""}`}
                  aria-label="React with heart"
                  aria-pressed={Boolean(reactedMessages[item.id])}
                  onClick={() => toggleReaction(item.id)}
                >
                  ❤️{reactedMessages[item.id] ? " 1" : ""}
                </button>
                <time className="message-timestamp" dateTime={item.timestamp}>
                  {MESSAGE_TIME_FORMATTER.format(new Date(item.timestamp))}
                </time>
              </div>
            </div>
          ))
        )}

        {(typingUsers[selectedRoomId] ?? []).length > 0 && (
          <div className="typing-row" role="status" aria-live="polite">
            <span className="typing-label">
              {(typingUsers[selectedRoomId] ?? []).length === 1
                ? `@${typingUsers[selectedRoomId][0]} is typing`
                : "Several people are typing"}
            </span>
            <span className="typing-dots" aria-hidden="true">
              <span /><span /><span />
            </span>
          </div>
        )}
      </div>

      <form className="message-form" onSubmit={onSendMessage}>
        <input
          type="text"
          value={message}
          onChange={(event) => onMessageChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (message.trim() && chatConnected && canSendMessage) {
                event.currentTarget.form?.requestSubmit();
              }
            }
          }}
          maxLength={2000}
          aria-label="Write a message"
          title="Press Enter to send"
          disabled={!canSendMessage}
          placeholder={
            canSendMessage
              ? "Write a message..."
              : "This chat is unavailable while they are away"
          }
        />
        <button type="submit" disabled={!message.trim() || !chatConnected || !canSendMessage}>
          Send <span>➤</span>
        </button>
      </form>
    </section>
  );
}
