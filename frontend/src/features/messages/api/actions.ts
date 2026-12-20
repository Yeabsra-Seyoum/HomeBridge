'use server';
// Chat mutations: sending a message and marking a thread read. The REST
// endpoints are used instead of the Socket.IO gateway so the workspace works
// without a socket client.
import { cookies } from 'next/headers';
import { backendFetch } from '@/features/auth/server/backend';
import { SESSION_COOKIES } from '@/features/auth/server/session';
import { getConversationMessages, type WorkspaceMessage } from './chat';

async function token() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIES.access)?.value;
}

export async function sendMessage(
  conversationId: string,
  body: string,
): Promise<{ ok: true; sentAt: string } | { ok: false; message: string }> {
  const result = await backendFetch(
    `chat/conversations/${conversationId}/messages`,
    {
      method: 'POST',
      token: await token(),
      body: { body },
    },
  );
  if (result.ok) {
    const sent = result.data as { sentAt?: string };
    return { ok: true, sentAt: sent.sentAt ?? new Date().toISOString() };
  }
  return {
    ok: false,
    message:
      result.status === 0
        ? result.message
        : 'The message could not be sent. Try again.',
  };
}

export async function markConversationRead(
  conversationId: string,
): Promise<void> {
  await backendFetch(`chat/conversations/${conversationId}/read`, {
    method: 'PATCH',
    token: await token(),
  });
}

// Server Action wrappers passed as props from Server Component pages to the
// MessagesWorkspace Client Component.
export async function loadConversationMessages(
  conversationId: string,
): Promise<WorkspaceMessage[]> {
  return getConversationMessages(conversationId);
}

export async function sendAndReadMessage(
  conversationId: string,
  text: string,
): Promise<{ ok: boolean; message?: string }> {
  const result = await sendMessage(conversationId, text);
  if (result.ok) {
    await markConversationRead(conversationId);
    return { ok: true };
  }
  return { ok: false, message: result.message };
}

// Starts a conversation with a listing's agent (buyers only), used by the
// listing detail page's contact action.
export async function startConversationWithAgent(
  agentId: string,
  listingId?: string,
): Promise<{ ok: true; conversationId: string } | { ok: false; message: string }> {
  const result = await backendFetch<{ id: string }>('chat/conversations', {
    method: 'POST',
    token: await token(),
    body: { agentId, listingId },
  });
  if (result.ok) return { ok: true, conversationId: result.data.id };
  if (result.status === 409) {
    return { ok: false, message: 'You already have a thread with this agent.' };
  }
  return {
    ok: false,
    message:
      result.status === 0
        ? result.message
        : 'We could not open a conversation with this agent.',
  };
}
