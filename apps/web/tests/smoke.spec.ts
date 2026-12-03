import { expect, test } from '@playwright/test';

test('commuter home loads and computes offline route', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('MetroVoice Pune')).toBeVisible();
  await page.getByRole('button', { name: /Find Route & Fare/i }).click();
  await expect(page.getByText(/stops/i)).toBeVisible();
});

test('admin console renders alert publisher', async ({ page }) => {
  await page.goto('/admin');
  await expect(page.getByText('Admin Operations Console')).toBeVisible();
});
