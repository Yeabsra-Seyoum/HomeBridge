import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PreferenceQuiz } from '@/features/recommendations/components/PreferenceQuiz/PreferenceQuiz';

export const metadata: Metadata = {
  title: 'Personalise your feed | HomeBridge',
};

export default function OnboardingPage() {
  return (
    <Suspense>
      <PreferenceQuiz />
    </Suspense>
  );
}
