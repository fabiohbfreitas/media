import type { VideoRecord } from '@media/shared';
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMessages } from '@/i18n/messages';
import { VideoWatchClient } from './VideoWatchClient';

vi.mock('hls.js', () => {
  class MockHls {
    static isSupported = () => true;
    static Events = { MANIFEST_PARSED: 'hlsManifestParsed', ERROR: 'hlsError' };
    on = vi.fn();
    loadSource = vi.fn();
    attachMedia = vi.fn();
    destroy = vi.fn();
    currentLevel = -1;
  }
  return { default: MockHls };
});

describe('VideoWatchClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('subscribes to SSE status updates and renders HLS player when READY', () => {
    const listeners = new Map<string, (event: MessageEvent<string>) => void>();
    const close = vi.fn();

    class FakeEventSource {
      addEventListener(type: string, cb: (event: MessageEvent<string>) => void) {
        listeners.set(type, cb);
      }
      close = close;
      onerror: (() => void) | null = null;
    }

    vi.stubGlobal('EventSource', FakeEventSource);

    const initial: VideoRecord = {
      id: 'vid_sse',
      title: 'Live Status Video',
      description: 'Testing SSE',
      status: 'QUEUED',
      contentType: 'video/mp4',
      sizeBytes: 2048,
      sourceKey: 'uploads/vid_sse/video.mp4',
      createdAt: '2026-12-29T12:00:00.000Z',
      updatedAt: '2026-12-29T12:00:00.000Z',
    };

    render(<VideoWatchClient initialVideo={initial} messages={getMessages('pt-BR')} />);
    expect(screen.getByText('Na fila')).toBeInTheDocument();
    expect(screen.getByText('Atualização em tempo real (SSE)')).toBeInTheDocument();

    act(() => {
      const handler = listeners.get('status');
      handler?.(
        new MessageEvent('status', {
          data: JSON.stringify({
            ...initial,
            status: 'READY',
            hlsManifestKey: 'media/vid_sse/index.m3u8',
            thumbnailKey: 'media/vid_sse/thumb.jpg',
          }),
        }),
      );
    });

    expect(screen.getByText('Pronto')).toBeInTheDocument();
    expect(screen.getByLabelText('Live Status Video')).toBeInTheDocument();
    expect(close).toHaveBeenCalled();
  });
});
