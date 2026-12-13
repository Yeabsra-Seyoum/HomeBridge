import { ThemeSync } from '@/features/auth/components/ThemeSync';

// Full-screen auth and onboarding screens: no Navbar or Footer.
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <ThemeSync />
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}
