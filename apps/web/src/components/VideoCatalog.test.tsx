import type { VideoRecord } from '@media/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getMessages } from '@/i18n/messages';
import { VideoCatalog } from './VideoCatalog';

const SAMPLE_VIDEOS: VideoRecord[] = [
  {
    id: 'vid_1',
    title: 'HLS Architecture Overview',
    description: 'Deep dive into adaptive streaming',
    status: 'READY',
    contentType: 'video/mp4',
    sizeBytes: 15 * 1024 * 1024,
    sourceKey: 'uploads/vid_1/a.mp4',
    hlsManifestKey: 'media/vid_1/index.m3u8',
    thumbnailKey: 'media/vid_1/thumb.jpg',
    createdAt: '2026-12-29T12:00:00.000Z',
    updatedAt: '2026-12-29T12:01:00.000Z',
  },
  {
    id: 'vid_2',
    title: 'FFmpeg Worker Benchmark',
    description: 'Measuring transcode speed',
    status: 'PROCESSING',
    contentType: 'video/mp4',
    sizeBytes: 25 * 1024 * 1024,
    sourceKey: 'uploads/vid_2/b.mp4',
    createdAt: '2026-12-29T12:02:00.000Z',
    updatedAt: '2026-12-29T12:02:00.000Z',
  },
];

describe('VideoCatalog', () => {
  it('filters videos by search query and status', () => {
    render(<VideoCatalog initialVideos={SAMPLE_VIDEOS} messages={getMessages('pt-BR')} />);

    expect(screen.getByText('2 vídeos encontrados')).toBeInTheDocument();
    expect(screen.getByText('HLS Architecture Overview')).toBeInTheDocument();
    expect(screen.getByText('FFmpeg Worker Benchmark')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Buscar por título ou descrição...'), {
      target: { value: 'adaptive' },
    });
    expect(screen.getByText('1 vídeos encontrados')).toBeInTheDocument();
    expect(screen.getByText('HLS Architecture Overview')).toBeInTheDocument();
    expect(screen.queryByText('FFmpeg Worker Benchmark')).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Buscar por título ou descrição...'), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Processando' }));
    expect(screen.getByText('1 vídeos encontrados')).toBeInTheDocument();
    expect(screen.getByText('FFmpeg Worker Benchmark')).toBeInTheDocument();
  });
});
