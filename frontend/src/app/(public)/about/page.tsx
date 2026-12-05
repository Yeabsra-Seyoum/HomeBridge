import HelpCenter from '@/features/WhyHomeBridge/components/HelpCenter';
import HowItWorks from '@/features/WhyHomeBridge/components/HowItWorks';
import OurStory from '@/features/WhyHomeBridge/components/OurStory';
import TrustAndSafety from '@/features/WhyHomeBridge/components/TrustAndSafety';

export default function AboutPage() {
  return (
    <>
      <OurStory />
      <HowItWorks />
      <TrustAndSafety />
      <HelpCenter />
    </>
  );
}
