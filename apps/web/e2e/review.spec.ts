import { expect, test } from '@playwright/test';
import path from 'node:path';

test('owner builds, shares, returns and accepts a replacement from an independent phone', async ({ browser, page }) => {
  expect((await page.request.post('/api/auth/login', {
    data: { email: process.env.OWNER_EMAIL, password: process.env.E2E_OWNER_PASSWORD },
  })).status()).toBe(204);
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('+ New request').click();
  await page.getByLabel('Request title').fill('Site photos');
  await page.getByLabel('Item title').fill('Entrance');
  await page.getByLabel('Sensitive').check();
  await button('Add item').click();
  await page.getByLabel('Item title').last().fill('Garden');
  await page.getByText('Drag to reorder').last().dragTo(page.getByRole('group', { name: 'Item 1' }));
  await expect(page.getByLabel('Item title').first()).toHaveValue('Garden');
  await button('Save draft').click();
  await button('Create link').click();
  const link = await page.getByLabel('Share link').inputValue();
  await expect(page.getByLabel('Share message')).toHaveValue(new RegExp('Site photos'));
  await page.getByRole('region', { name: 'Requests' }).getByRole('button', { name: 'Waive item' }).first().click();
  await expect(page.getByText(/waived · Required/)).toBeVisible();
  await button('All requests').click();
  await button('Site photos').click();
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await phone.goto(link);
    const upload = async (name: string) => {
      await phone.locator('input[type=file]').first().setInputFiles(path.join(process.env.E2E_OUTPUT_DIR!, name));
      await phone.getByRole('button', { name: 'Upload file' }).click();
      await expect(phone.getByText('Files submitted')).toBeVisible();
      await button('Refresh request').click();
      const image = page.getByRole('img', { name, exact: true });
      await expect(image).toBeVisible();
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    };
    await upload('test.jpg');
    await button('Send back').click();
    await page.getByLabel('Reason for replacement').fill('Please show the entire entrance.');
    await button('Request replacement').click();
    await expect(page.getByText(/Requested change/)).toBeVisible();
    await phone.getByRole('button', { name: 'Refresh checklist' }).click();
    await expect(phone.getByText(/Please show the entire entrance/)).toBeVisible();
    await upload('test.png');
    await button('Accept').click();
    await expect(page.getByRole('heading', { name: 'Site photos · complete' })).toBeVisible();
    await page.getByRole('region', { name: 'Requests' }).screenshot({ path: test.info().outputPath('review.png') });
    await phone.reload();
    await expect(phone.getByText('Required · Accepted')).toBeVisible();
  } finally { await phone.close(); }
});
