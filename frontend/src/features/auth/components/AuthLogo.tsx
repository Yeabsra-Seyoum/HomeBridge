import Link from 'next/link';

export function AuthLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <Link
      href="/"
      aria-label="HomeBridge home"
      className={`inline-flex w-fit items-center font-extrabold leading-none text-base-content no-underline ${
        size === 'sm' ? 'text-xl tracking-tight' : 'text-2xl tracking-tight'
      }`}
    >
      <span>Home</span>
      <span className="text-primary">Bridge</span>
    </Link>
  );
}
