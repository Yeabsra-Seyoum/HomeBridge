import { SiteChrome } from '@/components/layout/SiteChrome';

export default function ProtectedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <SiteChrome>{children}</SiteChrome>;
}
