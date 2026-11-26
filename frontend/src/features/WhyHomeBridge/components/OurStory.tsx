import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppFlexBox } from '@/components/Blocks/FlexBox';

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

export default function OurStory() {
  return (
    <AppBox
      background="transparent"
      padding={0}
      className="bg-base-100 text-base-content"
    >
      <section
        id="our-story"
        className="mx-auto max-w-7xl px-5 pb-12 pt-8 sm:px-8 sm:pt-12 lg:px-12"
      >
        <div className="grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
          <AppBox className="self-start">
            <h1 className="text-[clamp(22px,3vw,32px)] font-extrabold uppercase tracking-tight text-base-content">
              Our story
            </h1>
            <p className="mt-3 max-w-sm text-lg leading-relaxed text-base-content/65">
              A bridge between property and peace of mind. HomeBridge began with
              a simple problem: Ethiopia has no central, trusted property site
              where people can confidently evaluate who and what they are
              dealing with.
            </p>
          </AppBox>

          <AppBox
            padding={0}
            radius="xl"
            className="relative min-h-[280px] overflow-hidden bg-base-300 shadow-lg sm:min-h-[360px] lg:min-h-[390px]"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage:
                  'linear-gradient(112deg, rgba(20,20,20,.72), rgba(20,20,20,.2)), url("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85")',
              }}
            />
            <div className="relative flex min-h-[280px] flex-col justify-end p-6 pb-12 sm:min-h-[360px] sm:p-8 sm:pb-12 lg:min-h-[390px]">
              {' '}
              <p className="max-w-md text-sm leading-relaxed text-white">
                A clearer way to discover property, compare details, and keep
                each important step in one trusted place.
              </p>
              <AppFlexBox wrap gap={2} className="mt-5">
                <AppButton
                  href="/listings"
                  variant="primary"
                  size="sm"
                  className="no-underline"
                >
                  Browse listings
                  <span aria-hidden="true">→</span>
                </AppButton>
                <AppButton href="/register/buyer" variant="secondary" size="sm">
                  Create account
                </AppButton>
              </AppFlexBox>
            </div>
          </AppBox>
        </div>

        <AppBox
          padding={0}
          radius="lg"
          bordered
          className="relative z-10 mt-5 grid overflow-hidden border-base-content/10 bg-base-100 shadow-md sm:grid-cols-2 lg:mx-8 lg:-mt-8 lg:grid-cols-4"
        >
          {storyPoints.map((point, index) => (
            <article
              key={point.number}
              className={`p-5 sm:p-6 ${index > 0 ? 'border-t border-base-content/10' : ''} ${index % 2 === 1 ? 'sm:border-l' : ''} ${index >= 2 ? 'sm:border-t' : 'sm:border-t-0'} ${index > 0 ? 'lg:border-l' : ''} lg:border-t-0`}
            >
              <p className="text-[10px] font-semibold tracking-[0.2em] text-base-content/55">
                {point.number}
              </p>
              <h2 className="mt-4 text-sm font-semibold text-base-content">
                {point.title}
              </h2>
              <p className="mt-2 text-xs leading-5 text-base-content/65">
                {point.description}
              </p>
            </article>
          ))}
        </AppBox>
      </section>
    </AppBox>
  );
}
