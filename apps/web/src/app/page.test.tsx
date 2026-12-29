import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { UploadProvider } from '@/components/UploadProvider';
import HomePage from './page';

vi.mock('@/i18n/server', () => ({
  getRequestLocale: vi.fn(async () => 'pt-BR'),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => '/',
}));

describe('HomePage', () => {
  it('renders localized heading and language switcher', async () => {
    render(<UploadProvider>{await HomePage()}</UploadProvider>);
    expect(screen.getByRole('heading', { name: 'Media' })).toBeInTheDocument();
    expect(screen.getByText('Vídeo sob Demanda')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PT' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'false');
  });
});
