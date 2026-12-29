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
    upload: string;
    catalog: string;
  };
  home: {
    eyebrow: string;
    title: string;
    subtitle: string;
    recentUploads: string;
    emptyUploads: string;
  };
  upload: {
    heading: string;
    titleLabel: string;
    titlePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    fileLabel: string;
    fileHint: string;
    startButton: string;
    pauseButton: string;
    resumeButton: string;
    cancelButton: string;
    uploadingStatus: string;
    pausedStatus: string;
    completedStatus: string;
    abortedStatus: string;
    errorPrefix: string;
  };
  status: {
    UPLOADING: string;
    QUEUED: string;
    PROCESSING: string;
    READY: string;
    FAILED: string;
  };
  watch: {
    backToHome: string;
    liveUpdates: string;
    processingHint: string;
    failedHint: string;
    qualityLabel: string;
    qualityAuto: string;
    shortcutsHint: string;
    notFoundTitle: string;
  };
  catalog: {
    heading: string;
    subtitle: string;
    searchLabel: string;
    searchPlaceholder: string;
    filterAll: string;
    resultsCount: string;
    emptyState: string;
    watchAction: string;
  };
}

const ptBR: Messages = {
  meta: {
    title: 'Media — Vídeo sob Demanda',
    description: 'Envie vídeos, transcodifique para HLS e assista sob demanda.',
  },
  nav: {
    languageLabel: 'Idioma',
    upload: 'Enviar',
    catalog: 'Catálogo',
  },
  home: {
    eyebrow: 'Vídeo sob Demanda',
    title: 'Media',
    subtitle:
      'Upload multipart direto para S3, transcodificação assíncrona para HLS, status em tempo real e streaming adaptativo.',
    recentUploads: 'Envios recentes',
    emptyUploads: 'Nenhum vídeo enviado ainda.',
  },
  upload: {
    heading: 'Enviar vídeo',
    titleLabel: 'Título',
    titlePlaceholder: 'Ex.: Demonstração da arquitetura HLS',
    descriptionLabel: 'Descrição (opcional)',
    descriptionPlaceholder: 'Contexto breve sobre o vídeo',
    fileLabel: 'Arquivo de vídeo',
    fileHint: 'MP4, WebM, MOV ou MKV até 2 GiB (envio multipart de 5 MiB)',
    startButton: 'Iniciar envio',
    pauseButton: 'Pausar',
    resumeButton: 'Retomar',
    cancelButton: 'Cancelar',
    uploadingStatus: 'Enviando partes',
    pausedStatus: 'Envio pausado',
    completedStatus: 'Upload concluído e enfileirado para transcodificação',
    abortedStatus: 'Envio cancelado',
    errorPrefix: 'Erro no envio',
  },
  status: {
    UPLOADING: 'Enviando',
    QUEUED: 'Na fila',
    PROCESSING: 'Processando',
    READY: 'Pronto',
    FAILED: 'Falhou',
  },
  watch: {
    backToHome: 'Voltar para envios',
    liveUpdates: 'Atualização em tempo real (SSE)',
    processingHint:
      'Seu vídeo está sendo transcodificado para HLS. O player aparecerá automaticamente quando terminar.',
    failedHint: 'Não foi possível concluir o processamento deste vídeo.',
    qualityLabel: 'Qualidade',
    qualityAuto: 'Automática',
    shortcutsHint: 'Atalhos: Espaço/K (play/pausa), M (mudo), F (tela cheia), ←/→ (±5s)',
    notFoundTitle: 'Vídeo não encontrado',
  },
  catalog: {
    heading: 'Catálogo de vídeos',
    subtitle: 'Pesquise, filtre por status e reproduza vídeos sob demanda.',
    searchLabel: 'Buscar vídeos',
    searchPlaceholder: 'Buscar por título ou descrição...',
    filterAll: 'Todos',
    resultsCount: 'vídeos encontrados',
    emptyState: 'Nenhum vídeo encontrado para os filtros atuais.',
    watchAction: 'Assistir',
  },
};

const en: Messages = {
  meta: {
    title: 'Media — Video on Demand',
    description: 'Upload videos, transcode to HLS, and stream on demand.',
  },
  nav: {
    languageLabel: 'Language',
    upload: 'Upload',
    catalog: 'Catalog',
  },
  home: {
    eyebrow: 'Video on Demand',
    title: 'Media',
    subtitle:
      'Direct multipart uploads to S3, asynchronous HLS transcoding, real-time processing status, and adaptive streaming.',
    recentUploads: 'Recent uploads',
    emptyUploads: 'No videos uploaded yet.',
  },
  upload: {
    heading: 'Upload video',
    titleLabel: 'Title',
    titlePlaceholder: 'e.g. HLS pipeline walkthrough',
    descriptionLabel: 'Description (optional)',
    descriptionPlaceholder: 'Short summary of the video',
    fileLabel: 'Video file',
    fileHint: 'MP4, WebM, MOV, or MKV up to 2 GiB (5 MiB multipart chunks)',
    startButton: 'Start upload',
    pauseButton: 'Pause',
    resumeButton: 'Resume',
    cancelButton: 'Cancel',
    uploadingStatus: 'Uploading parts',
    pausedStatus: 'Upload paused',
    completedStatus: 'Upload complete and queued for transcoding',
    abortedStatus: 'Upload canceled',
    errorPrefix: 'Upload error',
  },
  status: {
    UPLOADING: 'Uploading',
    QUEUED: 'Queued',
    PROCESSING: 'Processing',
    READY: 'Ready',
    FAILED: 'Failed',
  },
  watch: {
    backToHome: 'Back to uploads',
    liveUpdates: 'Live status updates (SSE)',
    processingHint:
      'Your video is being transcoded to HLS. The player will appear automatically once ready.',
    failedHint: 'Processing failed for this video.',
    qualityLabel: 'Quality',
    qualityAuto: 'Auto',
    shortcutsHint: 'Shortcuts: Space/K (play/pause), M (mute), F (fullscreen), ←/→ (±5s)',
    notFoundTitle: 'Video not found',
  },
  catalog: {
    heading: 'Video catalog',
    subtitle: 'Search, filter by status, and stream videos on demand.',
    searchLabel: 'Search videos',
    searchPlaceholder: 'Search by title or description...',
    filterAll: 'All',
    resultsCount: 'videos found',
    emptyState: 'No videos match the current filters.',
    watchAction: 'Watch',
  },
};

export const MESSAGES: Record<Locale, Messages> = {
  'pt-BR': ptBR,
  en,
};

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}
