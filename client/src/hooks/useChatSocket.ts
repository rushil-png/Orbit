import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";
import { API_URL } from "../constants";
import type { IncomingChatRequest, Message, OnlineUser, PrivateChat } from "../types";

export function useChatSocket(showChat: boolean, username: string) {
  // Keep room-independent chat data in one hook so screen components remain presentation-only.
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<Record<string, string[]>>({});
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<IncomingChatRequest[]>([]);
  const [privateChats, setPrivateChats] = useState<PrivateChat[]>([]);
  const [requestStatuses, setRequestStatuses] = useState<Record<string, string>>({});
  const [selectedRoomId, setSelectedRoomId] = useState("general");
  const [chatTitle, setChatTitle] = useState("General chat");
  const [chatConnected, setChatConnected] = useState(false);
  // Unread message counts per room id, shown as badges in the sidebar.
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

  const socketRef = useRef<Socket | null>(null);
  const selectedRoomIdRef = useRef("general");
  const typingRoomRef = useRef<string | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    selectedRoomIdRef.current = selectedRoomId;
  }, [selectedRoomId]);

  useEffect(() => {
    // The socket exists only after authentication has opened the chat screen.
    if (!showChat) return;

    const socket = io(API_URL, { withCredentials: true });
    socketRef.current = socket;
    const typingTimeouts = new Map<string, number>();

    const clearTypingTimeout = (roomId: string, typingUsername: string) => {
      const key = `${roomId}\0${typingUsername}`;
      const timeout = typingTimeouts.get(key);
      if (timeout !== undefined) {
        window.clearTimeout(timeout);
        typingTimeouts.delete(key);
      }
    };

    const clearTypingUsers = () => {
      typingTimeouts.forEach((timeout) => window.clearTimeout(timeout));
      typingTimeouts.clear();
      setTypingUsers({});
    };

    socket.on("connect", () => {
      setChatConnected(true);
      socket.emit("join-room", "general");
    });
    socket.on("disconnect", () => {
      setChatConnected(false);
      setOnlineUsers([]);
      setIncomingRequests([]);
      setRequestStatuses({});
      clearTypingUsers();
      setPrivateChats((previous) =>
        previous.map((chat) => ({ ...chat, status: "disconnected" }))
      );
    });
    socket.on("connect_error", () => setChatConnected(false));

    // Online presence events update both membership and request status in the sidebar.
    socket.on("online-users", (users: OnlineUser[]) => setOnlineUsers(users));
    socket.on("user-online", (user: OnlineUser) => {
      setOnlineUsers((previous) => [
        ...previous.filter((item) => item.id !== user.id),
        user,
      ]);
    });
    socket.on("user-offline", ({ id }: { id: string }) => {
      setOnlineUsers((previous) => previous.filter((user) => user.id !== id));
      setRequestStatuses((previous) => {
        const next = { ...previous };
        delete next[id];
        return next;
      });
    });
    socket.on("incoming-chat-request", (request: IncomingChatRequest) => {
      setIncomingRequests((previous) => [
        ...previous.filter((item) => item.requestId !== request.requestId),
        request,
      ]);
    });

    // Translate server request codes into short UI labels for the current target user.
    socket.on("chat-request-result", (result: {
      status: string;
      targetId: string;
      username?: string;
    }) => {
      const labels: Record<string, string> = {
        sent: "Request sent",
        declined: "Request declined",
        unavailable: "User is no longer online",
        pending: "Finish your current request first",
        "already-chatting": "You already have a chat with this user",
      };
      setRequestStatuses((previous) => ({
        ...previous,
        [result.targetId]: labels[result.status] ?? "Request failed",
      }));
    });
    socket.on("private-chat-started", (chat: PrivateChat) => {
      setPrivateChats((previous) => [
        ...previous.filter(
          (item) =>
            item.roomId !== chat.roomId &&
            item.username.toLowerCase() !== chat.username.toLowerCase()
        ),
        { ...chat, status: "online" },
      ]);
      setIncomingRequests((previous) =>
        previous.filter((item) => item.username !== chat.username)
      );
      setRequestStatuses({});
      setSelectedRoomId(chat.roomId);
      selectedRoomIdRef.current = chat.roomId;
      setChatTitle(`@${chat.username}`);
    });
    socket.on("private-chat-peer-status", (update: {
      roomId: string;
      status: PrivateChat["status"];
    }) => {
      setPrivateChats((previous) =>
        previous.map((chat) =>
          chat.roomId === update.roomId ? { ...chat, status: update.status } : chat
        )
      );
    });

    // Validate socket payloads at the boundary before converting them into message state.
    socket.on("receive-message", (data: {
      id?: unknown;
      color?: unknown;
      message?: unknown;
      roomId?: unknown;
      timestamp?: unknown;
      username?: unknown;
    }) => {
      if (
        typeof data.message !== "string" ||
        typeof data.username !== "string" ||
        typeof data.color !== "string" ||
        typeof data.roomId !== "string"
      ) return;

      const receivedMessage = data.message;
      const receivedUsername = data.username;
      const receivedColor = data.color;
      const receivedRoomId = data.roomId;
      const receivedTimestamp =
        typeof data.timestamp === "string" && Number.isFinite(Date.parse(data.timestamp))
          ? data.timestamp
          : new Date().toISOString();

      // Count the message as unread when it arrives in a room the user isn't viewing.
      if (receivedRoomId !== selectedRoomIdRef.current) {
        setUnreadCounts((previous) => ({
          ...previous,
          [receivedRoomId]: (previous[receivedRoomId] ?? 0) + 1,
        }));
      }

      setMessages((previous) => [
        ...previous,
        {
          id: typeof data.id === "number" ? data.id : Date.now(),
          text: receivedMessage,
          timestamp: receivedTimestamp,
          username: receivedUsername,
          color: receivedColor,
          sender: "other",
          roomId: receivedRoomId,
        },
      ]);
      clearTypingTimeout(receivedRoomId, receivedUsername);
      setTypingUsers((previous) => {
        const next = { ...previous };
        next[receivedRoomId] = (next[receivedRoomId] ?? []).filter(
          (typingUsername) => typingUsername !== receivedUsername
        );
        if (next[receivedRoomId].length === 0) delete next[receivedRoomId];
        return next;
      });
    });
    socket.on("typing-status", (data: {
      roomId?: unknown;
      username?: unknown;
      isTyping?: unknown;
    }) => {
      if (
        typeof data?.roomId !== "string" ||
        typeof data.username !== "string" ||
        typeof data.isTyping !== "boolean"
      ) return;

      const roomId = data.roomId;
      const typingUsername = data.username;
      const isTyping = data.isTyping;
      const key = `${roomId}\0${typingUsername}`;
      clearTypingTimeout(roomId, typingUsername);
      if (isTyping) {
        setTypingUsers((previous) => ({
          ...previous,
          [roomId]: [
            ...new Set([...(previous[roomId] ?? []), typingUsername]),
          ],
        }));
        typingTimeouts.set(
          key,
          window.setTimeout(() => {
            setTypingUsers((previous) => {
              const next = { ...previous };
              next[roomId] = (next[roomId] ?? []).filter(
                (item) => item !== typingUsername
              );
              if (next[roomId].length === 0) delete next[roomId];
              return next;
            });
            typingTimeouts.delete(key);
          }, 2500)
        );
        return;
      }

      setTypingUsers((previous) => {
        const next = { ...previous };
        next[roomId] = (next[roomId] ?? []).filter(
          (item) => item !== typingUsername
        );
        if (next[roomId].length === 0) delete next[roomId];
        return next;
      });
    });

    return () => {
      typingTimeouts.forEach((timeout) => window.clearTimeout(timeout));
      typingTimeouts.clear();
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
      typingRoomRef.current = null;
      socket.disconnect();
      socketRef.current = null;
      setChatConnected(false);
    };
  }, [showChat, username]);

  const activePrivateChat = privateChats.find(
    (chat) => chat.roomId === selectedRoomId
  );
  const activePrivateChatUsernames = new Set(
    privateChats
      .filter((chat) => chat.status === "online")
      .map((chat) => chat.username.toLowerCase())
  );
  const canSendMessage =
    selectedRoomId === "general" || activePrivateChat?.status === "online";

  function stopTyping() {
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    const roomId = typingRoomRef.current;
    if (roomId && socketRef.current?.connected) {
      socketRef.current.emit("typing-status", { roomId, isTyping: false });
    }
    typingRoomRef.current = null;
  }

  function handleMessageChange(value: string) {
    setMessage(value);
    const socket = socketRef.current;
    const roomId = selectedRoomIdRef.current;
    // Stop typing immediately if the draft is empty or the selected room is unavailable.
    if (!value.trim() || !canSendMessage || !socket?.connected) {
      stopTyping();
      return;
    }
    if (typingRoomRef.current && typingRoomRef.current !== roomId) stopTyping();
    typingRoomRef.current = roomId;
    socket.emit("typing-status", { roomId, isTyping: true });
    // Reschedule the typing stop signal instead of leaving it active indefinitely.
    if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(stopTyping, 1200);
  }

  function sendMessage() {
    const text = message.trim();
    if (!text || !socketRef.current?.connected) return;
    socketRef.current.emit("send-message", { roomId: selectedRoomId, message: text });
    stopTyping();
    // The server broadcasts the final message; this local copy provides immediate feedback.
    setMessages((previous) => [
      ...previous,
      {
        id: Date.now(),
        text,
        timestamp: new Date().toISOString(),
        sender: "me",
        username,
        roomId: selectedRoomId,
      },
    ]);
    setMessage("");
  }

  function requestChat(targetId: string) {
    if (!socketRef.current?.connected) return;
    setRequestStatuses((previous) => ({ ...previous, [targetId]: "Sending request..." }));
    socketRef.current.emit("request-chat", targetId);
  }

  function respondToChatRequest(requestId: string, accept: boolean) {
    socketRef.current?.emit("respond-chat-request", { requestId, accept });
    if (!accept) {
      setIncomingRequests((previous) =>
        previous.filter((request) => request.requestId !== requestId)
      );
    }
  }

  // Remove a room's unread badge, e.g. when the user opens or leaves that conversation.
  function clearUnread(roomId: string) {
    setUnreadCounts((previous) => {
      if (!(roomId in previous)) return previous;
      const next = { ...previous };
      delete next[roomId];
      return next;
    });
  }

  function openConversation(roomId: string, title: string) {
    stopTyping();
    selectedRoomIdRef.current = roomId;
    setSelectedRoomId(roomId);
    setChatTitle(title);
    clearUnread(roomId);
  }

  function leavePrivateChat(roomId: string) {
    if (typingRoomRef.current === roomId) stopTyping();
    // Updating the UI here keeps private-chat cleanup consistent for errors and disconnects.
    const removeChat = () => {
      setPrivateChats((previous) => previous.filter((chat) => chat.roomId !== roomId));
      setMessages((previous) => previous.filter((item) => item.roomId !== roomId));
      clearUnread(roomId);
      if (selectedRoomIdRef.current === roomId) {
        selectedRoomIdRef.current = "general";
        setSelectedRoomId("general");
        setChatTitle("General chat");
      }
    };
    const socket = socketRef.current;
    if (!socket?.connected) {
      removeChat();
      return;
    }
    socket.timeout(1500).emit(
      "leave-private-chat",
      { roomId },
      (error: Error | null, response: { ok: boolean }) => {
        if (!error && response?.ok) removeChat();
      }
    );
  }

  function resetChat() {
    stopTyping();
    setMessage("");
    setMessages([]);
    setOnlineUsers([]);
    setIncomingRequests([]);
    setPrivateChats([]);
    setRequestStatuses({});
    setUnreadCounts({});
    setSelectedRoomId("general");
    selectedRoomIdRef.current = "general";
    setChatTitle("General chat");
  }

  return {
    socketRef,
    message,
    messages,
    typingUsers,
    onlineUsers,
    incomingRequests,
    privateChats,
    requestStatuses,
    unreadCounts,
    selectedRoomId,
    chatTitle,
    chatConnected,
    activePrivateChat,
    activePrivateChatUsernames,
    canSendMessage,
    handleMessageChange,
    sendMessage,
    requestChat,
    respondToChatRequest,
    openConversation,
    leavePrivateChat,
    resetChat,
  };
}