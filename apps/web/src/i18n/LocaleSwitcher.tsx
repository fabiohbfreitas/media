'use client';

import { useRouter } from 'next/navigation';
import { LOCALE_COOKIE, type Locale, SUPPORTED_LOCALES } from './messages';

interface LocaleSwitcherProps {
  locale: Locale;
  label: string;
}

export function LocaleSwitcher({ locale, label }: LocaleSwitcherProps) {
  const router = useRouter();

  function handleChange(nextLocale: Locale) {
    document.cookie = `${LOCALE_COOKIE}=${nextLocale}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <div className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900/70 p-0.5 text-xs">
      <span className="sr-only">{label}</span>
      {SUPPORTED_LOCALES.map((item) => {
        const active = item === locale;
        return (
          <button
            key={item}
            type="button"
            aria-pressed={active}
            onClick={() => handleChange(item)}
            className={
              active
                ? 'rounded px-2 py-1 font-medium bg-zinc-100 text-zinc-950'
                : 'rounded px-2 py-1 text-zinc-400 hover:text-zinc-100'
            }
          >
            {item === 'pt-BR' ? 'PT' : 'EN'}
          </button>
        );
      })}
    </div>
  );
}
