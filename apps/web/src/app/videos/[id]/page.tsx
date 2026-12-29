import Link from 'next/link';
import { notFound } from 'next/navigation';
import { VideoWatchClient } from '@/components/VideoWatchClient';
import { LocaleSwitcher } from '@/i18n/LocaleSwitcher';
import { getMessages } from '@/i18n/messages';
import { getRequestLocale } from '@/i18n/server';
import { getVideoRepository } from '@/server/container';

export default async function VideoWatchPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, locale] = await Promise.all([params, getRequestLocale()]);
  const video = await getVideoRepository().findById(id);

  if (!video) {
    notFound();
  }

  const messages = getMessages(locale);

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8">
      <header className="flex items-center justify-between">
        <Link
          href="/"
          className="text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100"
        >
          ← {messages.watch.backToHome}
        </Link>
        <LocaleSwitcher locale={locale} label={messages.nav.languageLabel} />
      </header>

      <VideoWatchClient initialVideo={video} messages={messages} />
    </main>
  );
}
