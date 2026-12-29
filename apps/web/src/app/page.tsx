import { LocaleSwitcher } from '@/i18n/LocaleSwitcher';
import { getMessages } from '@/i18n/messages';
import { getRequestLocale } from '@/i18n/server';

export default async function HomePage() {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8">
      <header className="flex items-center justify-end">
        <LocaleSwitcher locale={locale} label={messages.nav.languageLabel} />
      </header>
      <section className="flex flex-1 flex-col justify-center py-12">
        <p className="text-xs font-medium uppercase tracking-widest text-zinc-400">
          {messages.home.eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
          {messages.home.title}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">
          {messages.home.subtitle}
        </p>
      </section>
    </main>
  );
}
