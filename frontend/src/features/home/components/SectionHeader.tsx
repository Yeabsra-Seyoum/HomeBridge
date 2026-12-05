import type { ReactNode } from 'react';

// Same heading style as the "Recently verified" listings section.
export default function SectionHeader({
  id,
  eyebrow,
  title,
  action,
}: {
  id: string;
  eyebrow: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">
          {eyebrow}
        </p>
        <h2
          id={id}
          className="mt-2 text-[clamp(28px,3.2vw,40px)] leading-tight font-extrabold tracking-[-1px]"
        >
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}
