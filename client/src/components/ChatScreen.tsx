import type { FormEvent } from "react";
import type { useChatSocket } from "../hooks/useChatSocket";
import { ChatHeader } from "./ChatHeader";
import { ChatRoom } from "./ChatRoom";
import { ChatSidebar } from "./ChatSidebar";

type ChatScreenProps = {
  chat: ReturnType<typeof useChatSocket>;
  username: string;
  email: string;
  isGuestSession: boolean;
  isResetPassword: boolean;
  isEditingUsername: boolean;
  newUsername: string;
  usernameError: string;
  isSavingUsername: boolean;
  onNewUsernameChange: (value: string) => void;
  onSaveUsername: (event: FormEvent<HTMLFormElement>) => void;
  onCancelEditingUsername: () => void;
  onStartEditingUsername: () => void;
  onRequestNewReset: () => void;
  onLogout: () => void;
};

export function ChatScreen({
  chat,
  username,
  email,
  isGuestSession,
  isResetPassword,
  isEditingUsername,
  newUsername,
  usernameError,
  isSavingUsername,
  onNewUsernameChange,
  onSaveUsername,
  onCancelEditingUsername,
  onStartEditingUsername,
  onRequestNewReset,
  onLogout,
}: ChatScreenProps) {
  // This layout composes independent header, sidebar, and active-room components.
  return (
    <main className="chat-page">
      <ChatHeader
        username={username}
        email={email}
        isGuestSession={isGuestSession}
        isResetPassword={isResetPassword}
        isEditingUsername={isEditingUsername}
        newUsername={newUsername}
        usernameError={usernameError}
        isSavingUsername={isSavingUsername}
        onNewUsernameChange={onNewUsernameChange}
        onSaveUsername={onSaveUsername}
        onCancelEditing={onCancelEditingUsername}
        onStartEditing={onStartEditingUsername}
        onRequestNewReset={onRequestNewReset}
        onLogout={onLogout}
      />
      <div className="chat-layout">
        <ChatSidebar
          chatConnected={chat.chatConnected}
          selectedRoomId={chat.selectedRoomId}
          onlineUsers={chat.onlineUsers}
          privateChats={chat.privateChats}
          incomingRequests={chat.incomingRequests}
          requestStatuses={chat.requestStatuses}
          activePrivateChatUsernames={chat.activePrivateChatUsernames}
          unreadCounts={chat.unreadCounts}
          onOpenConversation={chat.openConversation}
          onLeavePrivateChat={chat.leavePrivateChat}
          onRequestChat={chat.requestChat}
          onRespondToChatRequest={chat.respondToChatRequest}
        />
        <ChatRoom
          username={username}
          chatTitle={chat.chatTitle}
          chatConnected={chat.chatConnected}
          selectedRoomId={chat.selectedRoomId}
          messages={chat.messages}
          typingUsers={chat.typingUsers}
          message={chat.message}
          activePrivateChat={chat.activePrivateChat}
          canSendMessage={chat.canSendMessage}
          onMessageChange={chat.handleMessageChange}
          onSendMessage={(event) => {
            event.preventDefault();
            chat.sendMessage();
          }}
          onLeavePrivateChat={chat.leavePrivateChat}
        />
      </div>
    </main>
  );
}
