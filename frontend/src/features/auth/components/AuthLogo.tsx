import Link from 'next/link';

export function AuthLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <Link
      href="/"
      aria-label="HomeBridge home"
      className={`inline-flex w-fit items-center font-extrabold leading-none text-base-content no-underline ${
        size === 'sm'
          ? 'text-xl tracking-[-0.8px]'
          : 'text-[26px] tracking-[-1.2px]'
      }`}
    >
      <span>Home</span>
      <span className="text-[var(--color-brand-500)]">Bridge</span>
    </Link>
  );
}
