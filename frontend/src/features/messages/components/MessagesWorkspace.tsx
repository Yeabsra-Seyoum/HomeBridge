'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft, BadgeCheck, CalendarDays, Check, CheckCheck, FileSignature, MoreHorizontal,
  MessageCircle, MessagesSquare, Paperclip, Phone, Send, SlidersHorizontal, WifiOff,
} from 'lucide-react';
import { AppButton } from '@/components/Blocks/Button/AppButton';
import { AppAvatar } from '@/components/Blocks/Avatar';
import { AppEmptyState } from '@/components/Blocks/EmptyState';
import { AppInput } from '@/components/Blocks/Input/AppInput';
import { AppBadge } from '@/components/Blocks/Badge';
import { AppStatusTimeline, type StatusTimelineStep } from '@/components/Blocks/StatusTimeline';
import type { ContractSummary } from '@/features/contracts/types/contract';
import { getContractTimeline, getContractView } from '@/features/contracts/utils/contract-view';
import { formatMoney } from '@/lib/format';

const PROPERTY_IMAGE = 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=900&q=80&auto=format&fit=crop';
const SELECTED_CONVERSATION_KEY = 'homebridge.messages.selectedConversation';
const EMPTY_MESSAGES_BY_CONVERSATION: Record<string, ChatMessage[]> = {};
type InboxFilter = 'All' | 'Unread 2' | 'Archived';
export type MessageConversation = { id: string; name: string; initials: string; color: string; online: boolean; property: string; location: string; preview: string; time: string; unread?: boolean; archived?: boolean };
type InboxItem = MessageConversation;
export type ChatMessage = { id: string | number; sender: 'buyer' | 'agent'; text: string; time: string };
const PREVIEW_CONVERSATIONS: MessageConversation[] = [
  { id: 'dawit', name: 'Dawit Bekele', initials: 'DB', color: 'bg-success', online: true, property: 'Modern 3-Bedroom Apartment', location: 'Bole, Bole Atlas', preview: 'Contract sent · Review & sign', time: '14:05', unread: true },
  { id: 'meron', name: 'Meron Alemu', initials: 'MA', color: 'bg-warning', online: true, property: 'Studio', location: 'Kazanchis', preview: 'Sure, the studio is still free', time: '11:30', unread: true },
  { id: 'yonas', name: 'Yonas Girma', initials: 'YG', color: 'bg-secondary', online: false, property: 'Villa', location: 'CMC', preview: 'Thanks for visiting!', time: 'Mon' },
  { id: 'hana', name: 'Hana Tadesse', initials: 'HT', color: 'bg-error', online: false, property: '2-Bed', location: 'Sarbet', preview: 'You: What about parking?', time: 'Sun' },
  { id: 'bereket', name: 'Bereket Kassa', initials: 'BK', color: 'bg-info', online: false, property: 'Condo', location: 'Ayat', preview: 'The price includes...', time: '2 Dec', archived: true },
];
const PREVIEW_MESSAGES: ChatMessage[] = [
  { id: 1, sender: 'buyer', text: 'Hi Dawit! Is the Bole apartment still available? Can I visit this weekend?', time: '09:12' },
  { id: 2, sender: 'agent', text: "Hello Selam, yes it is. I've sent you a viewing slot for Saturday.", time: '09:20' },
  { id: 3, sender: 'agent', text: "Great meeting you today. As agreed, I've prepared the contract below.", time: '14:05' },
];
const QUICK_REPLIES = ['Is the price negotiable?', 'Can I see more photos?', 'Book another viewing'];
const DEAL_STEPS = ['Message sent', 'Viewing completed', 'Contract signed', 'Deposit paid', 'Keys handed over'];

export default function MessagesWorkspace({
  contract = null,
  conversations: conversationData = PREVIEW_CONVERSATIONS,
  messagesByConversation = EMPTY_MESSAGES_BY_CONVERSATION,
  initialConversationId = null,
  online = true,
  loadMessages,
  onSend,
}: {
  contract?: ContractSummary | null;
  conversations?: MessageConversation[];
  messagesByConversation?: Record<string, ChatMessage[]>;
  initialConversationId?: string | null;
  online?: boolean;
  // Server-backed extensions: fetching another thread and persisting a send.
  loadMessages?: (conversationId: string) => Promise<ChatMessage[]>;
  onSend?: (conversationId: string, text: string) => Promise<{ ok: boolean; message?: string }>;
} = {}) {
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId);
  const [filter, setFilter] = useState<InboxFilter>('All');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [viewingAccepted, setViewingAccepted] = useState(false);
  const selected = conversationData.find((item) => item.id === selectedId) ?? null;
  useEffect(() => {
    const savedId = initialConversationId ?? window.sessionStorage.getItem(SELECTED_CONVERSATION_KEY);
    const savedConversation = conversationData.find((item) => item.id === savedId);
    if (!savedConversation) return;
    setSelectedId(savedConversation.id);
    setMessages(messagesByConversation[savedConversation.id] ?? (savedConversation.id === 'dawit' ? PREVIEW_MESSAGES : []));
    window.sessionStorage.setItem(SELECTED_CONVERSATION_KEY, savedConversation.id);
  }, [conversationData, initialConversationId, messagesByConversation]);
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 767px)');
    const syncMobileChatLayout = () => {
      document.body.classList.toggle('mobile-chat-open', Boolean(selected) && mobile.matches);
    };
    syncMobileChatLayout();
    mobile.addEventListener('change', syncMobileChatLayout);
    return () => {
      mobile.removeEventListener('change', syncMobileChatLayout);
      document.body.classList.remove('mobile-chat-open');
    };
  }, [selected]);
  const conversations = useMemo(() => conversationData.filter((item) => {
    const matchesFilter = filter === 'All' || (filter === 'Unread 2' ? item.unread : item.archived);
    return matchesFilter && `${item.name} ${item.property} ${item.location}`.toLowerCase().includes(search.toLowerCase());
  }), [conversationData, filter, search]);

  function selectConversation(item: InboxItem) {
    setSelectedId(item.id);
    window.sessionStorage.setItem(SELECTED_CONVERSATION_KEY, item.id);
    const cached = messagesByConversation[item.id];
    if (cached) {
      setMessages(cached);
      return;
    }
    setMessages([]);
    if (loadMessages) {
      void loadMessages(item.id).then((loaded) => setMessages(loaded));
    }
  }
  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = draft.trim();
    if (!value || !selected) return;
    const time = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date());
    setMessages((current) => [...current, { id: Date.now(), sender: 'buyer', text: value, time }]);
    setDraft('');
    if (onSend) {
      void onSend(selected.id, value).then((result) => {
        if (!result?.ok) window.dispatchEvent(new CustomEvent('homebridge:chat-send-failed', { detail: result?.message }));
      });
    }
  }

  return <main className={`mx-auto min-h-[calc(100vh-5rem)] w-full max-w-[1500px] px-3 pb-3 pt-0 sm:px-5 sm:pb-5 sm:pt-1 max-[767px]:px-0 max-[767px]:pb-0 ${selected ? 'max-[767px]:fixed max-[767px]:inset-0 max-[767px]:z-[60] max-[767px]:h-[100dvh] max-[767px]:min-h-0 max-[767px]:w-full max-[767px]:max-w-none max-[767px]:bg-base-100' : 'max-[767px]:h-[calc(100dvh-146px)] max-[767px]:min-h-[440px]'}`}>
    <div className="grid min-h-[680px] overflow-hidden rounded-2xl border border-base-content/10 bg-base-100 shadow-sm lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_230px] max-[767px]:h-full max-[767px]:min-h-0 max-[767px]:grid-cols-1 max-[767px]:rounded-none max-[767px]:border-x-0 max-[767px]:shadow-none">
      <InboxPanel className={selected ? 'max-[767px]:hidden' : ''} items={conversations} selectedId={selectedId ?? ''} filter={filter} search={search} onFilter={setFilter} onSearch={setSearch} onSelect={selectConversation} empty={conversationData.length === 0} />
      {conversationData.length === 0 ? <section className="flex min-h-[640px] items-center justify-center border-t border-base-content/10 lg:border-l lg:border-t-0 xl:col-span-2 max-[767px]:hidden"><AppEmptyState icon={<MessageCircle size={22} />} title="No messages yet" description="When you message an agent from a listing, the conversation appears here." action={<AppButton href="/listings" variant="primary" size="sm">Explore homes</AppButton>} className="w-full" /></section>
        : !selected ? <section className="flex min-h-[640px] items-center justify-center border-t border-base-content/10 lg:border-l lg:border-t-0 xl:col-span-2 max-[767px]:hidden"><AppEmptyState icon={<MessagesSquare size={22} />} title="Select a conversation" description="Pick a conversation on the left to read and reply." className="w-full" /></section>
          : <>
            <section aria-label={`Conversation with ${selected.name}`} className="flex min-h-[640px] min-w-0 flex-col border-t border-base-content/10 lg:border-l lg:border-t-0 max-[767px]:h-full max-[767px]:min-h-0 max-[767px]:border-t-0">
              <ConversationHeader item={selected} onBack={() => setSelectedId(null)} />
              {!online && <div role="status" className="flex items-center gap-2 border-b border-warning/30 bg-warning/10 px-4 py-2 text-[10px] text-warning"><WifiOff size={13} />Reconnecting… messages you send will go out when you&apos;re back online.</div>}
              <div className="flex-1 space-y-3 overflow-y-auto bg-base-200/60 px-4 py-4 sm:px-5">
                <div className="mx-auto mb-3 w-fit rounded-md bg-base-200 px-2 py-1 text-[10px] font-medium text-base-content/60">Today</div>
                <PropertyContextCard title={selected.property} />
                {messages.map((message) => <MessageBubble key={message.id} message={message} />)}
                {selected.id === 'dawit' && <>
                  <ViewingRequest accepted={viewingAccepted} onAccept={() => setViewingAccepted(true)} onSuggest={() => setDraft('Could we find another time for the viewing?')} />
                  {contract && <ContractMessage contract={contract} />}
                </>}
              </div>
              <Composer value={draft} onChange={setDraft} onSend={sendMessage} />
            </section>
            <DealProgressPanel item={selected} contract={selected.id === 'dawit' ? contract : null} className="border-t border-base-content/10 lg:col-span-2 xl:col-span-1 xl:border-l xl:border-t-0 max-[767px]:hidden" />
          </>}
    </div>
  </main>;
}

function InboxPanel({ items, selectedId, filter, search, onFilter, onSearch, onSelect, empty, className = '' }: {
  items: InboxItem[]; selectedId: string; filter: InboxFilter; search: string;
  empty: boolean;
  className?: string;
  onFilter: (filter: InboxFilter) => void; onSearch: (search: string) => void; onSelect: (item: InboxItem) => void;
}) {
  const filters: InboxFilter[] = ['All', 'Unread 2', 'Archived'];
  return <aside className={`flex min-h-0 min-w-0 flex-col border-b border-base-content/10 bg-base-100 lg:border-b-0 ${className}`}>
    <div className="border-b border-base-content/5 p-4"><h1 className="text-sm font-bold text-base-content">Messages</h1>
      <div className="relative mt-2"><AppInput block size="sm" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search conversations" aria-label="Search conversations" className="!pl-8" /><SlidersHorizontal size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-base-content/50" /></div>
      <div className="mt-2.5 flex gap-1.5">{filters.map((item) => <button key={item} type="button" onClick={() => onFilter(item)} aria-pressed={filter === item} className={`rounded-full border px-2.5 py-1 text-[10px] font-medium transition ${filter === item ? 'border-primary bg-primary/10 text-primary' : 'border-base-content/10 text-base-content/70 hover:bg-base-200'}`}>{item}</button>)}</div>
    </div>
    <nav aria-label="Conversations" className="max-h-[360px] flex-1 overflow-y-auto lg:max-h-[calc(100vh-190px)] max-[767px]:max-h-none">
      {items.map((item) => <button key={item.id} type="button" onClick={() => onSelect(item)} className={`flex w-full gap-2.5 border-b border-base-content/5 px-3 py-3 text-left transition ${selectedId === item.id ? 'border-l-2 border-l-primary bg-primary/5' : 'border-l-2 border-l-transparent hover:bg-base-200'}`}>
        <AppAvatar name={item.name} initials={item.initials} online={item.online} size="sm" className={item.color} />
        <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-1"><span className={`truncate text-[11px] ${item.unread ? 'font-bold text-base-content' : 'font-semibold text-base-content/90'}`}>{item.name}</span><span className="shrink-0 text-[9px] text-base-content/50">{item.time}</span></span>
          <span className="block truncate text-[9px] text-base-content/60">{item.property} · {item.location}</span><span className="mt-0.5 block truncate text-[10px] text-base-content/70">{item.preview}</span></span>
        {item.unread && <span aria-label="Unread" className="mt-7 size-1.5 shrink-0 rounded-full bg-primary" />}
      </button>)}
      {items.length === 0 && !empty && <p className="p-5 text-center text-xs text-base-content/60">No conversations found.</p>}
      {items.length === 0 && empty && <div className="hidden min-h-[280px] place-items-center p-6 max-[767px]:grid"><AppEmptyState icon={<MessageCircle size={22} />} title="No messages yet" description="When you message an agent from a listing, the conversation appears here." action={<AppButton href="/listings" variant="primary" size="sm">Explore homes</AppButton>} /></div>}
    </nav>
  </aside>;
}

function ConversationHeader({ item, onBack }: { item: InboxItem; onBack: () => void }) {
  return <header className="flex h-[54px] shrink-0 items-center justify-between border-b border-base-content/10 bg-base-100 px-3.5 sm:px-4">
    <button type="button" aria-label="Back to conversations" onClick={onBack} className="mr-1 grid size-8 shrink-0 place-items-center rounded-full text-base-content hover:bg-base-200 md:hidden"><ArrowLeft size={18} /></button>
    <div className="flex min-w-0 items-center gap-2.5"><AppAvatar name={item.name} initials={item.initials} online={item.online} size="sm" className={item.color} /><div className="min-w-0"><p className="flex items-center gap-1 truncate text-[11px] font-bold text-base-content">{item.name}<BadgeCheck size={12} className="shrink-0 text-primary" /></p><p className={`flex items-center gap-1 text-[9px] ${item.online ? 'text-success' : 'text-base-content/50'}`}>{item.online ? 'Online' : 'Offline'} · Addis Homes</p></div></div>
    <div className="flex gap-1.5"><button type="button" aria-label="Call" className="grid size-7 place-items-center rounded-full border border-base-content/10 text-base-content/70 hover:bg-base-200"><Phone size={13} /></button><button type="button" aria-label="More conversation options" className="grid size-7 place-items-center rounded-full border border-base-content/10 text-base-content/70 hover:bg-base-200"><MoreHorizontal size={15} /></button></div>
  </header>;
}

function PropertyContextCard({ title }: { title: string }) {
  return <article className="mx-auto flex w-fit max-w-full items-center gap-2 rounded-lg border border-base-content/10 bg-base-100 p-1.5 pr-3 shadow-sm"><div className="relative size-7 overflow-hidden rounded-md bg-base-200"><Image src={PROPERTY_IMAGE} alt="" fill sizes="28px" unoptimized className="object-cover" /></div><p className="truncate text-[10px] text-base-content/80">About <strong className="font-semibold text-base-content">{title}</strong></p></article>;
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const buyer = message.sender === 'buyer';
  return <div className={`flex ${buyer ? 'justify-end' : 'justify-start'}`}><article className={`max-w-[88%] rounded-xl px-3 py-2 ${buyer ? 'rounded-br-sm bg-primary text-primary-content' : 'rounded-bl-sm border border-base-content/10 bg-base-100 text-base-content/90'}`}><p className="text-[11px] leading-[1.55]">{message.text}</p><p className={`mt-1 flex items-center justify-end gap-1 text-[8px] ${buyer ? 'text-primary-content/80' : 'text-base-content/50'}`}>{message.time}{buyer && <CheckCheck size={10} />}</p></article></div>;
}

function ViewingRequest({ accepted, onAccept, onSuggest }: { accepted: boolean; onAccept: () => void; onSuggest: () => void }) {
  return <article className="w-fit max-w-[92%] rounded-xl border-l-2 border-primary bg-base-100 p-3 shadow-sm ring-1 ring-base-content/10">
    <p className="flex items-center gap-1.5 text-[10px] font-semibold text-primary"><CalendarDays size={12} />Viewing request</p>
    <p className="mt-1 text-[11px] font-bold text-base-content">Saturday, 6 Dec · 10:00</p><p className="text-[9px] text-base-content/60">Bole Atlas, Building B, 7th floor</p>
    {accepted ? <span className="mt-1.5 inline-flex items-center gap-1 rounded bg-success/10 px-2 py-1 text-[9px] font-semibold text-success"><Check size={10} />Accepted</span> : <div className="mt-2 flex gap-1.5"><AppButton size="sm" variant="primary" className="!h-7 !min-h-0 !px-2 text-[9px]" onClick={onAccept}>Accept</AppButton><AppButton size="sm" variant="secondary" className="!h-7 !min-h-0 !px-2 text-[9px]" onClick={onSuggest}>Suggest a time</AppButton></div>}
  </article>;
}

function ContractMessage({ contract }: { contract: ContractSummary }) {
  return <article className="w-fit max-w-[92%] rounded-xl border-l-2 border-warning bg-base-100 p-3 shadow-sm ring-1 ring-base-content/10">
    <p className="flex items-center gap-1.5 text-[10px] font-semibold text-warning"><FileSignature size={12} />Contract · {contract.state === 'AWAITING_SIGNATURES' && !contract.buyerHasSigned ? 'awaiting your signature' : contract.state === 'DRAFT' ? 'being prepared' : 'ready to view'}</p>
    <p className="mt-1 text-[11px] font-bold text-base-content">Sale price {formatMoney(contract.agreedPrice, contract.currency)}</p>
    <Link href={`/contracts/${contract.id}`} className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-1.5 text-[10px] font-semibold text-primary hover:bg-primary/15"><FileSignature size={12} />Review &amp; sign</Link>
  </article>;
}

function Composer({ value, onChange, onSend }: { value: string; onChange: (value: string) => void; onSend: (event: FormEvent<HTMLFormElement>) => void }) {
  return <div className="shrink-0 border-t border-base-content/10 bg-base-100 p-3 sm:px-4">
    <div className="mb-2 flex gap-1.5 overflow-x-auto">{QUICK_REPLIES.map((reply) => <button key={reply} type="button" onClick={() => onChange(reply)} className="shrink-0 rounded-full border border-base-content/10 px-2.5 py-1 text-[9px] text-base-content/80 hover:border-primary/40 hover:bg-primary/10">{reply}</button>)}</div>
    <form onSubmit={onSend} className="flex items-center gap-2 rounded-lg border border-base-content/15 bg-base-100 p-1.5 pl-2.5 focus-within:border-primary">
      <button type="button" aria-label="Attach a file" className="text-base-content/60 hover:text-primary"><Paperclip size={15} /></button>
      <AppInput variant="ghost" size="sm" value={value} onChange={(event) => onChange(event.target.value)} placeholder="Write a message…" aria-label="Write a message" className="!h-8 min-w-0 flex-1 !border-0 !outline-none !ring-0 !px-1 !shadow-none focus:!border-0 focus:!outline-none focus:!ring-0" />
      <AppButton variant="primary" size="sm" className="!h-7 !min-h-0 !w-7 !px-0" aria-label="Send message"><Send size={13} /></AppButton>
    </form>
  </div>;
}

function DealProgressPanel({ item, contract, className = '' }: { item: InboxItem; contract: ContractSummary | null; className?: string }) {
  const timeline = contract
    ? getContractTimeline(contract)
    : {
        steps: DEAL_STEPS.map((label): StatusTimelineStep => ({ label })),
        current: 2,
        cancelled: false,
      };
  const status = contract
    ? getContractView(contract)
    : { statusLabel: 'Viewing completed', tone: 'blue' as const };

  return <aside aria-label="Property and deal progress" className={`min-w-0 bg-base-100 p-3.5 ${className}`}>
    <div className="relative h-[105px] overflow-hidden rounded-xl bg-base-200"><Image src={PROPERTY_IMAGE} alt={`Photo of ${item.property}`} fill sizes="(max-width: 1280px) 100vw, 230px" unoptimized className="object-cover" /></div>
    <h2 className="mt-2 text-[11px] font-bold leading-snug text-base-content">{item.property}</h2><p className="text-[9px] text-base-content/60">{item.location}{contract ? ` · ${formatMoney(contract.agreedPrice, contract.currency)}` : ''}</p>
    <Link href="/listings" className="mt-2 flex h-7 items-center justify-center rounded-lg border border-base-content/15 text-[10px] font-semibold text-base-content/90 hover:bg-base-200">View listing</Link>
    <div className="my-3 border-t border-base-content/10" />
    <div className="mt-3 flex items-center justify-between gap-2">
      <h3 className="text-[10px] font-bold text-base-content">Deal progress</h3>
      <AppBadge tone={status.tone} size="sm">{status.statusLabel}</AppBadge>
    </div>
    <AppStatusTimeline
      steps={timeline.steps}
      current={timeline.current}
      cancelled={timeline.cancelled}
      orientation="vertical"
      aria-label="Deal progress timeline"
      className="mt-3"
    />
    {contract && <Link href={`/contracts/${contract.id}`} className="mt-2 flex min-h-8 items-center justify-center gap-1.5 rounded-lg bg-primary/10 px-2 text-[9px] font-semibold text-primary hover:bg-primary/15"><FileSignature size={12} />Open contract</Link>}
  </aside>;
}
