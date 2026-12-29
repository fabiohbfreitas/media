import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMessages } from '@/i18n/messages';
import { VideoUploader } from './VideoUploader';

describe('VideoUploader', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('completes a multipart upload flow and updates the recent uploads list', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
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
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [] }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ parts: [{ partNumber: 1, url: '/api/uploads/local?partNumber=1' }] }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 200, headers: { ETag: '"etag1"' } }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ video: { id: 'vid_1', status: 'QUEUED' } }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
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
            ],
          }),
          { status: 200 },
        ),
      );

    vi.stubGlobal('fetch', fetchMock);

    render(<VideoUploader messages={getMessages('pt-BR')} initialVideos={[]} />);

    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Demo Video' } });
    const file = new File([new Uint8Array(1024)], 'demo.mp4', { type: 'video/mp4' });
    fireEvent.change(screen.getByLabelText('Arquivo de vídeo'), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar envio' }));

    await waitFor(() => {
      expect(
        screen.getByText('Upload concluído e enfileirado para transcodificação'),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('Demo Video')).toBeInTheDocument();
    expect(screen.getByText('Na fila')).toBeInTheDocument();
  });
});
