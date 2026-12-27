import type { IncomingChatRequest, OnlineUser, PrivateChat } from "../types";

type ChatSidebarProps = {
  chatConnected: boolean;
  selectedRoomId: string;
  onlineUsers: OnlineUser[];
  privateChats: PrivateChat[];
  incomingRequests: IncomingChatRequest[];
  requestStatuses: Record<string, string>;
  activePrivateChatUsernames: Set<string>;
  unreadCounts: Record<string, number>;
  onOpenConversation: (roomId: string, title: string) => void;
  onLeavePrivateChat: (roomId: string) => void;
  onRequestChat: (targetId: string) => void;
  onRespondToChatRequest: (requestId: string, accept: boolean) => void;
};

// Cap very large counts so the badge stays compact.
const formatUnread = (count: number) => (count > 99 ? "99+" : String(count));

export function ChatSidebar({
  chatConnected,
  selectedRoomId,
  onlineUsers,
  privateChats,
  incomingRequests,
  requestStatuses,
  activePrivateChatUsernames,
  unreadCounts,
  onOpenConversation,
  onLeavePrivateChat,
  onRequestChat,
  onRespondToChatRequest,
}: ChatSidebarProps) {
  // The sidebar combines room navigation, presence, and incoming private-chat requests.
  return (
    <aside className="chat-sidebar">
      <h2>Messages</h2>
      <button
        className={`conversation ${selectedRoomId === "general" ? "active" : ""}`}
        onClick={() => onOpenConversation("general", "General chat")}
      >
        <span className="conversation-avatar">G</span>
        <span><strong>General chat</strong><small>Chat with everyone</small></span>
        {(unreadCounts["general"] ?? 0) > 0 && (
          <span className="unread-badge" aria-label={`${unreadCounts["general"]} unread messages`}>
            {formatUnread(unreadCounts["general"])}
          </span>
        )}
      </button>

      {privateChats.length > 0 && (
        <div className="sidebar-section">
          <h3>Private chats</h3>
          {privateChats.map((chat) => (
            <div className="private-conversation-row" key={chat.roomId}>
              <button
                className={`conversation private-conversation ${selectedRoomId === chat.roomId ? "active" : ""}`}
                onClick={() => onOpenConversation(chat.roomId, `@${chat.username}`)}
              >
                <span className="conversation-avatar">↗</span>
                <span>
                  <strong>@{chat.username}</strong>
                  <small>
                    {chat.status === "online"
                      ? "Private conversation"
                      : chat.status === "logged-out"
                        ? "They logged out"
                        : chat.status === "left"
                          ? "They left this chat"
                          : "They disconnected"}
                  </small>
                </span>
                {(unreadCounts[chat.roomId] ?? 0) > 0 && (
                  <span className="unread-badge" aria-label={`${unreadCounts[chat.roomId]} unread messages`}>
                    {formatUnread(unreadCounts[chat.roomId])}
                  </span>
                )}
              </button>
              <button
                className="leave-chat-button"
                type="button"
                aria-label={`Leave chat with ${chat.username}`}
                title="Leave chat"
                onClick={() => onLeavePrivateChat(chat.roomId)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="sidebar-section online-section">
        <h3>Online now <span>{onlineUsers.length}</span></h3>
        {onlineUsers.length === 0 ? (
          <p className="sidebar-note">No one else is online yet.</p>
        ) : (
          onlineUsers.map((user) => (
            <div className="online-user" key={user.id}>
              <span className="online-user-dot" style={{ backgroundColor: user.color }} />
              <span className="online-user-name">@{user.username}</span>
              <button
                type="button"
                disabled={
                  !chatConnected ||
                  activePrivateChatUsernames.has(user.username.toLowerCase()) ||
                  requestStatuses[user.id] === "Request sent" ||
                  requestStatuses[user.id] === "Sending request..."
                }
                onClick={() => onRequestChat(user.id)}
              >
                {activePrivateChatUsernames.has(user.username.toLowerCase())
                  ? "In chat"
                  : requestStatuses[user.id] === "Sending request..."
                    ? "Sending..."
                    : requestStatuses[user.id] === "Request sent"
                      ? "Sent"
                      : "Request"}
              </button>
              {requestStatuses[user.id] &&
                requestStatuses[user.id] !== "Sending request..." && (
                  <small className="request-status">{requestStatuses[user.id]}</small>
                )}
            </div>
          ))
        )}
      </div>

      {incomingRequests.length > 0 && (
        <div className="sidebar-section request-section">
          <h3>Chat requests</h3>
          {incomingRequests.map((request) => (
            <div className="incoming-request" key={request.requestId}>
              <span>@{request.username} wants to chat.</span>
              <div>
                <button type="button" onClick={() => onRespondToChatRequest(request.requestId, true)}>Accept</button>
                <button type="button" className="decline-request" onClick={() => onRespondToChatRequest(request.requestId, false)}>Decline</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {onlineUsers.length === 0 && privateChats.length === 0 && (
        <p className="sidebar-note">When others come online, request a private chat here.</p>
      )}
    </aside>
  );
}