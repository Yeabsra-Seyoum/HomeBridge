import Link from 'next/link';
import { Bell, CheckCircle2, Circle, Home } from 'lucide-react';
import type { Preferences } from '../types/preferences';

export default function RecommendationSidebar({ preferences }: { preferences: Preferences }) {
  const filledPreferences = [preferences.preferredArea, preferences.propertyType, preferences.maxBudget].filter(Boolean).length;
  const completion = Math.round((filledPreferences / 3) * 100);
  return <aside aria-label="Buyer dashboard" className="grid gap-4 lg:sticky lg:top-5">
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2.5">
        <div aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-600 text-xs font-bold text-white">HB</div>
        <div className="min-w-0"><h2 className="truncate text-xs font-bold text-slate-900">Buyer profile</h2><p className="truncate text-[10px] text-slate-500">HomeBridge account</p></div>
      </div>
      <div className="mt-3 flex items-center justify-between text-[10px] font-semibold"><span>Preference strength</span><span className="text-blue-600">{completion}%</span></div>
      <div role="progressbar" aria-label="Preference strength" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion} className="mt-1 h-1 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-blue-600 transition-[width]" style={{ width: `${completion}%` }} /></div>
      <ul className="mt-2.5 space-y-1.5 text-[10px] leading-tight text-slate-500">
        <li className="flex items-center gap-1.5"><Circle size={11} />Email verification status unavailable</li>
        <li className="flex items-center gap-1.5">{completion === 100 ? <CheckCircle2 size={11} className="text-emerald-600" /> : <Circle size={11} />}Preferences {completion === 100 ? 'complete' : `${filledPreferences} of 3 set`}</li>
        <li className="flex items-center gap-1.5"><Circle size={11} />Phone number status unavailable <Link href="/preferences" className="ml-auto font-semibold text-blue-600">Add</Link></li>
      </ul>
    </section>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between"><h2 className="text-xs font-bold">Active deals</h2><Link className="text-[10px] font-semibold text-blue-600" href="/contracts">View all</Link></div>
      <div className="mt-2 flex items-center gap-2 rounded-lg bg-slate-50 p-2"><div className="grid size-8 shrink-0 place-items-center rounded-md bg-blue-100 text-blue-700"><Home size={15} /></div><p className="text-[10px] leading-4 text-slate-500">No active deals to show yet.</p></div>
    </section>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between"><h2 className="text-xs font-bold">Saved searches</h2><Link className="text-[10px] font-semibold text-blue-600" href="/listings">Browse</Link></div>
      <div className="mt-2 flex items-center gap-2 rounded-lg bg-slate-50 p-2"><Bell size={14} className="shrink-0 text-slate-500" /><p className="text-[10px] leading-4 text-slate-500">No saved searches yet.</p></div>
    </section>
  </aside>;
}
