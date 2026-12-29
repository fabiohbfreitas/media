import type { VideoRecord } from '@media/shared';

export function buildMediaUrl(key?: string): string | null {
  if (!key) return null;
  const cdnBase = process.env.NEXT_PUBLIC_MEDIA_CDN_URL ?? process.env.MEDIA_CDN_URL;
  if (cdnBase) {
    return `${cdnBase.replace(/\/$/, '')}/${key.replace(/^\//, '')}`;
  }
  return `/${key.replace(/^\//, '')}`;
}

export function getPlaybackUrls(video: VideoRecord): {
  hlsUrl: string | null;
  thumbnailUrl: string | null;
} {
  return {
    hlsUrl: buildMediaUrl(video.hlsManifestKey),
    thumbnailUrl: buildMediaUrl(video.thumbnailKey),
  };
}
