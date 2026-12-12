'use client';

import { useSyncExternalStore } from 'react';
import { INITIAL_COMPANY_SNAPSHOT } from '../data/demo-company';
import type {
  CompanyListing,
  CompanyProfile,
  CompanyStoreSnapshot,
  VerificationState,
} from '../types/company';

const STORAGE_KEY = 'homebridge:company-workspace:v1';
const CHANGE_EVENT = 'homebridge:company-change';

let cachedRaw: string | null = null;
let cachedSnapshot: CompanyStoreSnapshot = INITIAL_COMPANY_SNAPSHOT;

function readSnapshot(): CompanyStoreSnapshot {
  if (typeof window === 'undefined') return INITIAL_COMPANY_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedSnapshot = INITIAL_COMPANY_SNAPSHOT;
      return cachedSnapshot;
    }
    if (raw === cachedRaw) return cachedSnapshot;
    const parsed = JSON.parse(raw) as Partial<CompanyStoreSnapshot>;
    if (
      parsed &&
      parsed.profile &&
      Array.isArray(parsed.agents) &&
      Array.isArray(parsed.listings)
    ) {
      cachedRaw = raw;
      cachedSnapshot = {
        profile: parsed.profile,
        agents: parsed.agents,
        listings: parsed.listings,
      };
      return cachedSnapshot;
    }
  } catch {
    // Fallback to initial seeded snapshot if storage is unavailable or corrupted.
  }
  return INITIAL_COMPANY_SNAPSHOT;
}

function writeSnapshot(next: CompanyStoreSnapshot) {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedSnapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Keep in-memory snapshot updated even when storage quota fails.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

export function useCompanyStore(): CompanyStoreSnapshot {
  return useSyncExternalStore(
    subscribe,
    readSnapshot,
    () => INITIAL_COMPANY_SNAPSHOT,
  );
}

/** FR-009: Approve a Pending agent belonging to this company. */
export function approveCompanyAgent(agentId: string): boolean {
  const current = readSnapshot();
  const target = current.agents.find((agent) => agent.id === agentId);
  if (!target || target.verificationState !== 'PENDING') return false;

  const decidedAt = new Date().toISOString();
  writeSnapshot({
    ...current,
    agents: current.agents.map((agent) =>
      agent.id === agentId
        ? {
            ...agent,
            verificationState: 'APPROVED',
            decisionReason: undefined,
            decidedAt,
          }
        : agent,
    ),
  });
  return true;
}

/** FR-009: Reject a Pending agent with a mandatory reason. */
export function rejectCompanyAgent(agentId: string, reason: string): boolean {
  const cleanReason = reason.trim();
  if (!cleanReason) return false;

  const current = readSnapshot();
  const target = current.agents.find((agent) => agent.id === agentId);
  if (!target || target.verificationState !== 'PENDING') return false;

  const decidedAt = new Date().toISOString();
  writeSnapshot({
    ...current,
    agents: current.agents.map((agent) =>
      agent.id === agentId
        ? {
            ...agent,
            verificationState: 'REJECTED',
            decisionReason: cleanReason,
            decidedAt,
          }
        : agent,
    ),
  });
  return true;
}

/** Update editable company business and contact fields. */
export function updateCompanyContactDetails(
  patch: Pick<CompanyProfile, 'address' | 'contactEmail' | 'contactPhone'>,
) {
  const current = readSnapshot();
  writeSnapshot({
    ...current,
    profile: {
      ...current.profile,
      address: patch.address.trim(),
      contactEmail: patch.contactEmail.trim(),
      contactPhone: patch.contactPhone.trim(),
    },
  });
}

/** FR-006: Record a newly submitted company registration in Pending state. */
export function submitCompanyRegistration(input: {
  legalName: string;
  registrationNumber: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  proofDocumentName: string;
  proofDocumentSize: string;
}) {
  const current = readSnapshot();
  writeSnapshot({
    ...current,
    profile: {
      ...current.profile,
      legalName: input.legalName.trim(),
      registrationNumber: input.registrationNumber.trim().toUpperCase(),
      address: input.address.trim(),
      contactEmail: input.contactEmail.trim(),
      contactPhone: input.contactPhone.trim(),
      proofDocumentName: input.proofDocumentName,
      proofDocumentSize: input.proofDocumentSize,
      verificationState: 'PENDING',
      decisionReason: undefined,
      submittedAt: new Date().toISOString(),
      decidedAt: undefined,
    },
  });
}

/** Helper for previewing Pending / Rejected / Approved verification states. */
export function setCompanyVerificationState(
  state: VerificationState,
  reason?: string,
) {
  const current = readSnapshot();
  writeSnapshot({
    ...current,
    profile: {
      ...current.profile,
      verificationState: state,
      decisionReason:
        state === 'REJECTED'
          ? (reason ??
            current.profile.decisionReason ??
            'The uploaded trade license scan is illegible and missing the Ministry of Trade stamp. Please ensure all registration details and official stamps are clearly visible.')
          : undefined,
      decidedAt: state === 'PENDING' ? undefined : new Date().toISOString(),
    },
  });
}

/** Update editable fields of a company listing; price/m² stays derived. */
export function updateCompanyListing(
  listingId: string,
  patch: Pick<
    CompanyListing,
    | 'title'
    | 'neighborhood'
    | 'totalPrice'
    | 'sizeM2'
    | 'finishingLevel'
    | 'paymentTerms'
  >,
): boolean {
  const current = readSnapshot();
  if (!current.listings.some((item) => item.id === listingId)) return false;

  const updatedAt = new Date().toISOString();
  writeSnapshot({
    ...current,
    listings: current.listings.map((item) =>
      item.id === listingId
        ? {
            ...item,
            title: patch.title.trim(),
            neighborhood: patch.neighborhood.trim(),
            totalPrice: patch.totalPrice,
            sizeM2: patch.sizeM2,
            finishingLevel: patch.finishingLevel,
            paymentTerms: patch.paymentTerms.trim(),
            updatedAt,
          }
        : item,
    ),
  });
  return true;
}

/** Remove a company listing from the workspace store. */
export function deleteCompanyListing(listingId: string): boolean {
  const current = readSnapshot();
  const nextListings = current.listings.filter((item) => item.id !== listingId);
  if (nextListings.length === current.listings.length) return false;

  writeSnapshot({
    ...current,
    listings: nextListings,
  });
  return true;
}
