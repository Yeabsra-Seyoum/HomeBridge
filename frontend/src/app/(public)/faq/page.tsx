import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'FAQ | HomeBridge',
};

const categories = [
  {
    title: 'Browsing & Comparing',
    items: [
      ['Can I compare properties as a guest?', 'Yes. Guests can add up to four properties and compare them side-by-side.'],
      ['When do I need to sign in?', 'Sign in to save homes, request tours, keep conversations, and receive personalised recommendations.'],
    ],
  },
  {
    title: 'Listings & Verification',
    items: [
      ['What does the Verified badge mean?', 'The badge indicates that HomeBridge has completed the listed agency or listing review steps currently available on the platform. Buyers should still complete independent due diligence.'],
      ['How are prices shown?', 'Prices are shown in Ethiopian birr (ETB), with price per square metre where the listing data supports it.'],
    ],
  },
  {
    title: 'For Agencies',
    items: [
      ['How do companies submit listings?', 'Registered agencies create listings from their company dashboard and submit complete property details for review before they go live.'],
    ],
  },
];

export default function FAQPage() {
  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[900px] py-14 max-[520px]:w-[calc(100%-20px)]">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">FAQ</p>
        <h1 className="mt-3 text-[clamp(30px,5vw,48px)] font-extrabold tracking-tight">
          Frequently asked questions
        </h1>
      </header>

      <div className="mt-10 space-y-10">
        {categories.map((category) => (
          <section key={category.title}>
            <h2 className="text-xl font-bold">{category.title}</h2>
            <div className="mt-4 divide-y divide-base-content/10 rounded-2xl border border-base-content/10 bg-base-100">
              {category.items.map(([question, answer]) => (
                <details key={question} className="group px-5 py-4">
                  <summary className="cursor-pointer list-none font-semibold marker:hidden">
                    <span className="flex items-center justify-between gap-4">
                      {question}
                      <span aria-hidden="true" className="text-xl text-base-content/60 transition-transform group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-base-content/65">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
