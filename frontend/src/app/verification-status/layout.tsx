import { VerificationStatusShell } from '@/features/company/components/VerificationStatusShell';

export default function VerificationStatusLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <VerificationStatusShell>{children}</VerificationStatusShell>;
}
