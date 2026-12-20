'use client';

import Navbar from '@/components/layout/Navbar/Navbar';
import { useAuth } from '@/features/auth/hooks/useAuth';

// Connects the shared Navbar to the signed-in user.
export default function SiteNavbar() {
  const { user, logout } = useAuth();

  if (!user) return <Navbar />;

  const name = `${user.firstName} ${user.lastName}`.trim() || user.email;
  return (
    <Navbar
      user={{ name, avatarUrl: user.imageUrl, role: user.role }}
      onLogout={logout}
    />
  );
}
