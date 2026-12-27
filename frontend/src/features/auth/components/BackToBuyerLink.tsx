import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

/** Returns someone who picked agent or company by mistake to the buyer form. */
export function BackToBuyerLink() {
  return (
    <Link
      href="/register/buyer"
      className="-ml-2 mb-3 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-base-content/70 outline-offset-2 transition-colors hover:bg-base-200 hover:text-base-content focus-visible:outline-2 focus-visible:outline-primary"
    >
      <ArrowLeft size={18} aria-hidden />
      Back to buyer registration
    </Link>
  );
}
