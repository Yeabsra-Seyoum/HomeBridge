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
