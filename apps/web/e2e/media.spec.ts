import { expect, test } from '@playwright/test';

test.describe('Media E2E', () => {
  test('serves health check and navigates between upload and catalog with i18n switch', async ({
    page,
    request,
  }) => {
    const health = await request.get('/api/health');
    expect(health.status()).toBe(200);
    const body = (await health.json()) as { status: string };
    expect(body.status).toBe('ok');

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Media' })).toBeVisible();

    await page.getByRole('button', { name: 'PT' }).click();
    await expect(page.getByRole('heading', { name: 'Enviar vídeo' })).toBeVisible();

    await page.getByRole('button', { name: 'EN' }).click();
    await expect(page.getByRole('heading', { name: 'Upload video' })).toBeVisible();

    await page.getByRole('link', { name: 'Catalog' }).click();
    await expect(page).toHaveURL(/\/catalog$/);
    await expect(page.getByRole('heading', { name: 'Video catalog' })).toBeVisible();
    await expect(page.getByPlaceholder('Search by title or description...')).toBeVisible();
  });
});
