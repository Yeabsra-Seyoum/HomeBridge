'use client';

// Creates a listing (POST /listings) or edits a draft or rejected one
// (PATCH /listings/:id). Photos are uploaded first, then attached. The draft
// can go straight to review (POST /listings/:id/submit).
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppSelect } from '@/components/Blocks/Selector';
import { useToast } from '@/components/Blocks/ToastNotification';
import { Icon } from '@/components/ui/Icon';
import {
  addListingImage,
  createListing,
  removeListingImage,
  submitListingForReview,
  updateListing,
} from '@/features/listings/api/actions';
import { listingImageUrl } from '@/features/listings/api/mappers';
import {
  FINISHING_LEVELS,
  PROPERTY_TYPES,
} from '@/features/listings/types/options';
import type { BackendListing } from '@/types/backend';
import { uploadListingImages } from '@/features/media/api/actions';

// The backend's limits: 10 files per upload, 20 photos per listing.
const MAX_FILES = 10;
const MAX_PHOTOS = 20;

type Draft = {
  title: string;
  description: string;
  propertyType: string;
  city: string;
  subCity: string;
  areaOrAddress: string;
  bedrooms: string;
  bathrooms: string;
  sizeM2: string;
  totalPrice: string;
  paymentTerms: string;
  finishingLevel: string;
};

const EMPTY_DRAFT: Draft = {
  title: '',
  description: '',
  propertyType: 'APARTMENT',
  city: 'Addis Ababa',
  subCity: '',
  areaOrAddress: '',
  bedrooms: '2',
  bathrooms: '2',
  sizeM2: '',
  totalPrice: '',
  paymentTerms: '',
  finishingLevel: 'FULLY_FINISHED',
};

function toDraft(listing: BackendListing): Draft {
  return {
    title: listing.title,
    description: listing.description,
    propertyType: listing.propertyType,
    city: listing.city,
    subCity: listing.subCity ?? '',
    areaOrAddress: listing.areaOrAddress,
    bedrooms: String(listing.bedrooms),
    bathrooms: String(listing.bathrooms),
    sizeM2: String(listing.sizeM2),
    totalPrice: String(listing.totalPrice),
    paymentTerms: listing.paymentTerms,
    finishingLevel: listing.finishingLevel,
  };
}

/** Pass a listing to edit it; without one the form creates a new listing. */
export function AgentListingForm({ listing }: { listing?: BackendListing }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [draft, setDraft] = useState<Draft>(
    listing ? toDraft(listing) : EMPTY_DRAFT,
  );
  const [photos, setPhotos] = useState(listing?.images ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [saving, setSaving] = useState<'draft' | 'review' | 'photo' | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function chooseFiles(event: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(event.target.files ?? []);
    const room = Math.min(MAX_FILES, MAX_PHOTOS - photos.length);
    if (chosen.length > room) {
      showToast(`You can add at most ${room} photos now.`, 'warning');
    }
    setFiles(chosen.slice(0, room));
  }

  async function removePhoto(imageId: string) {
    if (!listing || saving) return;
    setSaving('photo');
    const result = await removeListingImage(listing.id, imageId);
    setSaving(null);
    if (result.ok) {
      setPhotos((all) => all.filter((photo) => photo.id !== imageId));
    } else {
      showToast(result.message, 'error');
    }
  }

  function validate(): boolean {
    const next: Partial<Record<keyof Draft, string>> = {};
    if (draft.title.trim().length < 6) {
      next.title = 'Enter a title of at least 6 characters.';
    }
    if (draft.description.trim().length < 20) {
      next.description = 'Describe the property in at least 20 characters.';
    }
    if (!draft.subCity.trim()) next.subCity = 'Enter the sub-city.';
    if (!draft.areaOrAddress.trim()) {
      next.areaOrAddress = 'Enter the area or address.';
    }
    if (!Number.isInteger(Number(draft.bedrooms)) || Number(draft.bedrooms) < 0) {
      next.bedrooms = 'Bedrooms must be 0 or more.';
    }
    if (
      !Number.isInteger(Number(draft.bathrooms)) ||
      Number(draft.bathrooms) < 0
    ) {
      next.bathrooms = 'Bathrooms must be 0 or more.';
    }
    if (!(Number(draft.sizeM2) > 0)) {
      next.sizeM2 = 'Enter the size in m².';
    }
    if (!(Number(draft.totalPrice) > 0)) {
      next.totalPrice = 'Enter the total price in ETB.';
    }
    if (draft.paymentTerms.trim().length < 3) {
      next.paymentTerms = 'Describe the payment terms.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  // Returns the saved listing's id, or null after showing what went wrong.
  async function save(): Promise<string | null> {
    let imageRefs: string[] = [];
    if (files.length > 0) {
      const upload = await uploadListingImages(files);
      if (!upload.ok) {
        showToast(upload.message, 'error');
        return null;
      }
      imageRefs = upload.images.map((image) => image.fileRef);
    }
    const fields = {
      title: draft.title.trim(),
      description: draft.description.trim(),
      propertyType: draft.propertyType,
      city: draft.city.trim() || 'Addis Ababa',
      subCity: draft.subCity.trim(),
      areaOrAddress: draft.areaOrAddress.trim(),
      bedrooms: Number(draft.bedrooms),
      bathrooms: Number(draft.bathrooms),
      sizeM2: Number(draft.sizeM2),
      totalPrice: Number(draft.totalPrice),
      paymentTerms: draft.paymentTerms.trim(),
      finishingLevel: draft.finishingLevel,
    };

    if (!listing) {
      const created = await createListing({
        ...fields,
        currency: 'ETB',
        images: imageRefs,
      });
      if (created.ok) return created.listing.id;
      showToast(created.message, 'error');
      return null;
    }

    const updated = await updateListing(listing.id, fields);
    if (!updated.ok) {
      showToast(updated.message, 'error');
      return null;
    }
    // One at a time, so the photos keep the order they were chosen in.
    for (const fileRef of imageRefs) {
      const added = await addListingImage(listing.id, fileRef);
      if (!added.ok) {
        showToast(added.message, 'error');
        // Load what was attached, so a second try adds nothing twice.
        setFiles([]);
        router.refresh();
        return null;
      }
    }
    return listing.id;
  }

  async function submit(mode: 'draft' | 'review') {
    if (saving || !validate()) return;
    if (mode === 'review' && photos.length + files.length === 0) {
      showToast('Add at least one photo before sending for review.', 'warning');
      return;
    }
    setSaving(mode);
    const savedId = await save();
    if (!savedId) {
      setSaving(null);
      return;
    }
    if (mode === 'review') {
      const sent = await submitListingForReview(savedId);
      if (!sent.ok) {
        // The changes are stored; only the submission failed. Going to the
        // list avoids creating the same draft again.
        showToast(`Saved as a draft, but not sent: ${sent.message}`, 'error');
        router.push('/agent/listings');
        router.refresh();
        return;
      }
    }
    showToast(
      mode === 'review'
        ? 'Listing sent for review.'
        : 'Draft saved. Send it for review when it is ready.',
      'success',
    );
    router.push('/agent/listings');
    router.refresh();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit('review');
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-[960px] gap-6">
      <div>
        <h1 className="text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight text-base-content">
          {listing ? 'Edit listing' : 'New listing'}
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Buyers see the listing only after an admin approves it.
        </p>
        {listing?.rejectionReason && (
          <p
            role="note"
            className="mt-3 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm"
          >
            <strong>Rejected:</strong> {listing.rejectionReason}
          </p>
        )}
      </div>

      <AppBox bordered radius="xl" padding={6} className="border-base-content/10 shadow-xs">
        <h2 className="text-base font-bold">Property details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <AppInput
              label="Title"
              block
              value={draft.title}
              onChange={(event) => update('title', event.target.value)}
              error={Boolean(errors.title)}
              errorMessage={errors.title}
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="listing-description"
              className="mb-1.5 block text-sm font-medium"
            >
              Description
            </label>
            <textarea
              id="listing-description"
              rows={5}
              maxLength={5000}
              value={draft.description}
              onChange={(event) => update('description', event.target.value)}
              aria-invalid={Boolean(errors.description) || undefined}
              aria-describedby={
                errors.description ? 'listing-description-error' : undefined
              }
              className={`textarea w-full rounded-lg ${errors.description ? 'textarea-error' : ''}`}
            />
            {errors.description && (
              <p
                id="listing-description-error"
                className="mt-1.5 text-xs text-error"
              >
                {errors.description}
              </p>
            )}
          </div>
          <AppSelect
            label="Property type"
            value={draft.propertyType}
            options={[...PROPERTY_TYPES]}
            onChange={(event) => update('propertyType', event.target.value)}
          />
          <AppSelect
            label="Finishing level"
            value={draft.finishingLevel}
            options={[...FINISHING_LEVELS]}
            onChange={(event) => update('finishingLevel', event.target.value)}
          />
          <AppInput
            label="City"
            block
            value={draft.city}
            onChange={(event) => update('city', event.target.value)}
          />
          <AppInput
            label="Sub-city"
            block
            value={draft.subCity}
            onChange={(event) => update('subCity', event.target.value)}
            error={Boolean(errors.subCity)}
            errorMessage={errors.subCity}
          />
          <div className="sm:col-span-2">
            <AppInput
              label="Area or address"
              block
              value={draft.areaOrAddress}
              onChange={(event) => update('areaOrAddress', event.target.value)}
              error={Boolean(errors.areaOrAddress)}
              errorMessage={errors.areaOrAddress}
            />
          </div>
          <AppInput
            label="Bedrooms"
            block
            type="number"
            value={draft.bedrooms}
            onChange={(event) => update('bedrooms', event.target.value)}
            error={Boolean(errors.bedrooms)}
            errorMessage={errors.bedrooms}
          />
          <AppInput
            label="Bathrooms"
            block
            type="number"
            value={draft.bathrooms}
            onChange={(event) => update('bathrooms', event.target.value)}
            error={Boolean(errors.bathrooms)}
            errorMessage={errors.bathrooms}
          />
          <AppInput
            label="Size (m²)"
            block
            type="number"
            value={draft.sizeM2}
            onChange={(event) => update('sizeM2', event.target.value)}
            error={Boolean(errors.sizeM2)}
            errorMessage={errors.sizeM2}
          />
          <AppInput
            label="Total price (ETB)"
            block
            type="number"
            value={draft.totalPrice}
            onChange={(event) => update('totalPrice', event.target.value)}
            error={Boolean(errors.totalPrice)}
            errorMessage={errors.totalPrice}
          />
          <div className="sm:col-span-2">
            <AppInput
              label="Payment terms"
              block
              value={draft.paymentTerms}
              onChange={(event) => update('paymentTerms', event.target.value)}
              error={Boolean(errors.paymentTerms)}
              errorMessage={errors.paymentTerms}
            />
          </div>
        </div>
      </AppBox>

      <AppBox bordered radius="xl" padding={6} className="border-base-content/10 shadow-xs">
        <h2 className="text-base font-bold">Photos</h2>
        <p className="mt-1 text-xs text-base-content/60">
          JPEG, PNG or WebP, up to 5 MB each. At most 10 photos at a
          time and 20 per listing.
        </p>
        {photos.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-3">
            {photos.map((photo, index) => {
              const src = listingImageUrl(photo.fileRef);
              return (
                <li key={photo.id} className="w-32">
                  <div className="relative h-24 overflow-hidden rounded-lg bg-base-200">
                    {src && (
                      <Image
                        src={src}
                        alt={`Photo ${index + 1}`}
                        fill
                        unoptimized
                        sizes="128px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={saving !== null}
                    onClick={() => void removePhoto(photo.id)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="mt-1 text-xs font-semibold text-error hover:underline"
                  >
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          aria-label="Choose listing photos"
          onChange={chooseFiles}
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <AppButton
            type="button"
            variant="secondary"
            onClick={() => fileInput.current?.click()}
          >
            <Icon name="upload" size={15} />
            Choose photos
          </AppButton>
          <span className="text-xs text-base-content/60">
            {files.length === 0
              ? 'No new photos selected'
              : `${files.length} photo${files.length !== 1 ? 's' : ''} selected`}
          </span>
        </div>
      </AppBox>

      <div className="flex flex-wrap justify-end gap-3">
        <AppButton
          type="button"
          variant="secondary"
          disabled={saving !== null}
          onClick={() => void submit('draft')}
        >
          {saving === 'draft' ? 'Saving…' : 'Save as draft'}
        </AppButton>
        <AppButton type="submit" variant="primary" disabled={saving !== null}>
          {saving === 'review' ? 'Sending…' : 'Save & send for review'}
        </AppButton>
      </div>
    </form>
  );
}
