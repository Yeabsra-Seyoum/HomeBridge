'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X, Calendar, Clock, Check } from 'lucide-react';
import { useToast } from '@/components/Blocks/ToastNotification';
import { useAuthContext } from '@/providers/AuthProvider';
import {
  sendMessage,
  startConversationWithAgent,
} from '@/features/messages/api/actions';

interface BookViewingModalProps {
  listingTitle: string;
  listingId: string;
  agentId?: string;
  onClose: () => void;
}

const TIME_SLOTS = [
  '9:00 AM', '10:00 AM', '11:00 AM',
  '1:00 PM',  '2:00 PM',  '3:00 PM',  '4:00 PM',
];

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

const AVAILABLE_DAYS = Array.from({ length: 7 }, (_, i) => ({
  label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : daysFromNow(i),
  value: daysFromNow(i),
}));

export function BookViewingModal({
  listingTitle,
  listingId,
  agentId,
  onClose,
}: BookViewingModalProps) {
  const [day,  setDay]  = useState(AVAILABLE_DAYS[1].value);
  const [time, setTime] = useState(TIME_SLOTS[1]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  const router = useRouter();
  const { status } = useAuthContext();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Guests are redirected to login; ListingDetailClient already does this
    // before the modal opens, but guard here too in case the modal is used
    // standalone or the auth state changes while it is open.
    if (status !== 'authed') {
      showToast('Sign in to book a viewing.', 'info', 3500);
      onClose();
      router.push(`/login?next=/listings/${listingId}`);
      return;
    }
    setLoading(true);
    // Viewing requests are delivered as a chat message to the listing's
    // agent; there is no dedicated viewing endpoint yet.
    if (!agentId) {
      showToast('This listing has no agent to message yet.', 'error');
      setLoading(false);
      return;
    }
    const conversation = await startConversationWithAgent(agentId, listingId);
    if (!conversation.ok) {
      showToast(conversation.message, 'error');
      setLoading(false);
      return;
    }
    const body = `Viewing request: ${day} at ${time} for "${listingTitle}".${note.trim() ? ` Note: ${note.trim()}` : ''}`;
    const sent = await sendMessage(conversation.conversationId, body);
    setLoading(false);
    if (!sent.ok) {
      showToast(sent.message, 'error');
      return;
    }
    showToast(`Viewing request sent for ${day} at ${time}.`, 'success', 4000);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal
      aria-labelledby="bv-title"
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center"
    >
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden />
      <div className="relative z-10 w-full max-w-[460px] rounded-t-2xl border border-base-content/10 bg-base-100 p-6 pb-8 sm:rounded-2xl">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 id="bv-title" className="font-bold text-base-content">Book a viewing</h2>
            <p className="mt-0.5 text-sm text-base-content/55 leading-snug">{listingTitle}</p>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-sm rounded-full" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Day picker */}
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-base-content/50">
              <Calendar size={13} /> Choose a day
            </label>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_DAYS.map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setDay(value)}
                  aria-pressed={day === value}
                  className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                    day === value
                      ? 'border-primary bg-primary/10 font-semibold text-primary'
                      : 'border-base-content/15 hover:border-primary/40'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Time slot picker */}
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-base-content/50">
              <Clock size={13} /> Time slot
            </label>
            <div className="flex flex-wrap gap-2">
              {TIME_SLOTS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTime(t)}
                  aria-pressed={time === t}
                  className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                    time === t
                      ? 'border-primary bg-primary/10 font-semibold text-primary'
                      : 'border-base-content/15 hover:border-primary/40'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Optional note */}
          <div>
            <label htmlFor="bv-note" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-base-content/50">
              Note (optional)
            </label>
            <textarea
              id="bv-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="e.g. I'd like to see the parking area"
              className="w-full rounded-lg border border-base-content/15 bg-base-100 px-3 py-2 text-sm text-base-content placeholder:text-base-content/35 focus:border-primary focus:outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-block rounded-xl text-sm font-semibold"
          >
            {loading ? (
              <span className="loading loading-spinner loading-sm" />
            ) : (
              <><Check size={15} /> Confirm booking</>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
