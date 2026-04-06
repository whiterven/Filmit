import type {Metadata} from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css'; // Global styles
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { AuthProvider } from '@/components/auth-provider';
import { Toaster } from 'sonner';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta-sans',
});

export const metadata: Metadata = {
  title: 'FilmForge | AI Filmmaking Studio',
  description: 'Your AI film crew. You direct.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} dark`}>
      <body className="font-sans antialiased bg-cinema-black text-text-primary min-h-screen" suppressHydrationWarning>
        <ErrorBoundary>
          <AuthProvider>
            {children}
            <Toaster theme="dark" position="bottom-center" />
          </AuthProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
