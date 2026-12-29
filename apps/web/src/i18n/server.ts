import { cookies, headers } from 'next/headers';
import { LOCALE_COOKIE, type Locale, resolveLocale } from './messages';

export async function getRequestLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  if (fromCookie) {
    return resolveLocale(fromCookie);
  }

  const headerStore = await headers();
  const acceptLanguage = headerStore.get('accept-language');
  return resolveLocale(acceptLanguage);
}
