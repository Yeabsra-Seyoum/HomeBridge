'use client';

import { useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { useToast } from '@/components/Blocks/ToastNotification';
import { rateRecommendation } from '../api/actions';

const OPTIONS = [
  { relevant: true, label: 'Relevant', Icon: ThumbsUp },
  { relevant: false, label: 'Not relevant', Icon: ThumbsDown },
];

// Measures how relevant recommendations are (FR-029). It does not change the
// ranking.
export default function RelevanceRating({
  listingId,
  title,
  initial,
}: {
  listingId: string;
  title: string;
  initial: boolean | null;
}) {
  const [rating, setRating] = useState(initial);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  async function rate(relevant: boolean) {
    if (saving || rating === relevant) return;
    const previous = rating;
    setRating(relevant);
    setSaving(true);
    const result = await rateRecommendation(listingId, relevant).catch(() => ({
      ok: false as const,
      message: 'Check your connection and try again.',
    }));
    setSaving(false);
    if (!result.ok) {
      setRating(previous);
      showToast(result.message, 'error');
    }
  }

  return (
    <div
      role="group"
      aria-label={`Is ${title} relevant to you?`}
      className="mt-2 flex flex-wrap gap-2"
    >
      {OPTIONS.map(({ relevant, label, Icon }) => (
        <button
          key={label}
          type="button"
          aria-pressed={rating === relevant}
          onClick={() => void rate(relevant)}
          className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
            rating === relevant
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-base-content/15 text-base-content/70 hover:border-primary/40 hover:text-primary'
          }`}
        >
          <Icon size={13} />
          {label}
        </button>
      ))}
    </div>
  );
}
