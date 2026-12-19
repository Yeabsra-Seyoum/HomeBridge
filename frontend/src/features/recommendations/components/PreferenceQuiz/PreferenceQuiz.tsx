'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AuthLogo } from '@/features/auth/components/AuthLogo';
import { FormBanner } from '@/features/auth/components/FormBanner';
import { completeOnboarding } from '@/features/auth/actions/auth';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useApiClient } from '@/providers/AuthProvider';
import { setPreferences } from '../../lib/preferences-store';
import {
  getListingCount,
  getOnboardingOptions,
  savePreferences,
  toPreferences,
  type ListingCount,
  type OnboardingOptions,
} from '../../api/onboarding';
import { AreasStep } from './AreasStep';
import { BudgetStep } from './BudgetStep';
import { HomeStep } from './HomeStep';
import { formatHomes } from './format';
import { clearDraft, useQuizDraft } from './quiz-draft';

const TOTAL_STEPS = 3;

const STEP_COPY = [
  {
    eyebrow: 'Personalise your feed',
    title: "What's your budget?",
    intro:
      "We'll only show homes for sale that fit. You can change this any time in Settings.",
  },
  {
    eyebrow: 'Step 2',
    title: 'Where would you like to live?',
    intro:
      'Pick up to 5 neighbourhoods. Numbers show verified homes in your budget.',
  },
  {
    eyebrow: 'Last step',
    title: 'Bedrooms and must-haves',
    intro: 'Homes without these will rank lower, not disappear.',
  },
];

function clampStep(raw: string | null) {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) return 1;
  return Math.min(value, TOTAL_STEPS);
}

// Three skippable questions after sign-up. One question per screen, a fixed
// footer, and "Skip for now" always visible.
export function PreferenceQuiz() {
  const router = useRouter();
  const step = clampStep(useSearchParams().get('step'));
  const { user } = useAuth();
  const api = useApiClient();
  const { answers, setAnswers, restored } = useQuizDraft(user?.id);

  const [options, setOptions] = useState<OnboardingOptions | null>(null);
  const [optionsFailed, setOptionsFailed] = useState(false);
  const [count, setCount] = useState<ListingCount | null>(null);
  const [saving, setSaving] = useState<'skip' | 'finish' | null>(null);
  const [saveFailed, setSaveFailed] = useState<'skip' | 'finish' | null>(null);

  const loadOptions = useCallback(() => {
    const controller = new AbortController();
    getOnboardingOptions(api, controller.signal)
      .then((result) => {
        if (result.success) setOptions(result.data);
        else setOptionsFailed(true);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [api]);

  useEffect(() => loadOptions(), [loadOptions]);

  // Live count for the answers so far. If it fails the count is just hidden.
  const countAnswers = {
    ...answers,
    areas: step >= 2 ? answers.areas : [],
    bedrooms: step >= 3 ? answers.bedrooms : [],
    mustHaves: [],
  };
  const countKey = JSON.stringify(countAnswers);
  useEffect(() => {
    if (!options || !restored) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      getListingCount(api, JSON.parse(countKey), options, controller.signal)
        .then((result) => setCount(result.success ? result.data : null))
        .catch(() => {});
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [api, countKey, options, restored]);

  const goTo = (target: number) => {
    router.push(`/onboarding?step=${target}`);
    window.scrollTo({ top: 0 });
  };

  async function save(mode: 'skip' | 'finish') {
    if (saving) return;
    setSaving(mode);
    setSaveFailed(null);

    const preferences = toPreferences(answers, options);
    // Persist locally first so the For You page has something to work with
    // even if the backend call fails.
    setPreferences(preferences);

    // Best-effort backend save: even if the backend is unavailable or returns
    // an error, still mark onboarding complete so the user isn't stuck here.
    await savePreferences(api, preferences);

    try {
      await completeOnboarding();
    } catch {
      setSaving(null);
      setSaveFailed(mode);
      return;
    }

    if (mode === 'finish') {
      router.push('/onboarding/done');
    } else {
      if (user) clearDraft(user.id);
      router.push('/recommendations');
    }
  }

  const copy = STEP_COPY[step - 1];
  const total = count?.count ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-base-100">
      <header className="sticky top-0 z-20 border-b border-base-300 bg-base-100/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-5 sm:gap-8 sm:px-8">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              className="grid size-9 place-items-center rounded-lg text-base-content/70 hover:bg-base-200 sm:hidden"
              aria-label="Back"
            >
              <ArrowLeft size={18} aria-hidden />
            </button>
          ) : null}
          <span className="hidden sm:block">
            <AuthLogo size="sm" />
          </span>
          <div
            className="flex flex-1 gap-1.5"
            role="progressbar"
            aria-label="Onboarding progress"
            aria-valuemin={1}
            aria-valuemax={TOTAL_STEPS}
            aria-valuenow={step}
          >
            {Array.from({ length: TOTAL_STEPS }, (_, index) => (
              <span
                key={index}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-base-300"
              >
                <span
                  className={`block h-full rounded-full bg-primary transition-[width] duration-300 ${
                    index < step - 1
                      ? 'w-full'
                      : index === step - 1
                        ? 'w-1/2'
                        : 'w-0'
                  }`}
                />
              </span>
            ))}
          </div>
          <span className="hidden whitespace-nowrap text-xs text-base-content/60 sm:inline">
            Step {step} of {TOTAL_STEPS}
          </span>
          <button
            type="button"
            onClick={() => void save('skip')}
            disabled={Boolean(saving)}
            className="whitespace-nowrap text-sm font-semibold text-primary hover:underline disabled:opacity-60"
          >
            {saving === 'skip' ? 'Saving…' : 'Skip for now'}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-5 pb-36 pt-10 sm:pt-14">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          {copy.eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          {copy.title}
        </h1>
        <p className="mt-2 text-base text-base-content/65">{copy.intro}</p>

        <div className="mt-8 grid gap-5">
          {saveFailed && (
            <FormBanner title="We couldn't save your answers.">
              They&apos;re still here.{' '}
              <button
                type="button"
                className="font-semibold text-error underline"
                onClick={() => void save(saveFailed)}
              >
                Try again
              </button>
            </FormBanner>
          )}

          {optionsFailed && (
            <FormBanner title="We couldn't load the questions.">
              <button
                type="button"
                className="font-semibold text-error underline"
                onClick={() => {
                  setOptionsFailed(false);
                  loadOptions();
                }}
              >
                Try again
              </button>
            </FormBanner>
          )}

          {!options || !restored ? (
            !optionsFailed && (
              <div className="grid gap-3" aria-busy="true" aria-label="Loading">
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className="skeleton h-14 rounded-xl" />
                ))}
              </div>
            )
          ) : step === 1 ? (
            <BudgetStep
              options={options}
              value={answers.budgetId}
              count={total}
              onChange={(budgetId) =>
                setAnswers((current) => ({ ...current, budgetId }))
              }
            />
          ) : step === 2 ? (
            <AreasStep
              options={options}
              value={answers.areas}
              byArea={count?.byArea ?? null}
              count={total}
              onChange={(areas) =>
                setAnswers((current) => ({ ...current, areas }))
              }
            />
          ) : (
            <HomeStep
              options={options}
              bedrooms={answers.bedrooms}
              mustHaves={answers.mustHaves}
              onBedroomsChange={(bedrooms) =>
                setAnswers((current) => ({ ...current, bedrooms }))
              }
              onMustHavesChange={(mustHaves) =>
                setAnswers((current) => ({ ...current, mustHaves }))
              }
            />
          )}
        </div>
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-base-300 bg-base-100">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-4">
          <p
            className="text-center text-xs text-base-content/60 sm:hidden"
            aria-live="polite"
          >
            {total !== null &&
              `${formatHomes(total).replace('verified ', '')} match so far`}
          </p>
          {step > 1 ? (
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              className="btn hidden gap-1.5 rounded-field border-base-300 bg-base-100 font-medium shadow-none sm:inline-flex"
            >
              <ArrowLeft size={16} aria-hidden /> Back
            </button>
          ) : (
            <span className="hidden sm:block" />
          )}
          <button
            type="button"
            onClick={() =>
              step < TOTAL_STEPS ? goTo(step + 1) : void save('finish')
            }
            disabled={Boolean(saving) || !options}
            className="btn btn-primary w-full gap-2 rounded-field font-semibold shadow-none sm:w-auto sm:px-5"
          >
            {saving === 'finish' ? (
              <>
                <span
                  className="loading loading-spinner loading-sm"
                  aria-hidden
                />{' '}
                Saving…
              </>
            ) : (
              <>
                {step < TOTAL_STEPS ? 'Continue' : 'Show my homes'}
                <ArrowRight size={16} aria-hidden />
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
