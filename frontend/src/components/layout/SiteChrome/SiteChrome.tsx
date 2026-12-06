import type { ReactNode } from 'react';
import Footer from '@/components/layout/Footer/Footer';
import SiteNavbar from './SiteNavbar';

// Navbar + page + Footer for every page except the full-screen auth and
// onboarding screens, which have their own header.
export default function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteNavbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
