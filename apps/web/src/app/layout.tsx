import type { Metadata } from 'next';
import { UploadProvider } from '@/components/UploadProvider';
import { WebVitalsReporter } from '@/components/WebVitalsReporter';
import { getMessages } from '@/i18n/messages';
import { getRequestLocale } from '@/i18n/server';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);

  return {
    title: messages.meta.title,
    description: messages.meta.description,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getRequestLocale();

  return (
    <html lang={locale}>
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        <WebVitalsReporter />
        <UploadProvider>{children}</UploadProvider>
      </body>
    </html>
  );
}
