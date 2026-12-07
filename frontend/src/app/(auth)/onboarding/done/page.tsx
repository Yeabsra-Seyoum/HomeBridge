import type { Metadata } from 'next';
import { OnboardingDone } from '@/features/recommendations/components/PreferenceQuiz/OnboardingDone';

export const metadata: Metadata = { title: "You're all set | HomeBridge" };

export default function OnboardingDonePage() {
  return <OnboardingDone />;
}
