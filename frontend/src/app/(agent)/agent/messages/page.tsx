import type { Metadata } from 'next';
import MessagesWorkspace from '@/features/messages/components/MessagesWorkspace';
import { getChatWorkspaceData } from '@/features/messages/api/chat';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Messages | HomeBridge' };

// ?c=<conversation id> opens that conversation.
export default async function AgentMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string | string[] }>;
}) {
  const { c } = await searchParams;
  const initial = await getChatWorkspaceData(
    typeof c === 'string' ? c : undefined,
  );
  // The key starts over when a link opens another conversation.
  return <MessagesWorkspace key={initial.selectedId} initial={initial} />;
}
