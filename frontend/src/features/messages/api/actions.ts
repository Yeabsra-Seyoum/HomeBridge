'use server';
// Chat requests from the browser. Messages normally go over Socket.IO;
// sendMessage is the REST route used while the socket is not connected.
import { backendFetch } from '@/features/auth/server/backend';
import { getServerToken } from '@/lib/server/api';
import {
  getConversations,
  getMessages,
  type MessagePage,
} from './chat';
import type { Conversation, StoredMessage } from '../lib/thread';

async function token() {
  return (await getServerToken()) ?? undefined;
}

export async function sendMessage(
  conversationId: string,
  body: string,
): Promise<
  { ok: true; message: StoredMessage } | { ok: false; message: string }
> {
  const result = await backendFetch<StoredMessage>(
    `chat/conversations/${encodeURIComponent(conversationId)}/messages`,
    { method: 'POST', token: await token(), body: { body } },
  );
  if (result.ok) return { ok: true, message: result.data };
  return {
    ok: false,
    message:
      result.status < 500
        ? result.message
        : 'The message could not be sent. Try again.',
  };
}

export async function markConversationRead(
  conversationId: string,
): Promise<void> {
  await backendFetch(
    `chat/conversations/${encodeURIComponent(conversationId)}/read`,
    { method: 'PATCH', token: await token() },
  );
}

export async function loadConversations(): Promise<Conversation[] | null> {
  return getConversations().catch(() => null);
}

export async function loadMessages(
  conversationId: string,
  viewerId: string,
  before?: string,
): Promise<MessagePage | null> {
  return getMessages(conversationId, viewerId, before).catch(() => null);
}

// Starts (or reopens) the buyer's conversation about a listing.
export async function startConversationWithAgent(
  agentId: string,
  listingId: string,
): Promise<
  { ok: true; conversationId: string } | { ok: false; message: string }
> {
  const result = await backendFetch<{ id: string }>('chat/conversations', {
    method: 'POST',
    token: await token(),
    body: { agentId, listingId },
  });
  if (result.ok) return { ok: true, conversationId: result.data.id };
  return {
    ok: false,
    message:
      result.status === 0
        ? result.message
        : 'We could not open a conversation with this agent.',
  };
}
