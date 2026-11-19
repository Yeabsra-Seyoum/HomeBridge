import Link from 'next/link';

const storyPoints = [
  {
    number: '01',
    title: 'Verified people',
    description: 'Companies and agents are checked before they can operate.',
  },
  {
    number: '02',
    title: 'Reviewed listings',
    description: 'Every listing is reviewed before it appears to buyers.',
  },
  {
    number: '03',
    title: 'Clearer pricing',
    description: 'Standard pricing makes side-by-side comparison easier.',
  },
  {
    number: '04',
    title: 'A reliable record',
    description: 'Messages and contracts are kept together for traceability.',
  },
];

export default function AboutPage() {
  return (
    <div className="bg-base-200 text-base-content">
      <section className="mx-auto max-w-7xl px-5 pb-20 pt-14 sm:px-8 lg:px-12 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div className="max-w-md">
            <h1 className="text-[clamp(22px,3vw,32px)] font-extrabold tracking-tight text-base-content">
              Our story
            </h1>
            <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-base-content/60">
              A bridge between property and peace of mind. HomeBridge began with a simple
              problem: Ethiopia has no central, trusted property site where people can
              confidently evaluate who and what they are dealing with.
            </p>
          </div>

          <div className="relative width-full min-h-[420px] overflow-hidden rounded-[1.75rem] bg-[#40352e] shadow-[0_20px_50px_rgba(64,53,46,0.18)] sm:min-h-[430px]">
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-80"
              style={{
                backgroundImage:
                  'linear-gradient(112deg, rgba(28,22,19,.84) 0%, rgba(69,54,45,.52) 48%, rgba(160,132,102,.16) 100%), url("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85") center / cover',
              }}
            />
            <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#1f1916]/80 to-transparent" />
            <div className="relative flex h-full min-h-[360px] flex-col justify-end p-7 sm:min-h-[430px] sm:p-10">
              <p className="max-w-md text-[15px] leading-relaxed text-white">
                A clearer way to discover property, compare details, and keep each important
                step in one trusted place.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/listings"
                className="btn btn-primary h-[42px] min-h-0 rounded-lg px-[18px] text-sm font-semibold no-underline shadow-none max-[520px]:h-[38px] max-[520px]:px-2.5 max-[520px]:text-[13px] max-[360px]:h-9 max-[360px]:px-2 max-[360px]:text-xs"
                >
                  Browse listings
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/register/buyer"
                  
                  className="btn h-11 min-h-0 rounded-lg border border-white/70 bg-transparent px-5 text-sm font-semibold text-white shadow-none hover:border-white hover:bg-white/10"
                >
                  Create account
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 -mt-6 grid overflow-hidden rounded-xl border border-base-content/10 bg-base-100 shadow-[0_14px_35px_rgba(80,61,44,0.08)] sm:grid-cols-2 lg:grid-cols-4">
          {storyPoints.map((point, index) => (
            <article
              key={point.number}
              className={`p-6 sm:p-7 ${index > 0 ? 'border-t border-base-content/10 sm:border-l lg:border-t-0' : ''}`}
            >
              <p className="text-[10px] font-semibold tracking-[0.2em] text-base-content/60">
                {point.number}
              </p>
              <h2 className="mt-5 text-sm font-semibold text-base-content">{point.title}</h2>
              <p className="mt-2 text-xs leading-5 text-base-content/70">{point.description}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
