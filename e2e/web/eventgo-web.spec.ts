import { expect, test } from '@playwright/test';

test('Inicio muestra eventos y el filtro responde al teclado', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Feria Tech 2026')).toBeVisible();

  await page.getByLabel('Filtro Deporte').focus();
  await page.keyboard.press('Enter');

  await expect(page.getByText('Corrida familiar 5K')).toBeVisible();
  await expect(page.getByText('Feria Tech 2026')).toHaveCount(0);
});

test('crea un evento y lo muestra en Inicio', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Crear evento').click();
  await page.getByLabel('Título del evento').fill('Evento E2E web');
  await page.getByLabel('Lugar del evento').fill('Centro Cultural');
  await page.getByLabel('Guardar evento').click();

  await expect(page.getByText('Evento E2E web')).toBeVisible();
});

test('Premium demo habilita Destacados', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Perfil').click();
  await page.getByLabel('Activar Premium (demo local)').click();
  await expect(page.getByText(/Plan actual: Premium/)).toBeVisible();

  await page.getByText('Inicio').click();
  await page.getByLabel('Filtro Destacados').click();
  await expect(page.getByText('Destacados es Premium')).toHaveCount(0);
  await expect(page.getByText('Concierto al aire libre')).toBeVisible();
});
