'use client';

// Creates a listing through POST /listings, optionally uploading gallery
// images first (POST /media/upload-multiple) and sending the draft straight
// to review (POST /listings/:id/submit).
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { AppSelect } from '@/components/Blocks/Selector';
import { useToast } from '@/components/Blocks/ToastNotification';
import { Icon } from '@/components/ui/Icon';
import {
  createListing,
  submitListingForReview,
} from '@/features/listings/api/actions';
import { uploadListingImages } from '@/features/media/api/actions';

const PROPERTY_TYPES = [
  { value: 'APARTMENT', label: 'Apartment' },
  { value: 'VILLA', label: 'Villa' },
  { value: 'CONDOMINIUM', label: 'Condominium' },
  { value: 'TOWNHOUSE', label: 'Townhouse' },
  { value: 'PENTHOUSE', label: 'Penthouse' },
  { value: 'COMMERCIAL', label: 'Commercial' },
  { value: 'OTHER', label: 'Other' },
];
const FINISHING_LEVELS = [
  { value: 'RAW', label: 'Raw' },
  { value: 'SEMI_FINISHED', label: 'Semi-Finished' },
  { value: 'FULLY_FINISHED', label: 'Fully Finished' },
  { value: 'LUXURY', label: 'Luxury' },
];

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

export function AgentNewListingForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [saving, setSaving] = useState<'draft' | 'review' | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function chooseFiles(event: ChangeEvent<HTMLInputElement>) {
    setFiles(Array.from(event.target.files ?? []));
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

  async function submit(mode: 'draft' | 'review') {
    if (saving || !validate()) return;
    setSaving(mode);
    let imageRefs: string[] | undefined;
    if (files.length > 0) {
      const upload = await uploadListingImages(files);
      if (!upload.ok) {
        setSaving(null);
        showToast(upload.message, 'error');
        return;
      }
      imageRefs = upload.images.map((image) => image.fileRef);
    }
    const created = await createListing({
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
      currency: 'ETB',
      paymentTerms: draft.paymentTerms.trim(),
      finishingLevel: draft.finishingLevel,
      images: imageRefs,
    });
    if (!created.ok) {
      setSaving(null);
      showToast(created.message, 'error');
      return;
    }
    if (mode === 'review') {
      const sent = await submitListingForReview(created.listing.id);
      if (!sent.ok) {
        setSaving(null);
        showToast(sent.message, 'error');
        return;
      }
    }
    setSaving(null);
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
          New listing
        </h1>
        <p className="mt-1 text-sm text-base-content/60">
          Buyers see the listing only after an admin approves it.
        </p>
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
            <AppInput
              label="Description"
              block
              value={draft.description}
              onChange={(event) => update('description', event.target.value)}
              error={Boolean(errors.description)}
              errorMessage={errors.description}
            />
          </div>
          <AppSelect
            label="Property type"
            value={draft.propertyType}
            options={PROPERTY_TYPES}
            onChange={(event) => update('propertyType', event.target.value)}
          />
          <AppSelect
            label="Finishing level"
            value={draft.finishingLevel}
            options={FINISHING_LEVELS}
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
          JPEG, PNG or WebP, up to 5 MB each, at most 10 images.
        </p>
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
              ? 'No photos selected'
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
