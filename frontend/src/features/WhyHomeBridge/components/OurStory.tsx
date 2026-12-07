import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppFlexBox } from '@/components/Blocks/FlexBox';
import { Icon } from '@/components/ui/Icon';
import { storyPoints } from './datas/ourstory';

export default function OurStory() {
  return (
    <AppBox
      background="transparent"
      padding={0}
      className="bg-base-100 text-base-content"
    >
      <section
        id="our-story"
        className="mx-auto w-[calc(100%-32px)] max-w-[1500px] px-0 pb-12 pt-8 sm:pt-12 max-[520px]:w-[calc(100%-20px)]"
      >
        <div className="grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
          <AppBox className="self-start">
            <h1 className="text-[clamp(22px,3vw,32px)] font-extrabold uppercase tracking-tight text-base-content">
              Our story
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-base-content/65">
              A bridge between property and peace of mind. HomeBridge began with
              a simple problem: Ethiopia has no central, trusted property site
              where people can confidently evaluate who and what they are
              dealing with. From that starting point, we imagined a simpler
              journey: buyers could explore reviewed homes, compare the details
              that matter, and keep important conversations together. HomeBridge
              is our effort to make that journey clearer and more confident for
              everyone involved.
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
            {/* extra bottom padding keeps text/buttons clear of the overlapping card */}
            <div className="relative flex min-h-[280px] flex-col justify-end p-6 pb-16 sm:min-h-[360px] sm:p-8 sm:pb-20 lg:min-h-[390px] lg:pb-20">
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
                  <Icon name="arrow-right" size={14} />
                </AppButton>
                <AppButton href="/register/buyer" variant="secondary" size="sm">
                  Create account
                </AppButton>
              </AppFlexBox>
            </div>
          </AppBox>
        </div>

        {/* Wrapper handles margins + overlap, so AppBox's full width can't overflow */}
        <div className="relative z-10 -mt-10 mx-4 sm:mx-6 lg:-mt-12 lg:ml-8 lg:mr-8">
          <AppBox
            padding={0}
            radius="lg"
            bordered
            className="grid w-full overflow-hidden border-base-content/10 bg-base-100 shadow-md sm:grid-cols-2 lg:grid-cols-4"
          >
            {storyPoints.map((point, index) => (
              <article
                key={point.number}
                className={`p-5 bg-base-200 sm:p-6 ${index > 0 ? 'border-t border-base-content/10' : ''} ${index % 2 === 1 ? 'sm:border-l' : ''} ${index >= 2 ? 'sm:border-t' : 'sm:border-t-0'} ${index > 0 ? 'lg:border-l' : ''} lg:border-t-0`}
              >
                {/* <p className="text-[10px] font-semibold tracking-[0.2em] text-base-content/55">
                  {point.number}
                </p> */}
                <h2 className="mt-4 text-sm font-semibold text-base-content">
                  {point.title}
                </h2>
                <p className="mt-2 text-xs leading-5 text-base-content/65">
                  {point.description}
                </p>
              </article>
            ))}
          </AppBox>
        </div>
      </section>
    </AppBox>
  );
}
