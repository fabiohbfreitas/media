'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUpload } from '@/components/UploadProvider';
import { LocaleSwitcher } from '@/i18n/LocaleSwitcher';
import type { Locale, Messages } from '@/i18n/messages';

interface AppHeaderProps {
  locale: Locale;
  messages: Messages;
}

export function AppHeader({ locale, messages }: AppHeaderProps) {
  const pathname = usePathname();
  const { phase, progress } = useUpload();
  const isUploading = phase === 'uploading' || phase === 'paused';

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
      <div className="flex items-center gap-6">
        <Link href="/" className="text-lg font-semibold tracking-tight text-white">
          {messages.home.title}
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          <Link
            href="/"
            className={
              pathname === '/'
                ? 'font-medium text-white'
                : 'text-zinc-400 transition-colors hover:text-zinc-100'
            }
          >
            {messages.nav.upload}
          </Link>
          <Link
            href="/catalog"
            className={
              pathname === '/catalog'
                ? 'font-medium text-white'
                : 'text-zinc-400 transition-colors hover:text-zinc-100'
            }
          >
            {messages.nav.catalog}
          </Link>
        </nav>
      </div>

      <div className="flex items-center gap-3">
        {isUploading && (
          <Link
            href="/"
            className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-200"
          >
            {phase === 'paused' ? messages.upload.pausedStatus : `${progress}%`}
          </Link>
        )}
        <LocaleSwitcher locale={locale} label={messages.nav.languageLabel} />
      </div>
    </header>
  );
}
