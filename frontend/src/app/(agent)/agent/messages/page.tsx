import type { Metadata } from 'next';
import MessagesWorkspace from '@/features/messages/components/MessagesWorkspace';
import { getChatWorkspaceData } from '@/features/messages/api/chat';
import {
  loadConversationMessages,
  sendAndReadMessage,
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
      loadMessages={loadConversationMessages}
      onSend={sendAndReadMessage}
    />
  );
}
