'use client';

import Image from 'next/image';
import {
  BadgeCheck,
  Lock,
  MessagesSquare,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { AuthLogo } from './AuthLogo';
import { useAuthContent } from './useAuthContent';
import type { AuthContent } from '../api/auth-content';

const TRUST_ICONS: Record<string, LucideIcon> = {
  'shield-check': ShieldCheck,
  'messages-square': MessagesSquare,
  lock: Lock,
};

function Initials({ text, className }: { text: string; className: string }) {
  return (
    <span
      aria-hidden
      className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white ${className}`}
    >
      {text}
    </span>
  );
}

function RegisterPanel({ content }: { content: AuthContent['register'] }) {
  return (
    <>
      <span className="absolute left-5 top-5 flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-xs font-semibold text-[#111827]">
        <BadgeCheck size={13} className="text-[#1877e8]" aria-hidden />
        Verified
      </span>
      <div className="mt-auto grid gap-5">
        <p className="max-w-md text-[28px] font-bold leading-tight tracking-[-0.5px]">
          {content.headline}
        </p>
        <ul className="grid gap-3 text-sm text-white/90">
          {content.trustPoints.map((point) => {
            const Icon = TRUST_ICONS[point.icon] ?? ShieldCheck;
            return (
              <li key={point.text} className="flex items-center gap-3">
                <span className="grid size-8 place-items-center rounded-lg bg-white/12">
                  <Icon size={16} aria-hidden />
                </span>
                {point.text}
              </li>
            );
          })}
        </ul>
        <figure className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
          <Initials
            text={content.testimonial.initials}
            className="bg-emerald-600"
          />
          <div>
            <blockquote className="text-sm font-semibold">
              &ldquo;{content.testimonial.quote}&rdquo;
            </blockquote>
            <figcaption className="text-xs text-white/70">
              {content.testimonial.name} · {content.testimonial.detail}
            </figcaption>
          </div>
        </figure>
      </div>
    </>
  );
}

function LoginPanel({ content }: { content: AuthContent['login'] }) {
  const card = content.contextCard;
  return (
    <>
      <div className="ml-auto flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-[#111827] shadow-lg">
        <span className="relative">
          <Initials text={card.initials} className="bg-emerald-600" />
          <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-white bg-emerald-500" />
        </span>
        <div>
          <p className="flex items-center gap-1 text-sm font-semibold">
            {card.name}
            <BadgeCheck
              size={14}
              className="text-[#1877e8]"
              aria-label="Verified agent"
            />
          </p>
          <p className="text-xs text-[#111827]/60">
            {card.event} · {card.when}
          </p>
        </div>
      </div>
      <p className="mt-auto max-w-md text-[26px] font-bold leading-tight tracking-[-0.5px]">
        {content.headline}
      </p>
    </>
  );
}

// Sign-up and login layout: the form on the left, a full-height photo with
// trust points on the right (hidden below 1024px).
export function AuthSplit({
  variant,
  headerAside,
  children,
}: {
  variant: 'register' | 'login';
  headerAside?: ReactNode;
  children: ReactNode;
}) {
  const content = useAuthContent();
  const panel = content?.[variant];

  return (
    <div className="flex min-h-screen w-full bg-base-100">
      <div className="flex min-w-0 flex-1 flex-col px-5 py-6 sm:px-10 lg:px-14">
        <header className="flex items-center justify-between gap-4">
          <AuthLogo />
          {headerAside}
        </header>

        {variant === 'login' && panel && (
          <div className="relative mt-6 h-36 overflow-hidden rounded-2xl bg-[#0b162d] md:hidden">
            <Image
              src={panel.imageUrl}
              alt=""
              fill
              unoptimized
              className="object-cover"
            />
          </div>
        )}

        <div className="mx-auto flex w-full max-w-[464px] flex-1 flex-col justify-center py-8">
          {children}
        </div>

        {variant === 'login' && (
          <footer className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-base-content/50">
            <span className="flex items-center gap-1">
              <Lock size={12} aria-hidden /> Secure login
            </span>
            <a href="/about#trust-and-safety" className="hover:text-primary">
              Terms
            </a>
            <a href="/about#trust-and-safety" className="hover:text-primary">
              Privacy
            </a>
            <a href="/about#help-center" className="hover:text-primary">
              Help Center
            </a>
          </footer>
        )}
      </div>

      <aside
        aria-hidden={!panel}
        className="relative m-4 hidden w-[46%] max-w-[720px] overflow-hidden rounded-[20px] bg-[#0b162d] text-white lg:flex"
      >
        {panel && (
          <Image
            src={panel.imageUrl}
            alt=""
            fill
            unoptimized
            priority
            sizes="46vw"
            className="object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[rgba(11,22,45,0.82)] via-[rgba(11,22,45,0.35)] to-[rgba(11,22,45,0.15)]" />
        <div className="relative flex w-full flex-col p-8">
          {panel && variant === 'register' && (
            <RegisterPanel content={panel as AuthContent['register']} />
          )}
          {panel && variant === 'login' && (
            <LoginPanel content={panel as AuthContent['login']} />
          )}
        </div>
      </aside>
    </div>
  );
}
