// Conversation data for the messages workspace, backed by the chat REST API
// (GET /chat/conversations, GET /chat/conversations/:id/messages). Real-time
// delivery over Socket.IO is a later step; polling/refresh covers the page.
import type {
  BackendConversation,
  BackendMessage,
  BackendPaginated,
} from '@/types/backend';
import { getServerToken, serverGet, serverGetPage } from '@/lib/server/api';
import type { BackendResult } from '@/lib/server/api';
import { backendFetch } from '@/features/auth/server/backend';
import { AUTH_API_URL } from '@/features/auth/server/backend';

// The props MessagesWorkspace renders.
export type WorkspaceConversation = {
  id: string;
  name: string;
  initials: string;
  color: string;
  online: boolean;
  property: string;
  location: string;
  preview: string;
  time: string;
  unread?: boolean;
  archived?: boolean;
};

export type WorkspaceMessage = {
  id: string | number;
  sender: 'buyer' | 'agent';
  text: string;
  time: string;
};

const COLORS = [
  'bg-success',
  'bg-warning',
  'bg-secondary',
  'bg-error',
  'bg-info',
];

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function timeOf(iso: string) {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export type ChatWorkspaceData = {
  conversations: WorkspaceConversation[];
  messages: WorkspaceMessage[];
  initialConversationId: string | null;
};

// The signed-in user's id, so message bubbles can be attributed to the
// right side of the thread.
export async function getViewerId(): Promise<string | null> {
  const token = await getServerToken();
  if (!token) return null;
  const me = await backendFetch<{ id: string }>('auth/me', { token });
  return me.ok ? me.data.id : null;
}

export async function getChatWorkspaceData(): Promise<ChatWorkspaceData> {
  const token = await getServerToken();
  if (!token) {
    return { conversations: [], messages: [], initialConversationId: null };
  }
  const me = await backendFetch<{ id: string; role: string }>('auth/me', {
    token,
  });
  const viewerId = me.ok ? me.data.id : null;
  const viewerRole = me.ok ? me.data.role : null;
  const page = await serverGetPage<BackendConversation>(
    'chat/conversations',
    { page: 1, limit: 50 },
    token,
  );
  const conversations: WorkspaceConversation[] = page.items.map(
    (conversation, index) => ({
      id: conversation.id,
      // The buyer always sees the agent as the counterpart, and vice versa.
      name:
        viewerRole === 'AGENT'
          ? (conversation.buyer?.fullName ?? 'Buyer')
          : (conversation.agent?.fullName ?? 'Agent'),
      initials: initialsOf(
        viewerRole === 'AGENT'
          ? (conversation.buyer?.fullName ?? 'B')
          : (conversation.agent?.fullName ?? 'A'),
      ),
      color: COLORS[index % COLORS.length],
      online: false,
      property: conversation.listing?.title ?? 'HomeBridge property',
      location: 'Addis Ababa',
      preview: conversation.lastMessage?.body ?? 'No messages yet',
      time: timeOf(conversation.lastMessage?.sentAt ?? conversation.updatedAt),
      unread: conversation.unreadCount > 0,
    }),
  );
  const selectedId = conversations[0]?.id ?? null;
  let messages: WorkspaceMessage[] = [];
  if (selectedId) {
    const messagePage = await serverGetPage<BackendMessage>(
      `chat/conversations/${selectedId}/messages`,
      { page: 1, limit: 50 },
      token,
    );
    messages = messagePage.items
      .slice()
      .reverse()
      .map((message) => ({
        id: message.id,
        sender:
          viewerId && message.senderId === viewerId ? 'buyer' : 'agent',
        text: message.body,
        time: timeOf(message.sentAt),
      }));
  }
  return { conversations, messages, initialConversationId: selectedId };
}

// Loads one conversation's messages after the user switches threads.
export async function getConversationMessages(
  conversationId: string,
): Promise<WorkspaceMessage[]> {
  const token = await getServerToken();
  if (!token) return [];
  const me = await backendFetch<{ id: string }>('auth/me', { token });
  const viewerId = me.ok ? me.data.id : null;
  const page = await serverGetPage<BackendMessage>(
    `chat/conversations/${conversationId}/messages`,
    { page: 1, limit: 50 },
    token,
  );
  return page.items
    .slice()
    .reverse()
    .map((message) => ({
      id: message.id,
      sender: viewerId && message.senderId === viewerId ? 'buyer' : 'agent',
      text: message.body,
      time: timeOf(message.sentAt),
    }));
}
