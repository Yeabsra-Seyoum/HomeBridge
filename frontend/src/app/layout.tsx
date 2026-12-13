import type { Metadata } from 'next';
import { ToastProvider } from '@/components/Blocks/ToastNotification';
import { AuthProvider } from '@/providers/AuthProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'HomeBridge',
  description: 'Find your next home with HomeBridge.',
};

// Navbar and Footer live in SiteChrome, used by each route group's layout, so
// the auth and onboarding screens can be full screen.
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-base-100 text-base-content">
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
