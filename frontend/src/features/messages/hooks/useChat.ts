'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadConversations,
  loadMessages,
  markConversationRead,
  sendMessage as sendOverRest,
} from '../api/actions';
import type { ChatWorkspaceData } from '../api/chat';
import {
  confirmSent,
  mergeStored,
  toChatMessage,
  touchConversation,
  type ChatMessage,
  type StoredMessage,
} from '../lib/thread';
import { useChatSocket } from './useChatSocket';

export type Thread = {
  messages: ChatMessage[];
  hasOlder: boolean;
  state: 'loading' | 'ready' | 'error';
};

const LOADING: Thread = { messages: [], hasOlder: false, state: 'loading' };

/** All state behind the messages workspace. */
export function useChat(initial: ChatWorkspaceData) {
  const viewerId = initial.viewer.id;
  const [conversations, setConversations] = useState(initial.conversations);
  const [selectedId, setSelectedId] = useState(initial.selectedId);
  const [threads, setThreads] = useState<Record<string, Thread>>(() =>
    initial.selectedId && initial.thread
      ? { [initial.selectedId]: { ...initial.thread, state: 'ready' } }
      : {},
  );

  const editThread = useCallback(
    (id: string, edit: (messages: ChatMessage[]) => ChatMessage[]) =>
      setThreads((all) => {
        const thread = all[id];
        // A thread that is not open yet loads this message with its history.
        if (!thread) return all;
        return { ...all, [id]: { ...thread, messages: edit(thread.messages) } };
      }),
    [],
  );

  const fetchThread = useCallback(
    async (id: string) => {
      const page = await loadMessages(id, viewerId).catch(() => null);
      setThreads((all) => {
        const current = all[id] ?? LOADING;
        if (!page) {
          return current.state === 'ready'
            ? all
            : { ...all, [id]: { ...current, state: 'error' } };
        }
        // Messages missed while offline could be more than one page. Then the
        // loaded history has a gap, so start again from the newest page.
        const known = new Set(current.messages.map((item) => item.id));
        const continuous =
          !page.hasOlder || page.messages.some((item) => known.has(item.id));
        const base = continuous
          ? current.messages
          : current.messages.filter((item) => item.status);
        return {
          ...all,
          [id]: {
            messages: mergeStored(base, page.messages),
            hasOlder:
              continuous && current.state === 'ready'
                ? current.hasOlder
                : page.hasOlder,
            state: 'ready',
          },
        };
      });
    },
    [viewerId],
  );

  const refreshConversations = useCallback(async () => {
    const fresh = await loadConversations().catch(() => null);
    if (fresh) setConversations(fresh);
  }, []);

  const onMessage = useCallback(
    (stored: StoredMessage) => {
      const message = toChatMessage(stored, viewerId);
      editThread(message.conversationId, (messages) =>
        mergeStored(messages, [message]),
      );
      if (conversations.some((item) => item.id === message.conversationId)) {
        setConversations((list) =>
          touchConversation(list, message, { countUnread: !message.mine }),
        );
      } else {
        // The first message of a new conversation.
        void refreshConversations();
      }
    },
    [conversations, editThread, refreshConversations, viewerId],
  );

  const {
    status,
    isReady,
    send: sendOverSocket,
  } = useChatSocket({
    onMessage,
    onRead: ({ conversationId, readerId }) => {
      if (readerId === viewerId) {
        // Read in another tab or on another device.
        setConversations((list) =>
          list.map((item) =>
            item.id === conversationId ? { ...item, unread: 0 } : item,
          ),
        );
        return;
      }
      editThread(conversationId, (messages) =>
        messages.map((item) =>
          item.mine && !item.status ? { ...item, read: true } : item,
        ),
      );
    },
    onReconnect: () => {
      void refreshConversations();
      if (selectedId) void fetchThread(selectedId);
    },
  });

  // The open conversation counts as read while the tab is visible. The
  // server answers with messageRead, which clears the unread count.
  const selected = conversations.find((item) => item.id === selectedId) ?? null;
  const unread = selected?.unread ?? 0;
  useEffect(() => {
    if (!selectedId || unread === 0) return;
    const markRead = () => {
      if (document.visibilityState !== 'visible') return;
      void markConversationRead(selectedId)
        .then(() =>
          setConversations((list) =>
            list.map((item) =>
              item.id === selectedId ? { ...item, unread: 0 } : item,
            ),
          ),
        )
        .catch(() => {});
    };
    markRead();
    document.addEventListener('visibilitychange', markRead);
    return () => document.removeEventListener('visibilitychange', markRead);
  }, [selectedId, unread]);

  function select(id: string | null) {
    setSelectedId(id);
    if (!id || threads[id]?.state === 'ready') return;
    setThreads((all) => ({ ...all, [id]: LOADING }));
    void fetchThread(id);
  }

  async function loadOlder() {
    if (!selectedId) return;
    const oldest = threads[selectedId]?.messages.find((item) => !item.status);
    if (!oldest) return;
    const page = await loadMessages(
      selectedId,
      viewerId,
      oldest.sentAt,
    ).catch(() => null);
    if (!page) return;
    setThreads((all) => ({
      ...all,
      [selectedId]: {
        ...all[selectedId],
        messages: mergeStored(all[selectedId].messages, page.messages),
        hasOlder: page.hasOlder,
      },
    }));
  }

  // Shown as "Sending…" until the server confirms it was stored, and as not
  // delivered when it does not (SRS 3.2.7.5).
  const localIds = useRef(0);
  async function deliver(message: ChatMessage) {
    const { conversationId, id, text } = message;
    try {
      let stored: StoredMessage;
      if (isReady()) {
        stored = await sendOverSocket(conversationId, text);
      } else {
        const result = await sendOverRest(conversationId, text).catch(() => ({
          ok: false as const,
          message: 'Check your connection and try again.',
        }));
        if (!result.ok) throw new Error(result.message);
        stored = result.message;
      }
      const confirmed = toChatMessage(stored, viewerId);
      editThread(conversationId, (messages) =>
        confirmSent(messages, id, confirmed),
      );
      setConversations((list) =>
        touchConversation(list, confirmed, { countUnread: false }),
      );
    } catch (error) {
      const reason = error instanceof Error ? error.message : undefined;
      editThread(conversationId, (messages) =>
        messages.map((item) =>
          item.id === id
            ? { ...item, status: 'failed' as const, error: reason }
            : item,
        ),
      );
    }
  }

  function send(text: string) {
    if (!selectedId) return;
    localIds.current += 1;
    const message: ChatMessage = {
      id: `local-${localIds.current}`,
      conversationId: selectedId,
      mine: true,
      text,
      sentAt: new Date().toISOString(),
      read: false,
      status: 'sending',
    };
    editThread(selectedId, (messages) => [...messages, message]);
    void deliver(message);
  }

  function retry(message: ChatMessage) {
    editThread(message.conversationId, (messages) =>
      messages.map((item) =>
        item.id === message.id
          ? { ...item, status: 'sending' as const, error: undefined }
          : item,
      ),
    );
    void deliver(message);
  }

  function discard(message: ChatMessage) {
    editThread(message.conversationId, (messages) =>
      messages.filter((item) => item.id !== message.id),
    );
  }

  return {
    status,
    conversations,
    selected,
    thread: selectedId ? (threads[selectedId] ?? LOADING) : null,
    select,
    retryLoad: () => selectedId && select(selectedId),
    loadOlder,
    send,
    retry,
    discard,
  };
}
