'use client';

import { useEffect, useState } from 'react';
import { AppInput } from '@/components/Blocks/Input/AppInput';
import { AppButton } from '@/components/Blocks/Button/AppButton';

export function RecommendationGreeting({ firstVisit, personalised }: { firstVisit: boolean; personalised: boolean }) {
  const [greeting, setGreeting] = useState('Welcome to HomeBridge');
  useEffect(() => {
    if (firstVisit) { setGreeting('Welcome to HomeBridge'); return; }
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');
  }, [firstVisit]);
  return <header className="mb-3">
    <h1 className="text-2xl font-extrabold tracking-tight">{greeting}</h1>
    <p className="mt-0.5 truncate text-sm text-base-content/65">{personalised ? 'Homes selected around your preferences.' : 'Browse verified homes or set preferences for better matches.'}</p>
  </header>;
}

export function RecommendationSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <form role="search" className="mb-4 flex gap-2" onSubmit={(event) => event.preventDefault()}>
    <AppInput block className="min-w-0 flex-1" aria-label="Search homes" placeholder="Search by neighbourhood, title or keyword…" value={value} onChange={(event) => onChange(event.target.value)} />
    <AppButton variant="primary" size="md" className="shrink-0 rounded-lg" aria-label="Search homes">Search</AppButton>
  </form>;
}
