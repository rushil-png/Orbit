// Shared chat models keep socket payloads and rendered components using the same shapes.
export type Message = {
  id: number;
  text: string;
  timestamp: string;
  sender: "me" | "other";
  username: string;
  color?: string;
  roomId: string;
};

export type OnlineUser = {
  id: string;
  username: string;
  color: string;
};

export type IncomingChatRequest = {
  requestId: string;
  fromId: string;
  username: string;
  color: string;
};

export type PrivateChat = {
  roomId: string;
  username: string;
  status: "online" | "logged-out" | "disconnected" | "left";
};
