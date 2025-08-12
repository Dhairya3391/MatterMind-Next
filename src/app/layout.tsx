import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { ThemeProvider } from '@/components/common/ThemeProvider';
import { NotificationSystem } from '@/components/common/NotificationSystem';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { AccessibilityProvider } from '@/components/common/AccessibilityProvider';
import { HapticInitializer } from '@/components/common/HapticInitializer';
import { SafeAreaInitializer } from '@/components/common/SafeAreaInitializer';
import './globals.css';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
});
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
});

export const metadata: Metadata = {
  title: 'MatterMind - Interactive 2D Physics Simulation',
  description:
    'Create, customize, and experiment with realistic physical objects in real-time using Matter.js physics engine.',
  keywords:
    'physics, simulation, matter.js, 2d physics, interactive, education',
  authors: [{ name: 'MatterMind Team' }],
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={false}
        >
          {/* Initialize safe-area CSS variables on the client */}
          <SafeAreaInitializer />
          <AccessibilityProvider>
            <ErrorBoundary
              level="page"
              showDetails={process.env.NODE_ENV === 'development'}
            >
              {children}
            </ErrorBoundary>
            <NotificationSystem />
            <HapticInitializer />
          </AccessibilityProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
