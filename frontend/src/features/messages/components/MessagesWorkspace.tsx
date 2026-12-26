'use client';

import Link from 'next/link';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  Home,
  MessageCircle,
  MessagesSquare,
  Search,
  Send,
  WifiOff,
} from 'lucide-react';
import { AppAvatar } from '@/components/Blocks/Avatar';
import { AppButton } from '@/components/Blocks/Button/AppButton';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { AppInput } from '@/components/Blocks/Input/AppInput';
import type { ChatWorkspaceData } from '../api/chat';
import { useChat, type Thread } from '../hooks/useChat';
import {
  dayLabel,
  formatTime,
  listTime,
  MAX_MESSAGE_LENGTH,
  type ChatMessage,
  type Conversation,
} from '../lib/thread';

const BUYER_QUICK_REPLIES = [
  'Is the price negotiable?',
  'Can I see more photos?',
  'Can we arrange a viewing?',
];

export default function MessagesWorkspace({
  initial,
}: {
  initial: ChatWorkspaceData;
}) {
  const chat = useChat(initial);
  const { isAgent } = initial.viewer;
  const { selected, thread } = chat;
  const isOpen = Boolean(selected);

  // On phones an open conversation covers the whole screen.
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 767px)');
    const sync = () =>
      document.body.classList.toggle(
        'mobile-chat-open',
        isOpen && mobile.matches,
      );
    sync();
    mobile.addEventListener('change', sync);
    return () => {
      mobile.removeEventListener('change', sync);
      document.body.classList.remove('mobile-chat-open');
    };
  }, [isOpen]);

  const emptyInbox = (
    <AppEmptyState
      icon={<MessageCircle size={22} />}
      title="No messages yet"
      description={
        isAgent
          ? 'When a buyer messages you about a listing, the conversation appears here.'
          : 'When you message an agent from a listing, the conversation appears here.'
      }
      action={
        isAgent ? undefined : (
          <AppButton href="/listings" variant="primary" size="sm">
            Explore homes
          </AppButton>
        )
      }
      className="w-full"
    />
  );

  return (
    <main
      className={`mx-auto w-full max-w-[1500px] px-3 pb-3 sm:px-5 sm:pb-5 sm:pt-1 max-[767px]:p-0 ${
        isOpen
          ? 'max-[767px]:fixed max-[767px]:inset-0 max-[767px]:z-[60] max-[767px]:h-[100dvh] max-[767px]:bg-base-100'
          : 'max-[767px]:h-[calc(100dvh-146px)] max-[767px]:min-h-[440px]'
      }`}
    >
      <div className="grid h-[calc(100vh-8rem)] min-h-[560px] overflow-hidden rounded-2xl border border-base-content/10 bg-base-100 shadow-sm md:grid-cols-[280px_minmax(0,1fr)] max-[767px]:h-full max-[767px]:min-h-0 max-[767px]:rounded-none max-[767px]:border-x-0 max-[767px]:shadow-none">
        <InboxPanel
          className={isOpen ? 'max-[767px]:hidden' : ''}
          conversations={chat.conversations}
          selectedId={selected?.id ?? null}
          onSelect={chat.select}
          empty={emptyInbox}
        />
        {selected && thread ? (
          <section
            aria-label={`Conversation with ${selected.name}`}
            className="flex min-h-0 min-w-0 flex-col md:border-l md:border-base-content/10"
          >
            <ConversationHeader
              conversation={selected}
              onBack={() => chat.select(null)}
            />
            {chat.status === 'offline' && (
              <div
                role="status"
                className="flex items-center gap-2 border-b border-warning/30 bg-warning/10 px-4 py-2 text-xs text-base-content"
              >
                <WifiOff size={14} className="shrink-0" />
                Live messages are paused. Reconnecting…
              </div>
            )}
            <MessageList
              key={selected.id}
              thread={thread}
              onLoadOlder={chat.loadOlder}
              onRetryLoad={chat.retryLoad}
              onRetry={chat.retry}
              onDiscard={chat.discard}
            />
            <Composer
              key={`composer-${selected.id}`}
              quickReplies={isAgent ? [] : BUYER_QUICK_REPLIES}
              onSend={chat.send}
            />
          </section>
        ) : (
          <section className="flex items-center justify-center border-l border-base-content/10 max-[767px]:hidden">
            {chat.conversations.length === 0 ? (
              emptyInbox
            ) : (
              <AppEmptyState
                icon={<MessagesSquare size={22} />}
                title="Select a conversation"
                description="Pick a conversation on the left to read and reply."
                className="w-full"
              />
            )}
          </section>
        )}
      </div>
    </main>
  );
}

function InboxPanel({
  conversations,
  selectedId,
  onSelect,
  empty,
  className,
}: {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  empty: React.ReactNode;
  className: string;
}) {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [search, setSearch] = useState('');
  const unreadCount = conversations.filter((item) => item.unread > 0).length;
  const needle = search.trim().toLowerCase();
  const visible = conversations.filter(
    (item) =>
      (!unreadOnly || item.unread > 0 || item.id === selectedId) &&
      `${item.name} ${item.listing?.title ?? ''}`
        .toLowerCase()
        .includes(needle),
  );
  const filters = [
    { label: 'All', active: !unreadOnly, apply: () => setUnreadOnly(false) },
    {
      label: unreadCount > 0 ? `Unread (${unreadCount})` : 'Unread',
      active: unreadOnly,
      apply: () => setUnreadOnly(true),
    },
  ];

  return (
    <aside className={`flex min-h-0 min-w-0 flex-col ${className}`}>
      <div className="border-b border-base-content/10 p-4">
        <h1 className="text-base font-bold">Messages</h1>
        <div className="relative mt-2">
          <AppInput
            block
            size="sm"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search conversations"
            aria-label="Search conversations"
            className="!pl-8"
          />
          <Search
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-base-content/60"
          />
        </div>
        <div className="mt-2.5 flex gap-1.5">
          {filters.map((filter) => (
            <button
              key={filter.label}
              type="button"
              onClick={filter.apply}
              aria-pressed={filter.active}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                filter.active
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-base-content/10 text-base-content/70 hover:bg-base-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>
      <nav aria-label="Conversations" className="flex-1 overflow-y-auto">
        {visible.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-current={selectedId === item.id || undefined}
            className={`flex w-full gap-2.5 border-b border-l-2 border-b-base-content/5 px-3 py-3 text-left transition ${
              selectedId === item.id
                ? 'border-l-primary bg-primary/5'
                : 'border-l-transparent hover:bg-base-200'
            }`}
          >
            <AppAvatar name={item.name} initials={item.initials} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span
                  className={`truncate text-sm ${item.unread ? 'font-bold' : 'font-semibold'}`}
                >
                  {item.name}
                </span>
                <span className="shrink-0 text-[11px] text-base-content/60">
                  {listTime(item.lastAt)}
                </span>
              </span>
              <span className="block truncate text-xs text-base-content/60">
                {item.listing?.title ?? 'Listing no longer available'}
              </span>
              <span className="mt-0.5 flex items-center justify-between gap-2 text-xs text-base-content/80">
                <span className="truncate">
                  {item.preview ?? 'No messages yet'}
                </span>
                {item.unread > 0 && (
                  <span
                    aria-label={`${item.unread} unread`}
                    className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-content"
                  >
                    {item.unread}
                  </span>
                )}
              </span>
            </span>
          </button>
        ))}
        {visible.length === 0 && conversations.length > 0 && (
          <p className="p-5 text-center text-xs text-base-content/60">
            No conversations found.
          </p>
        )}
        {conversations.length === 0 && (
          <div className="grid min-h-[280px] place-items-center p-6 md:hidden">
            {empty}
          </div>
        )}
      </nav>
    </aside>
  );
}

function ConversationHeader({
  conversation,
  onBack,
}: {
  conversation: Conversation;
  onBack: () => void;
}) {
  const { name, initials, listing } = conversation;
  return (
    <header className="flex min-h-[60px] shrink-0 items-center gap-2.5 border-b border-base-content/10 px-4 py-2">
      <button
        type="button"
        aria-label="Back to conversations"
        onClick={onBack}
        className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-base-200 md:hidden"
      >
        <ArrowLeft size={18} />
      </button>
      <AppAvatar name={name} initials={initials} size="sm" />
      <div className="min-w-0">
        <h2 className="truncate text-sm font-bold">{name}</h2>
        {listing ? (
          <Link
            href={`/listings/${listing.id}`}
            className="flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <Home size={12} className="shrink-0" />
            <span className="truncate">{listing.title}</span>
          </Link>
        ) : (
          <p className="text-xs text-base-content/60">
            Listing no longer available
          </p>
        )}
      </div>
    </header>
  );
}

function MessageList({
  thread,
  onLoadOlder,
  onRetryLoad,
  onRetry,
  onDiscard,
}: {
  thread: Thread;
  onLoadOlder: () => Promise<void>;
  onRetryLoad: () => void;
  onRetry: (message: ChatMessage) => void;
  onDiscard: (message: ChatMessage) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  // Distance from the bottom, kept while older messages are added on top.
  const keepFromBottom = useRef<number | null>(null);
  const { messages } = thread;

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight - (keepFromBottom.current ?? 0);
    keepFromBottom.current = null;
  }, [messages.length]);

  async function loadOlder() {
    const element = box.current;
    if (element) {
      keepFromBottom.current = element.scrollHeight - element.scrollTop;
    }
    setLoadingOlder(true);
    await onLoadOlder();
    setLoadingOlder(false);
  }

  return (
    <div
      ref={box}
      role="log"
      aria-label="Messages"
      className="flex-1 space-y-3 overflow-y-auto bg-base-200/60 px-4 py-4 sm:px-5"
    >
      {thread.state === 'loading' && (
        <p className="py-10 text-center text-sm text-base-content/60">
          Loading messages…
        </p>
      )}
      {thread.state === 'error' && (
        <div className="py-10 text-center text-sm">
          <p>We couldn&apos;t load this conversation.</p>
          <button
            type="button"
            onClick={onRetryLoad}
            className="mt-2 font-semibold text-primary hover:underline"
          >
            Try again
          </button>
        </div>
      )}
      {thread.state === 'ready' && messages.length === 0 && (
        <p className="py-10 text-center text-sm text-base-content/60">
          No messages yet. Write the first one below.
        </p>
      )}
      {thread.hasOlder && (
        <div className="text-center">
          <button
            type="button"
            disabled={loadingOlder}
            onClick={() => void loadOlder()}
            className="text-xs font-semibold text-primary hover:underline disabled:opacity-60"
          >
            {loadingOlder ? 'Loading…' : 'Load earlier messages'}
          </button>
        </div>
      )}
      {messages.map((message, index) => {
        const day = dayLabel(message.sentAt);
        const previous = messages[index - 1];
        return (
          <div key={message.id} className="space-y-3">
            {(!previous || dayLabel(previous.sentAt) !== day) && (
              <p className="mx-auto w-fit rounded-md bg-base-300/60 px-2 py-1 text-[11px] font-medium text-base-content/70">
                {day}
              </p>
            )}
            <MessageBubble
              message={message}
              onRetry={() => onRetry(message)}
              onDiscard={() => onDiscard(message)}
            />
          </div>
        );
      })}
    </div>
  );
}

function MessageBubble({
  message,
  onRetry,
  onDiscard,
}: {
  message: ChatMessage;
  onRetry: () => void;
  onDiscard: () => void;
}) {
  const { mine, status } = message;
  const failed = status === 'failed';
  const look = failed
    ? 'rounded-br-sm border border-error/50 bg-error/10'
    : mine
      ? 'rounded-br-sm bg-primary text-primary-content'
      : 'rounded-bl-sm border border-base-content/10 bg-base-100';
  return (
    <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
      <article
        className={`max-w-[85%] rounded-xl px-3 py-2 ${look} ${status === 'sending' ? 'opacity-70' : ''}`}
      >
        <p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
          {message.text}
        </p>
        {!failed && (
          <p className="mt-1 flex items-center justify-end gap-1 text-[11px] opacity-80">
            {status === 'sending' ? (
              <>
                Sending… <Clock size={11} aria-hidden="true" />
              </>
            ) : (
              <>
                {formatTime(message.sentAt)}
                {mine &&
                  (message.read ? (
                    <CheckCheck size={13} aria-label="Read" />
                  ) : (
                    <Check size={13} aria-label="Sent" />
                  ))}
              </>
            )}
          </p>
        )}
      </article>
      {failed && (
        <div
          role="alert"
          className="mt-1 flex max-w-[85%] flex-wrap items-center justify-end gap-x-3 gap-y-1 text-xs text-error"
        >
          <span className="flex items-center gap-1">
            <AlertCircle size={13} className="shrink-0" />
            Not delivered. {message.error}
          </span>
          <button
            type="button"
            onClick={onRetry}
            className="font-semibold underline"
          >
            Try again
          </button>
          <button type="button" onClick={onDiscard} className="underline">
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

function Composer({
  quickReplies,
  onSend,
}: {
  quickReplies: string[];
  onSend: (text: string) => void;
}) {
  const [draft, setDraft] = useState('');
  const text = draft.trim();
  const nearLimit = draft.length > MAX_MESSAGE_LENGTH - 200;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text) return;
    onSend(text);
    setDraft('');
  }

  return (
    <div className="shrink-0 border-t border-base-content/10 p-3 sm:px-4">
      {quickReplies.length > 0 && (
        <div className="mb-2 flex gap-1.5 overflow-x-auto">
          {quickReplies.map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => setDraft(reply)}
              className="shrink-0 rounded-full border border-base-content/10 px-3 py-1 text-xs text-base-content/80 hover:border-primary/40 hover:bg-primary/10"
            >
              {reply}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={submit}
        className="flex items-center gap-2 rounded-lg border border-base-content/15 p-1.5 focus-within:border-primary"
      >
        <input
          value={draft}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Write a message…"
          aria-label="Write a message"
          className="h-9 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none"
        />
        <button
          type="submit"
          disabled={!text}
          aria-label="Send message"
          className="btn btn-primary btn-sm size-9 rounded-lg p-0"
        >
          <Send size={15} />
        </button>
      </form>
      {nearLimit && (
        <p className="mt-1 text-right text-[11px] text-base-content/60">
          {draft.length} / {MAX_MESSAGE_LENGTH}
        </p>
      )}
    </div>
  );
}
