'use client';

import Image from 'next/image';
import { useState } from 'react';

export type AppAvatarSize = 'sm' | 'md' | 'lg';

const sizeClasses: Record<AppAvatarSize, string> = {
  sm: 'size-8 text-[11px]',
  md: 'size-10 text-xs',
  lg: 'size-12 text-sm',
};

function initialsFromName(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';
}

export function AppAvatar({
  name,
  initials,
  src,
  online = false,
  size = 'md',
  className = '',
}: {
  name: string;
  initials?: string;
  src?: string;
  online?: boolean;
  size?: AppAvatarSize;
  className?: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const label = initials ?? initialsFromName(name);
  return <span
    role="img"
    aria-label={`${name}${online ? ', online' : ''}`}
    className={`relative inline-grid shrink-0 place-items-center ${sizeClasses[size]}`}
  >
    <span className={`relative grid size-full place-items-center overflow-hidden rounded-full bg-primary font-bold text-primary-content ${className}`}>
      {src && !imageFailed ? <Image src={src} alt="" fill sizes="48px" unoptimized className="object-cover" onError={() => setImageFailed(true)} /> : label}
    </span>
    {online && <span aria-hidden="true" className="absolute -right-0.5 bottom-0 z-10 size-2.5 rounded-full border-2 border-base-100 bg-success" />}
  </span>;
}
