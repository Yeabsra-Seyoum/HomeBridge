'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';

const DEFAULT_HOME_IMAGE = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&q=80&auto=format&fit=crop';

export default function PreferenceOnboarding({ imageUrl = DEFAULT_HOME_IMAGE }: { imageUrl?: string }) {
  const [imageFailed, setImageFailed] = useState(false);
  return <section className="mb-6 overflow-hidden rounded-2xl border border-base-content/10 bg-base-100 shadow-sm md:flex md:items-stretch">
    <div className="flex-1 p-6 md:p-8">
      <p className="text-xs font-bold tracking-[.16em] text-primary">GET BETTER MATCHES</p>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Tell us what you&apos;re looking for</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-base-content/65">Answer 3 quick questions and we&apos;ll rank every verified home by how well it fits.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/settings?section=preferences" className="btn btn-primary rounded-lg">Start (30 seconds) <span aria-hidden="true">→</span></Link>
        <Link href="/listings" className="btn btn-outline rounded-lg">Browse all homes</Link>
      </div>
    </div>
    <div className="relative grid min-h-40 w-full place-items-center overflow-hidden bg-gradient-to-br from-blue-100 via-sky-50 to-amber-100 md:min-h-48 md:w-[34%] md:shrink-0">
      {imageUrl && !imageFailed ? <Image src={imageUrl} alt="" fill sizes="(max-width: 768px) 100vw, 34vw" unoptimized className="object-cover" onError={() => setImageFailed(true)} /> : <Icon name="home" size={56} className="text-primary/45" aria-label="Home" />}
    </div>
  </section>;
}
