// Pure chat-state helpers, kept free of React so they can be unit tested.

export type Conversation = {
  id: string;
  name: string;
  initials: string;
  listing: { id: string; title: string } | null;
  // null until the first message is sent.
  preview: string | null;
  lastAt: string;
  unread: number;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  mine: boolean;
  text: string;
  sentAt: string;
  read: boolean;
  // Set only on messages this browser is sending; stored messages have none.
  status?: 'sending' | 'failed';
  error?: string;
};

/** A message as the REST API and the socket's newMessage event return it. */
export type StoredMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  sentAt: string;
  isRead?: boolean;
};

export const MAX_MESSAGE_LENGTH = 2000;

export function toChatMessage(
  message: StoredMessage,
  viewerId: string,
): ChatMessage {
  return {
    id: message.id,
    conversationId: message.conversationId,
    mine: message.senderId === viewerId,
    text: message.body,
    sentAt: message.sentAt,
    read: message.isRead ?? false,
  };
}

const bySentAt = (a: ChatMessage, b: ChatMessage) =>
  Date.parse(a.sentAt) - Date.parse(b.sentAt);

// Messages still being sent, or failed, stay at the end.
const inOrder = (thread: ChatMessage[]) => [
  ...thread.filter((item) => !item.status).sort(bySentAt),
  ...thread.filter((item) => item.status),
];

/**
 * Adds stored messages to a thread. The same message can arrive twice (the
 * sender gets an acknowledgement and a newMessage event), and a message of
 * ours that looked failed can still turn up as stored. In both cases the
 * thread must end up with exactly one copy.
 */
export function mergeStored(
  thread: ChatMessage[],
  stored: ChatMessage[],
): ChatMessage[] {
  const next = [...thread];
  for (const message of stored) {
    const known = next.findIndex((item) => item.id === message.id);
    if (known >= 0) {
      next[known] = message;
      continue;
    }
    const pending = message.mine
      ? next.findIndex((item) => item.status && item.text === message.text)
      : -1;
    if (pending >= 0) next[pending] = message;
    else next.push(message);
  }
  return inOrder(next);
}

/** Replaces the message with this local id by the copy the server stored. */
export function confirmSent(
  thread: ChatMessage[],
  localId: string,
  stored: ChatMessage,
): ChatMessage[] {
  // Its newMessage event may have been here before the acknowledgement.
  const others = thread.filter(
    (item) => item.id !== localId && item.id !== stored.id,
  );
  return inOrder([...others, stored]);
}

/** Updates the list entry of a message's conversation and moves it to the top. */
export function touchConversation(
  list: Conversation[],
  message: ChatMessage,
  options: { countUnread: boolean },
): Conversation[] {
  const current = list.find((item) => item.id === message.conversationId);
  if (!current) return list;
  return [
    {
      ...current,
      preview: message.text,
      lastAt: message.sentAt,
      unread: options.countUnread ? current.unread + 1 : current.unread,
    },
    ...list.filter((item) => item.id !== current.id),
  ];
}

// A fixed time zone keeps server and browser output the same.
const TIME_ZONE = 'Africa/Addis_Ababa';
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: TIME_ZONE,
});
const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: TIME_ZONE,
});

export const formatTime = (iso: string) => timeFormat.format(new Date(iso));

/** "Today", "Yesterday" or "12 Dec 2026". */
export function dayLabel(iso: string, now = new Date()): string {
  const day = dayFormat.format(new Date(iso));
  if (day === dayFormat.format(now)) return 'Today';
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  return day === dayFormat.format(yesterday) ? 'Yesterday' : day;
}

/** The time for today's messages, otherwise the day. */
export function listTime(iso: string, now = new Date()): string {
  const label = dayLabel(iso, now);
  return label === 'Today' ? formatTime(iso) : label;
}
