// Chat between a signed-in customer and the moderators. One chat = one conversation topic.

import { uid } from "@/data/ids";
import { db } from "@/data/store";
import type { Chat, ChatMessage, User } from "@/data/types";

export const CHAT_TOPICS = [
  "Software demo or pricing",
  "Order or payment help",
  "Technical problem",
  "Something else",
] as const;

const now = () => new Date().toISOString();

async function addMessage(chat: Chat, by: string, role: ChatMessage["role"], text: string) {
  const msg: ChatMessage = { id: uid("cm"), chatId: chat.id, userId: chat.userId, by, role, text: text.trim(), at: now() };
  await db.put("chatMessages", msg);
  await db.patch("chats", chat.id, {
    lastMessageAt: msg.at,
    lastBy: role,
    userRead: role === "user",
    staffRead: role === "staff",
    status: "open",
  });
}

/** Start a conversation with a first message. */
export async function openChat(user: User, subject: string, text: string): Promise<Chat> {
  const chat: Chat = {
    id: uid("chat"),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    subject,
    status: "open",
    lastMessageAt: now(),
    lastBy: "user",
    userRead: true,
    staffRead: false,
    createdAt: now(),
  };
  await db.put("chats", chat);
  await addMessage(chat, user.name, "user", text);
  return chat;
}

export async function sendChatMessage(chat: Chat, by: string, role: ChatMessage["role"], text: string) {
  if (!text.trim()) return;
  await addMessage(chat, by, role, text);
}

/** Record that one side has read the latest message (clears the unread dot). */
export async function markChatRead(chat: Chat, side: "user" | "staff") {
  const key = side === "user" ? "userRead" : "staffRead";
  if (chat[key]) return;
  await db.patch("chats", chat.id, { [key]: true });
}

export const unreadForUser = (chats: Chat[], userId: string) => chats.filter((c) => c.userId === userId && !c.userRead).length;
export const unreadForStaff = (chats: Chat[]) => chats.filter((c) => c.status === "open" && !c.staffRead).length;
