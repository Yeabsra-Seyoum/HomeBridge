import type { Metadata } from 'next';
import MessagesWorkspace from '@/features/messages/components/MessagesWorkspace';
import {
  getChatWorkspaceData,
  getConversationMessages,
} from '@/features/messages/api/chat';
import {
  markConversationRead,
  sendMessage,
} from '@/features/messages/api/actions';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Messages | HomeBridge' };
// Agents answer buyer questions from the same chat threads; the workspace
// maps the counterpart name based on the signed-in role.
export default async function AgentMessagesPage() {
  const { conversations, messages, initialConversationId } =
    await getChatWorkspaceData();
  return (
    <MessagesWorkspace
      conversations={conversations}
      messagesByConversation={
        initialConversationId ? { [initialConversationId]: messages } : {}
      }
      initialConversationId={initialConversationId}
      loadMessages={getConversationMessages}
      onSend={async (conversationId, text) => {
        const result = await sendMessage(conversationId, text);
        if (result.ok) {
          await markConversationRead(conversationId);
          return { ok: true };
        }
        return { ok: false, message: result.message };
      }}
    />
  );
}
