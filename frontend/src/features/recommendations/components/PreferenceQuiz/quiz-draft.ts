'use client';

import { useEffect, useState } from 'react';
import {
  STORAGE_KEYS,
  readSession,
  removeSession,
  writeSession,
} from '@/features/auth/lib/browser-storage';
import type { OnboardingAnswers } from '../../api/onboarding';

export const EMPTY_ANSWERS: OnboardingAnswers = {
  areas: [],
  bedrooms: [],
  mustHaves: [],
};

function sanitize(value: OnboardingAnswers | null): OnboardingAnswers {
  if (!value || typeof value !== 'object') return EMPTY_ANSWERS;
  return {
    budgetId: typeof value.budgetId === 'string' ? value.budgetId : undefined,
    areas: Array.isArray(value.areas)
      ? value.areas.filter((item) => typeof item === 'string')
      : [],
    bedrooms: Array.isArray(value.bedrooms)
      ? value.bedrooms.filter((item) => [0, 1, 2, 3, 4].includes(item))
      : [],
    mustHaves: Array.isArray(value.mustHaves)
      ? value.mustHaves.filter((item) => typeof item === 'string')
      : [],
  };
}

export function readDraft(userId: string) {
  return sanitize(
    readSession<OnboardingAnswers>(STORAGE_KEYS.onboardingDraft(userId)),
  );
}

export function clearDraft(userId: string) {
  removeSession(STORAGE_KEYS.onboardingDraft(userId));
}

type DraftState = { owner?: string; answers: OnboardingAnswers };

// Quiz answers in this tab's sessionStorage, so a refresh mid-quiz restores
// them. Per user, and cleared when the quiz ends or on logout.
export function useQuizDraft(userId: string | undefined) {
  const [state, setState] = useState<DraftState>({ answers: EMPTY_ANSWERS });

  // Load the draft once the user is known (adjusting state during render,
  // instead of in an effect, avoids an extra empty render).
  if (userId && state.owner !== userId) {
    setState({ owner: userId, answers: readDraft(userId) });
  }

  const restored = Boolean(userId) && state.owner === userId;

  useEffect(() => {
    if (restored && state.owner) {
      writeSession(STORAGE_KEYS.onboardingDraft(state.owner), state.answers);
    }
  }, [restored, state]);

  const setAnswers = (
    update: (current: OnboardingAnswers) => OnboardingAnswers,
  ) =>
    setState((current) => ({ ...current, answers: update(current.answers) }));

  return { answers: state.answers, setAnswers, restored };
}
