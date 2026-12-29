import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMessages } from '@/i18n/messages';
import { UploadProvider } from './UploadProvider';
import { VideoUploader } from './VideoUploader';

describe('VideoUploader', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('completes a multipart upload flow and updates the recent uploads list', async () => {
    vi.stubGlobal('XMLHttpRequest', undefined);

    let completed = false;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';

      if (url === '/api/videos' && method === 'POST') {
        return new Response(
          JSON.stringify({
            video: {
              id: 'vid_1',
              title: 'Demo Video',
              description: '',
              status: 'UPLOADING',
              contentType: 'video/mp4',
              sizeBytes: 1024,
              sourceKey: 'uploads/vid_1/demo.mp4',
              createdAt: '2026-12-29T12:00:00.000Z',
              updatedAt: '2026-12-29T12:00:00.000Z',
            },
            chunkSizeBytes: 5 * 1024 * 1024,
          }),
          { status: 201 },
        );
      }

      if (url === '/api/videos/vid_1/parts' && method === 'POST') {
        return new Response(
          JSON.stringify({ parts: [{ partNumber: 1, url: 'https://s3.example.com/part1' }] }),
          { status: 200 },
        );
      }

      if (url === 'https://s3.example.com/part1' && method === 'PUT') {
        return new Response(null, { status: 200, headers: { ETag: '"etag1"' } });
      }

      if (url === '/api/videos/vid_1/complete' && method === 'POST') {
        completed = true;
        return new Response(JSON.stringify({ video: { id: 'vid_1', status: 'QUEUED' } }), {
          status: 200,
        });
      }

      if (url === '/api/videos' && method === 'GET') {
        return new Response(
          JSON.stringify({
            items: completed
              ? [
                  {
                    id: 'vid_1',
                    title: 'Demo Video',
                    description: '',
                    status: 'QUEUED',
                    contentType: 'video/mp4',
                    sizeBytes: 1024,
                    sourceKey: 'uploads/vid_1/demo.mp4',
                    createdAt: '2026-12-29T12:00:00.000Z',
                    updatedAt: '2026-12-29T12:00:00.000Z',
                  },
                ]
              : [],
          }),
          { status: 200 },
        );
      }

      return new Response(null, { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(
      <UploadProvider>
        <VideoUploader messages={getMessages('pt-BR')} initialVideos={[]} />
      </UploadProvider>,
    );

    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Demo Video' } });
    const file = new File([new Uint8Array(1024)], 'demo.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByLabelText('Arquivo de vídeo'), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar envio' }));

    await waitFor(() => {
      expect(
        screen.getByText(/Upload concluído e enfileirado para transcodificação/),
      ).toBeInTheDocument();
      expect(screen.getByText('Demo Video')).toBeInTheDocument();
      expect(screen.getByText('Na fila')).toBeInTheDocument();
    });
  });
});
