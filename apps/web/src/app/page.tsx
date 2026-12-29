import { VideoUploader } from '@/components/VideoUploader';
import { LocaleSwitcher } from '@/i18n/LocaleSwitcher';
import { getMessages } from '@/i18n/messages';
import { getRequestLocale } from '@/i18n/server';
import { getVideoRepository } from '@/server/container';

export default async function HomePage() {
  const [locale, videos] = await Promise.all([getRequestLocale(), getVideoRepository().list()]);
  const messages = getMessages(locale);

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-zinc-400">
            {messages.home.eyebrow}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
            {messages.home.title}
          </h1>
        </div>
        <LocaleSwitcher locale={locale} label={messages.nav.languageLabel} />
      </header>

      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400">
        {messages.home.subtitle}
      </p>

      <VideoUploader messages={messages} initialVideos={videos} />
    </main>
  );
}
