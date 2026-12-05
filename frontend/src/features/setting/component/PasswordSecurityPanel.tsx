'use client';

import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { AppBox } from '@/components/Blocks/Box';
import { AppButton } from '@/components/Blocks/Button';
import { AppInput } from '@/components/Blocks/Input';
import { useToast } from '@/components/Blocks/ToastNotification';

export default function PasswordSecurityPanel() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const { showToast } = useToast();
  const strength = Number(newPassword.length >= 8) + Number(/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) + Number(/\d/.test(newPassword)) + Number(/[^A-Za-z0-9]/.test(newPassword));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast('The new password and confirmation do not match.', 'error');
      return;
    }
    showToast('Password changes are not connected to account services yet.', 'info');
  }

  const visibilityToggle = <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible((value) => !value)} className="text-base-content/55 hover:text-primary">{visible ? <EyeOff size={14} /> : <Eye size={14} />}</button>;
  return <AppBox bordered radius="xl" padding={6} className="min-h-[420px] max-w-[960px] border-base-content/10 shadow-sm">
    <h1 className="text-base font-bold">Password and security</h1>
    <p className="mt-1 text-sm text-base-content/60">Update your password to help keep your account secure.</p>
    <form onSubmit={submit} className="mt-5 grid gap-4">
      <AppInput label="Current password" size="md" type={visible ? 'text' : 'password'} value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" required />
      <AppInput label="New password" size="md" type={visible ? 'text' : 'password'} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" required />
      <div className="flex items-center justify-between"><span className="text-xs text-base-content/55">Use 8+ characters, mixed case, a number, and a symbol.</span>{visibilityToggle}</div>
      <div role="meter" aria-label="Password strength" aria-valuemin={0} aria-valuemax={4} aria-valuenow={strength} className="flex gap-1">{[0, 1, 2, 3].map((index) => <span key={index} className={`h-1 flex-1 rounded-full ${index < strength ? 'bg-primary' : 'bg-base-200'}`} />)}</div>
      <AppInput label="Confirm new password" size="md" type={visible ? 'text' : 'password'} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" required />
      <div className="mt-1 flex justify-end border-t border-base-content/10 pt-4"><AppButton variant="primary" size="md"><LockKeyhole size={15} />Update password</AppButton></div>
    </form>
    <p className="mt-4 text-xs text-base-content/55">Password updates require account security support, which is not connected yet.</p>
  </AppBox>;
}
