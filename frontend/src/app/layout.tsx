import type { Metadata } from 'next';
import Navbar from '@/components/layout/Navbar/Navbar';
import Footer from '@/components/layout/Footer/Footer';
import BottomBar from '@/components/layout/BottomBar/BottomBar';
import { ToastProvider } from '@/components/Blocks/ToastNotification';
import './globals.css';

export const metadata: Metadata = { 
  title: 'HomeBridge', 
  description: 'Find your next home with HomeBridge.' 
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-base-100 pb-[62px] text-base-content min-[768px]:pb-0">
        <ToastProvider>
            <Navbar />

            <main className="flex-1">
              {children}
            </main>

            <Footer />
            <BottomBar />
        </ToastProvider>
      </body>
    </html>
  );
}
