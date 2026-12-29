import { AppHeader } from '@/components/AppHeader';
import { VideoCatalog } from '@/components/VideoCatalog';
import { getMessages } from '@/i18n/messages';
import { getRequestLocale } from '@/i18n/server';
import { getVideoRepository } from '@/server/container';

export default async function CatalogPage() {
  const [locale, videos] = await Promise.all([getRequestLocale(), getVideoRepository().list()]);
  const messages = getMessages(locale);

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8">
      <AppHeader locale={locale} messages={messages} />
      <div className="mt-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          {messages.catalog.heading}
        </h1>
        <p className="mt-1 text-sm text-zinc-400">{messages.catalog.subtitle}</p>
      </div>
      <VideoCatalog initialVideos={videos} messages={messages} />
    </main>
  );
}
