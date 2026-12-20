import MessagesWorkspace from '@/features/messages/components/MessagesWorkspace';
import { getChatWorkspaceData } from '@/features/messages/api/chat';
import {
  loadConversationMessages,
  sendAndReadMessage,
} from '@/features/messages/api/actions';
export const dynamic = 'force-dynamic';
export default async function Page() {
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
