// Server-side loaders for the messages workspace: the signed-in user, their
// conversations and one page of a thread. Live updates arrive over Socket.IO
// (see hooks/useChat).
import type {
  BackendConversation,
  BackendMessage,
  BackendPaginated,
} from '@/types/backend';
import { getServerToken } from '@/lib/server/api';
import { backendFetch } from '@/features/auth/server/backend';
import {
  toChatMessage,
  type ChatMessage,
  type Conversation,
} from '../lib/thread';

export type Viewer = { id: string; isAgent: boolean };
export type MessagePage = { messages: ChatMessage[]; hasOlder: boolean };
export type ChatWorkspaceData = {
  viewer: Viewer;
  conversations: Conversation[];
  selectedId: string | null;
  thread: MessagePage | null;
};

const MESSAGES_PER_PAGE = 50;

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

async function authedGet<T>(
  path: string,
  query?: Record<string, string | number>,
): Promise<T> {
  const token = await getServerToken();
  const result = await backendFetch<T>(path, {
    token: token ?? undefined,
    query,
  });
  // Shown by the route's error page: an outage must not look like an empty
  // inbox.
  if (!result.ok) throw new Error(`${path} failed (${result.status})`);
  return result.data;
}

async function getViewer(): Promise<Viewer> {
  const me = await authedGet<{ id: string; role: string }>('auth/me');
  return { id: me.id, isAgent: me.role === 'AGENT' };
}

export async function getConversations(
  viewer?: Viewer,
): Promise<Conversation[]> {
  const { isAgent } = viewer ?? (await getViewer());
  const page = await authedGet<BackendPaginated<BackendConversation>>(
    'chat/conversations',
    { page: 1, limit: 100 },
  );
  return page.items.map((conversation) => {
    // Each side sees the other as the counterpart.
    const { fullName } = isAgent ? conversation.buyer : conversation.agent;
    return {
      id: conversation.id,
      name: fullName,
      initials: initialsOf(fullName),
      listing: conversation.listing,
      preview: conversation.lastMessage?.body ?? null,
      lastAt: conversation.lastMessage?.sentAt ?? conversation.updatedAt,
      unread: conversation.unreadCount,
    };
  });
}

/** The newest messages, or the ones before a given time, oldest first. */
export async function getMessages(
  conversationId: string,
  viewerId: string,
  before?: string,
): Promise<MessagePage> {
  const page = await authedGet<BackendPaginated<BackendMessage>>(
    `chat/conversations/${encodeURIComponent(conversationId)}/messages`,
    { page: 1, limit: MESSAGES_PER_PAGE, ...(before && { before }) },
  );
  return {
    messages: page.items
      .map((message) => toChatMessage(message, viewerId))
      .reverse(),
    hasOlder: page.hasNextPage,
  };
}

/** `wantedId` comes from ?c=, e.g. after "Message agent" on a listing. */
export async function getChatWorkspaceData(
  wantedId?: string,
): Promise<ChatWorkspaceData> {
  const viewer = await getViewer();
  const conversations = await getConversations(viewer);
  const selectedId =
    conversations.find((item) => item.id === wantedId)?.id ?? null;
  return {
    viewer,
    conversations,
    selectedId,
    thread: selectedId ? await getMessages(selectedId, viewer.id) : null,
  };
}
