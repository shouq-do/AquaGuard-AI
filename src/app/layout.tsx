/* eslint-disable @next/next/no-page-custom-font */
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'صَوْن (Saon AI) — منصة البصمة المائية المنزلية الذكية',
  description: 'منصة ذكية لتحليل بصمة الاستهلاك المائي المنزلي، قراءة العداد بالذكاء الاصطناعي، واكتشاف التسريبات.',
  icons: {
    icon: '/favicon.ico',
  },
};

import { NextAuthProvider } from '@/components/providers/NextAuthProvider';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link 
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700;800&family=Inter:wght@300;400;500;600;700&display=swap" 
          rel="stylesheet" 
        />
      </head>
      <body className="antialiased text-slate-100 bg-[#090d16] selection:bg-sky-500 selection:text-white">
        {/* Background ambient lighting */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
          <div className="water-bg-glow glow-teal top-[-10%] right-[-10%] w-[500px] h-[500px]" />
          <div className="water-bg-glow glow-cyan bottom-[-10%] left-[-10%] w-[600px] h-[600px]" />
        </div>

        {/* Root Application Shell */}
        <NextAuthProvider>
          <div className="relative z-10 min-h-screen flex flex-col">
            {children}
          </div>
        </NextAuthProvider>
      </body>
    </html>
  );
}
