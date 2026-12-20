import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | HomeBridge',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[800px] py-14 max-[520px]:w-[calc(100%-20px)]">
      <h1 className="text-[clamp(30px,5vw,48px)] font-extrabold tracking-tight">Privacy Policy</h1>
      <p className="mt-5 text-base leading-relaxed text-base-content/65">
        HomeBridge collects only the information needed to operate accounts, property inquiries, and agency services. We do not sell personal information.
      </p>
      <p className="mt-4 text-sm leading-relaxed text-base-content/60">
        A complete policy will be published before the platform launches commercial transactions.
      </p>
    </div>
  );
}
