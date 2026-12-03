import { SiteChrome } from '@/components/layout/SiteChrome';

export default function VerificationStatusLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <SiteChrome>{children}</SiteChrome>;
}
