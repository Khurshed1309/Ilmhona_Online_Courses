import type { Metadata, Viewport } from 'next';
import { nunito, mono } from './fonts';
import './globals.css';
import Navbar from '@/components/Navbar';
import { ThemeProvider } from '@/components/ThemeProvider';

export const viewport: Viewport = { width: 'device-width', initialScale: 1, interactiveWidget: 'resizes-content' };

export const metadata: Metadata = {
  metadataBase: new URL('https://ilmhona-courses.onrender.com'),
  title: 'Ilmhona — практика Python',
  openGraph: { siteName: 'Ilmhona', locale: 'ru_RU', type: 'website' },
  description: 'Python с нуля. Учебные модули, редактор кода в браузере, автопроверка и личный прогресс.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className={`${nunito.variable} ${mono.variable}`} lang="ru" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){
              try {
                var saved = localStorage.getItem('ilmhona-theme');
                var theme = saved === 'light' || saved === 'dark' ? saved : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
                document.documentElement.classList.remove('dark', 'light');
                document.documentElement.classList.add(theme);
                document.documentElement.setAttribute('data-theme', theme);
              } catch(e) {}
            })();`,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <ThemeProvider>
          <Navbar />
          <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
