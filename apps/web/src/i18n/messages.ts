export const SUPPORTED_LOCALES = ['pt-BR', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'pt-BR';
export const LOCALE_COOKIE = 'media_locale';

export function resolveLocale(value?: string | null): Locale {
  if (!value) return DEFAULT_LOCALE;
  const normalized = value.toLowerCase();
  if (normalized.startsWith('en')) return 'en';
  if (normalized.startsWith('pt')) return 'pt-BR';
  return DEFAULT_LOCALE;
}

export interface Messages {
  meta: {
    title: string;
    description: string;
  };
  nav: {
    languageLabel: string;
  };
  home: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
}

const ptBR: Messages = {
  meta: {
    title: 'Media — Vídeo sob Demanda',
    description: 'Envie vídeos, transcodifique para HLS e assista sob demanda.',
  },
  nav: {
    languageLabel: 'Idioma',
  },
  home: {
    eyebrow: 'Vídeo sob Demanda',
    title: 'Media',
    subtitle:
      'Upload multipart direto para S3, transcodificação assíncrona para HLS, status em tempo real e streaming adaptativo.',
  },
};

const en: Messages = {
  meta: {
    title: 'Media — Video on Demand',
    description: 'Upload videos, transcode to HLS, and stream on demand.',
  },
  nav: {
    languageLabel: 'Language',
  },
  home: {
    eyebrow: 'Video on Demand',
    title: 'Media',
    subtitle:
      'Direct multipart uploads to S3, asynchronous HLS transcoding, real-time processing status, and adaptive streaming.',
  },
};

export const MESSAGES: Record<Locale, Messages> = {
  'pt-BR': ptBR,
  en,
};

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}
