'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bed, Bath, Maximize2, MapPin, Phone,
  MessageCircle, Calendar, Share2, BadgeCheck, Hammer,
} from 'lucide-react';
import { PhotoMosaic } from './PhotoMosaic';
import { BookViewingModal } from './BookViewingModal';
import ListingCard from './ListingCard';
import {
  toggleComparedProperty,
  useIsCompared,
  useIsComparisonFull,
} from '@/lib/comparison-store';
import { useToast } from '@/components/Blocks/ToastNotification';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { startConversationWithAgent } from '@/features/messages/api/actions';
import { recordListingView } from '@/features/recommendations/lib/discovery-store';
import { recordView } from '../api/actions';
import type { ListingDetail } from '../types/listing';
import type { ListingCardData } from '../types/listing';
import { formatETB, formatPricePerSqm } from '../utils/format';

interface Props {
  listing: ListingDetail;
  similar: ListingCardData[];
}

const SECTION_TABS = ['Overview', 'Location', 'Payment terms'] as const;
type Tab = (typeof SECTION_TABS)[number];

export function ListingDetailClient({ listing, similar }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('Overview');
  const [bookingOpen, setBookingOpen] = useState(false);
  const compared       = useIsCompared(listing.id);
  const comparisonFull = useIsComparisonFull();
  const { showToast }  = useToast();
  const router = useRouter();
  const { status, user } = useAuth();
  const isBuyer = user?.role === 'BUYER';

  // One view per visit to the page, for logged-in buyers (FR-019). The ref
  // stops a re-run of the effect from recording the same visit twice.
  const viewRecorded = useRef(false);
  useEffect(() => recordListingView(listing.id), [listing.id]);
  useEffect(() => {
    if (!isBuyer || viewRecorded.current) return;
    viewRecorded.current = true;
    void recordView(listing.id).catch(() => {});
  }, [isBuyer, listing.id]);

  async function handleMessageAgent() {
    if (status !== 'authed') {
      router.push(`/login?next=/listings/${listing.id}`);
      return;
    }
    if (user?.role !== 'BUYER' || !listing.agentId) {
      showToast('Sign in as a buyer to message the listing agent.', 'info');
      return;
    }
    const result = await startConversationWithAgent(listing.agentId, listing.id);
    if (result.ok) {
      router.push(`/messages?c=${result.conversationId}`);
      return;
    }
    showToast(result.message, 'error');
  }

  function handleBookViewing() {
    if (status !== 'authed') {
      showToast('Sign in to book a viewing with the agent.', 'info', 3500);
      router.push(`/login?next=/listings/${listing.id}`);
      return;
    }
    setBookingOpen(true);
  }

  function handleShare() {
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => showToast('Link copied to clipboard!', 'success'))
      .catch(() => showToast('Could not copy link.', 'error'));
  }

  function handleCompare() {
    if (!compared && comparisonFull) {
      showToast('You can compare up to 4 homes at a time.', 'warning');
      return;
    }
    toggleComparedProperty(listing.id);
  }

  return (
    <>
      <div className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-8 max-[520px]:w-[calc(100%-20px)]">

        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-sm text-base-content/50">
          <Link href="/listings" className="hover:text-primary">Properties</Link>
          <span>/</span>
          <span className="text-base-content">{listing.address}</span>
        </nav>

        {/* Photo mosaic */}
        <PhotoMosaic images={listing.images} title={listing.title} />

        {/* Two-column layout: main content + sticky action card */}
        <div className="mt-8 flex gap-10">

          {/* ── Left: detail content ── */}
          <div className="min-w-0 flex-1">

            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-success/30 bg-success/10 px-2.5 py-1 text-[12px] font-semibold text-success">
                    <span className="flex items-center gap-1"><BadgeCheck size={12} />Verified</span>
                  </span>
                  <span className="text-sm text-base-content/50">{listing.propertyType} · {listing.address}, {listing.city}</span>
                </div>
                <h1 className="mt-2 text-[clamp(22px,3vw,32px)] font-extrabold leading-tight tracking-tight text-base-content">
                  {listing.title}
                </h1>
              </div>
              <button
                type="button"
                onClick={handleShare}
                className="btn btn-ghost btn-sm gap-1.5 rounded-lg border border-base-content/15"
              >
                <Share2 size={14} />
                Share
              </button>
            </div>

            {/* Price */}
            <div className="mt-4">
              <p className="text-[28px] font-extrabold tracking-tight text-base-content">
                {formatETB(listing.price)}
              </p>
              <p className="text-sm text-base-content/55">
                {listing.squareMeters} m² · {formatPricePerSqm(listing.pricePerSqm)}
              </p>
              {listing.paymentTerms && (
                <p className="mt-1 text-sm text-base-content/70">{listing.paymentTerms}</p>
              )}
            </div>

            {/* Key facts strip */}
            <div className="mt-5 flex flex-wrap gap-5 rounded-xl border border-base-content/10 bg-base-200/50 px-5 py-4">
              {[
                { icon: Bed,       label: `${listing.bedrooms} bed${listing.bedrooms !== 1 ? 's' : ''}` },
                { icon: Bath,      label: `${listing.bathrooms} bath${listing.bathrooms !== 1 ? 's' : ''}` },
                { icon: Maximize2, label: `${listing.squareMeters} m²` },
                { icon: Hammer,    label: listing.finishingLevel },
              ].map(({ icon: Ico, label }) => (
                <span key={label} className="flex items-center gap-2 text-sm font-medium text-base-content">
                  <Ico size={16} strokeWidth={1.75} className="text-primary" />
                  {label}
                </span>
              ))}
            </div>

            {/* Section tabs */}
            <div className="mt-8 flex border-b border-base-content/10">
              {SECTION_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2.5 text-sm font-medium transition-colors ${
                    activeTab === tab
                      ? 'border-b-2 border-primary text-primary'
                      : 'text-base-content/55 hover:text-base-content'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="mt-6">
              {activeTab === 'Overview' && (
                <p className="max-w-2xl leading-relaxed whitespace-pre-line text-base-content/70">
                  {listing.description}
                </p>
              )}
              {activeTab === 'Location' && (
                <div className="flex flex-col gap-3">
                  <p className="flex items-center gap-2 text-sm text-base-content/70">
                    <MapPin size={15} className="text-primary" />
                    {listing.address}, {listing.city} — approximate location shown
                  </p>
                  {/* Privacy circle placeholder — replace with real Leaflet map */}
                  <div className="flex h-56 items-center justify-center rounded-xl border border-base-content/10 bg-base-200 text-sm text-base-content/40">
                    Map (approximate · 500m radius) — confirm a viewing to see the exact address
                  </div>
                </div>
              )}
              {activeTab === 'Payment terms' && (
                <div className="flex flex-col gap-3 text-sm text-base-content/70">
                  <p>{listing.paymentTerms ?? 'Contact agent for payment terms.'}</p>
                  <p className="text-base-content/50">Payments are processed through HomeBridge&apos;s secure milestone tracking system.</p>
                </div>
              )}
            </div>

            {/* Agent / company card */}
            <div className="mt-10 flex items-center gap-4 rounded-xl border border-base-content/10 bg-base-100 p-5">
              <div className="grid size-12 shrink-0 place-items-center rounded-full border border-base-content/10 bg-base-200 text-[16px] font-bold text-base-content">
                {listing.agentName.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-base-content">{listing.agentName}</p>
                <p className="text-sm text-base-content/50">{listing.companyName}</p>
              </div>
              {listing.agentPhone && (
              <a
                href={`tel:${listing.agentPhone}`}
                className="ml-auto flex items-center gap-2 rounded-lg border border-base-content/15 px-3 py-2 text-sm font-medium hover:border-primary/40 hover:text-primary transition-colors"
              >
                <Phone size={14} />
                {listing.agentPhone}
              </a>
              )}
            </div>

            {/* Similar listings */}
            {similar.length > 0 && (
              <section className="mt-14">
                <h2 className="mb-5 text-[18px] font-bold text-base-content">Similar nearby homes</h2>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {similar.map((s) => <ListingCard key={s.id} listing={s} />)}
                </div>
              </section>
            )}
          </div>

          {/* ── Right: sticky action card ── */}
          <aside
            aria-label="Contact & booking"
            className="hidden shrink-0 lg:block"
            style={{ width: 300 }}
          >
            <div className="sticky flex flex-col gap-3 rounded-2xl border border-base-content/10 bg-base-100 p-6"
              style={{ top: 112 }}>
              <p className="text-[22px] font-extrabold text-base-content">
                {formatETB(listing.price)}
              </p>
              <p className="text-xs text-base-content/50">{formatPricePerSqm(listing.pricePerSqm)}</p>

              <button
                type="button"
                onClick={handleMessageAgent}
                className="btn btn-primary btn-block rounded-xl text-sm font-semibold"
              >
                <MessageCircle size={16} />
                Message agent
              </button>

              <button
                type="button"
                onClick={handleBookViewing}
                className="btn btn-block rounded-xl border border-base-content/15 bg-transparent text-sm font-semibold hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
              >
                <Calendar size={16} />
                Book a viewing
              </button>

              <button
                type="button"
                onClick={handleCompare}
                aria-pressed={compared}
                className={`btn btn-block rounded-xl border text-sm font-semibold transition-colors ${
                  compared
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-base-content/15 bg-transparent hover:border-primary/40 hover:text-primary'
                }`}
              >
                {compared ? '✓ Comparing' : '+ Compare'}
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile fixed bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-base-content/10 bg-base-100 px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={handleMessageAgent}
          className="btn btn-primary btn-sm flex-1 rounded-xl text-xs font-semibold"
        >
          <MessageCircle size={14} />
          Message
        </button>
        <button
          type="button"
          onClick={handleBookViewing}
          className="btn btn-sm flex-1 rounded-xl border border-base-content/15 text-xs font-semibold hover:border-primary/40 hover:text-primary"
        >
          <Calendar size={14} />
          Book viewing
        </button>
      </div>

      {/* Booking modal */}
      {bookingOpen && (
        <BookViewingModal
          listingTitle={listing.title}
          listingId={listing.id}
          agentId={listing.agentId}
          onClose={() => setBookingOpen(false)}
        />
      )}
    </>
  );
}
