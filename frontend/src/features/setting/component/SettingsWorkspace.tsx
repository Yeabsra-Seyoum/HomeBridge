'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Upload, X } from 'lucide-react';
import { AppAvatar } from '@/components/Blocks/Avatar';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { useToast } from '@/components/Blocks/ToastNotification';
import SidebarSetting, { type SettingsSection } from './SidebarSetting';
import HomePreferencesPanel from './HomePreferencesPanel';
import NotificationSettingsPanel from './NotificationSettingsPanel';
import PasswordSecurityPanel from './PasswordSecurityPanel';
import AppearanceSettingsPanel from './AppearanceSettingsPanel';

export default function SettingsWorkspace() {
  const [active, setActive] = useState<SettingsSection>('profile');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [photo, setPhoto] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  useEffect(() => {
    const selectFromUrl = () => {
      const section = new URLSearchParams(window.location.search).get('section');
      if (section === 'preferences' || section === 'notifications' || section === 'security' || section === 'appearance' || section === 'profile') setActive(section);
    };
    const onSettingsSection = (event: Event) => {
      const section = (event as CustomEvent<string>).detail;
      if (section === 'preferences' || section === 'notifications' || section === 'security' || section === 'appearance' || section === 'profile') setActive(section);
    };
    selectFromUrl();
    window.addEventListener('homebridge:settings-section', onSettingsSection);
    window.addEventListener('popstate', selectFromUrl);
    return () => {
      window.removeEventListener('homebridge:settings-section', onSettingsSection);
      window.removeEventListener('popstate', selectFromUrl);
    };
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    showToast('Profile updates are not connected to account services yet.', 'info');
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

  return <main className="mx-auto w-[calc(100%-32px)] max-w-[1500px] py-8 max-[520px]:w-[calc(100%-20px)] max-[520px]:py-5">
    <div className="grid max-w-[1040px] items-start gap-4 md:grid-cols-[190px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)]">
      <SidebarSetting active={active} onChange={setActive} />
      {active === 'profile' ? <AppBox bordered radius="xl" padding={5} className="max-w-[760px] border-base-content/10 shadow-sm sm:p-6">
        <h1 className="text-sm font-bold text-base-content">Profile</h1>
        <p className="mt-1 text-[11px] text-base-content/60">Agents see your name and photo when you message them.</p>
        <form onSubmit={save} className="mt-3">
          <div className="flex items-center gap-3">
            <AppAvatar name={`${firstName} ${lastName}`.trim() || 'HomeBridge buyer'} initials={`${firstName[0] ?? ''}${lastName[0] ?? ''}` || 'HB'} src={photo} size="lg" />
            <input ref={fileInput} type="file" accept="image/*" className="sr-only" aria-label="Choose profile photo" onChange={(event) => choosePhoto(event.target.files?.[0])} />
            <AppButton variant="secondary" size="sm" onClick={() => fileInput.current?.click()}><Upload size={12} />Upload photo</AppButton>
            {photo && <AppButton variant="secondary" size="sm" onClick={() => { setPhoto(undefined); if (fileInput.current) fileInput.current.value = ''; }}><X size={12} />Remove</AppButton>}
          </div>
          <div className="mt-3 grid gap-x-3 gap-y-2.5 sm:grid-cols-2">
            <AppInput label="First name" size="sm" value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" />
            <AppInput label="Last name" size="sm" value={lastName} onChange={(event) => setLastName(event.target.value)} autoComplete="family-name" />
            <div className="sm:col-span-2"><AppInput label="Email" size="sm" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="Email address" /></div>
            <div className="sm:col-span-2">
              <label htmlFor="settings-phone" className="mb-1 block text-[11px] font-medium text-base-content">Phone</label>
              <div className="flex h-9 items-center gap-2 rounded-lg border border-base-content/15 bg-base-100 px-2.5 focus-within:border-primary">
                <span className="flex items-center gap-1 border-r border-base-content/10 pr-2 text-[11px] text-base-content/80"><span aria-hidden="true">🇪🇹</span>+251</span>
                <AppInput id="settings-phone" variant="ghost" size="sm" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel-national" placeholder="91 234 5678" className="!h-8 min-w-0 flex-1 !border-0 !px-1 !shadow-none focus:!border-0" />
              </div>
              <p className="mt-1 text-[10px] text-base-content/55">Add a phone number to get SMS when a viewing is confirmed.</p>
            </div>
          </div>
          <div className="mt-3 flex justify-end border-t border-base-content/10 pt-3"><AppButton variant="primary" size="sm">Save changes</AppButton></div>
        </form>
      </AppBox> : active === 'preferences' ? <HomePreferencesPanel /> : active === 'notifications' ? <NotificationSettingsPanel /> : active === 'security' ? <PasswordSecurityPanel /> : active === 'appearance' ? <AppearanceSettingsPanel /> : null}
    </div>
  </main>;
}
