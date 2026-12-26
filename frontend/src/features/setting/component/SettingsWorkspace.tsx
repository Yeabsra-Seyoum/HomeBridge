'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Upload, X } from 'lucide-react';
import { AppAvatar } from '@/components/Blocks/Avatar';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { useToast } from '@/components/Blocks/ToastNotification';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { updateProfile } from '@/features/users/api/actions';
import SidebarSetting, { type SettingsSection } from './SidebarSetting';
import HomePreferencesPanel from './HomePreferencesPanel';
import NotificationSettingsPanel from './NotificationSettingsPanel';
import PasswordSecurityPanel from './PasswordSecurityPanel';
import AppearanceSettingsPanel from './AppearanceSettingsPanel';

type SettingsOrigin = 'profile' | 'settings';

function readSettingsOrigin(): SettingsOrigin {
  const from = new URLSearchParams(window.location.search).get('from');
  if (from === 'profile' || from === 'settings') return from;
  return window.location.pathname === '/profile' ? 'profile' : 'settings';
}

export default function SettingsWorkspace() {
  const { user } = useAuth();
  const [active, setActive] = useState<SettingsSection>('profile');
  const [mobileListOpen, setMobileListOpen] = useState(true);
  const [origin, setOrigin] = useState<SettingsOrigin>('settings');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [photo, setPhoto] = useState<string>();
  const [savingProfile, setSavingProfile] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    const selectFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const section = params.get('section');
      setOrigin(readSettingsOrigin());
      if (section === 'preferences' || section === 'notifications' || section === 'security' || section === 'appearance' || section === 'profile') {
        setActive(section);
        setMobileListOpen(false);
      } else {
        setMobileListOpen(true);
      }
    };
    const onSettingsSection = (event: Event) => {
      const detail = (event as CustomEvent<string | { section: string; from?: string }>).detail;
      const section = typeof detail === 'string' ? detail : detail.section;
      if (section === 'preferences' || section === 'notifications' || section === 'security' || section === 'appearance' || section === 'profile') {
        const from = typeof detail === 'string' ? readSettingsOrigin() : detail.from;
        if (from === 'profile' || from === 'settings') setOrigin(from);
        setActive(section);
        setMobileListOpen(false);
      }
    };
    selectFromUrl();
    window.addEventListener('homebridge:settings-section', onSettingsSection);
    window.addEventListener('popstate', selectFromUrl);
    return () => {
      window.removeEventListener('homebridge:settings-section', onSettingsSection);
      window.removeEventListener('popstate', selectFromUrl);
    };
  }, []);

  function selectSection(section: SettingsSection) {
    const nextOrigin = readSettingsOrigin();
    setOrigin(nextOrigin);
    setActive(section);
    setMobileListOpen(false);
    router.replace(`/settings?section=${section}&from=${nextOrigin}`, { scroll: false });
  }

  function showSectionList() {
    if (origin === 'profile') {
      router.replace('/profile', { scroll: false });
      return;
    }
    setMobileListOpen(true);
    router.replace('/settings?from=settings', { scroll: false });
  }

  // Seed the form from the signed-in user; email stays read-only because it
  // is the login identifier. The session arrives after mount, so state is
  // synchronized from it here rather than initialized eagerly.
  useEffect(() => {
    if (!user) return;
    const [first = '', ...rest] = user.fullName.split(/\s+/);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrating local form state from the async session payload
    setFirstName(first);
    setLastName(rest.join(' '));
    setEmail(user.email);
    setPhone((user.phone ?? '').replace(/^\+251/, ''));
  }, [user]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    const result = await updateProfile({
      fullName: `${firstName} ${lastName}`.trim(),
      phone,
    });
    setSavingProfile(false);
    if (!result.ok) {
      showToast(result.message, 'error');
      return;
    }
    showToast('Profile updated.', 'success');
    router.refresh();
  }

  function choosePhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Choose an image file to upload.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhoto(typeof reader.result === 'string' ? reader.result : undefined);
    reader.readAsDataURL(file);
  }

  return <main className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-8 max-[767px]:w-full max-[767px]:px-4 max-[767px]:py-4 max-[520px]:w-full max-[520px]:py-4">
    <div className="grid max-w-[1280px] items-start gap-5 md:grid-cols-[230px_minmax(0,1fr)] lg:grid-cols-[280px_minmax(0,1fr)] max-[767px]:block">
      <div className={mobileListOpen ? '' : 'max-[767px]:hidden'}><SidebarSetting active={active} onChange={selectSection} /></div>
      <section className={mobileListOpen ? 'max-[767px]:hidden' : ''}>
      <button type="button" onClick={showSectionList} className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-base-content hover:bg-base-200 md:hidden"><ArrowLeft size={18} />Back to {origin === 'profile' ? 'Account and Settings' : 'Settings'}</button>
      {active === 'profile' ? <AppBox bordered radius="xl" padding={6} className="min-h-[420px] max-w-[960px] border-base-content/10 shadow-sm">
        <h1 className="text-base font-bold text-base-content">Profile</h1>
        <p className="mt-1 text-sm text-base-content/60">Agents see your name and photo when you message them.</p>
        <form onSubmit={save} className="mt-5">
          <div className="flex items-center gap-4">
            <AppAvatar name={`${firstName} ${lastName}`.trim() || 'HomeBridge buyer'} initials={`${firstName[0] ?? ''}${lastName[0] ?? ''}` || 'HB'} src={photo} size="lg" />
            <input ref={fileInput} type="file" accept="image/*" className="sr-only" aria-label="Choose profile photo" onChange={(event) => choosePhoto(event.target.files?.[0])} />
            <AppButton variant="secondary" size="md" onClick={() => fileInput.current?.click()}><Upload size={14} />Upload photo</AppButton>
            {photo && <AppButton variant="secondary" size="md" onClick={() => { setPhoto(undefined); if (fileInput.current) fileInput.current.value = ''; }}><X size={14} />Remove</AppButton>}
          </div>
          <div className="mt-5 grid gap-x-4 gap-y-4 sm:grid-cols-2">
            <AppInput label="First name" size="md" value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" />
            <AppInput label="Last name" size="md" value={lastName} onChange={(event) => setLastName(event.target.value)} autoComplete="family-name" />
            <div className="sm:col-span-2"><AppInput label="Email" size="md" type="email" value={email} onChange={() => {}} autoComplete="email" placeholder="Email address" disabled />
              <p className="mt-1.5 text-xs text-base-content/60">Your email is your login and can’t be changed here.</p>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="settings-phone" className="mb-1.5 block text-sm font-medium text-base-content">Phone</label>
              <div className="flex h-11 items-center gap-2.5 rounded-lg border border-base-content/15 bg-base-100 px-3 focus-within:border-primary">
                <span className="flex items-center gap-1.5 border-r border-base-content/10 pr-2.5 text-sm text-base-content/80"><span aria-hidden="true">🇪🇹</span>+251</span>
                <AppInput id="settings-phone" variant="ghost" size="md" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel-national" placeholder="91 234 5678" className="!h-10 min-w-0 flex-1 !border-0 !px-1 !shadow-none focus:!border-0" />
              </div>
              <p className="mt-1.5 text-xs text-base-content/60">Add a phone number to get SMS when a viewing is confirmed.</p>
            </div>
          </div>
          <div className="mt-5 flex justify-end border-t border-base-content/10 pt-4"><AppButton variant="primary" size="md" disabled={savingProfile}>{savingProfile ? 'Saving…' : 'Save changes'}</AppButton></div>
        </form>
      </AppBox> : active === 'preferences' ? <HomePreferencesPanel /> : active === 'notifications' ? <NotificationSettingsPanel /> : active === 'security' ? <PasswordSecurityPanel /> : active === 'appearance' ? <AppearanceSettingsPanel /> : null}
      </section>
    </div>
  </main>;
}
