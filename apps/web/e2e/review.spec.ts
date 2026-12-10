import { expect, test } from '@playwright/test';
import path from 'node:path';

test('owner builds, shares, returns and accepts a replacement from an independent phone', async ({
  browser,
  page,
}) => {
  expect(
    (
      await page.request.post('/api/auth/login', {
        data: { email: process.env.OWNER_EMAIL, password: process.env.E2E_OWNER_PASSWORD },
      })
    ).status(),
  ).toBe(204);
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const nav = page.getByRole('navigation', { name: 'Project sections' });
  await expect(nav.getByRole('link')).toHaveCount(4);
  for (const link of await nav.getByRole('link').all()) {
    const href = await link.getAttribute('href');
    await expect(page.locator(href!)).toHaveCount(1);
  }
  await button('+ New request').click();
  await page.getByLabel('Request title').fill('Site photos');
  await page.getByLabel('Item title').fill('Entrance');
  await page.getByLabel('Sensitive').check();
  await button('Add item').click();
  await page.getByLabel('Item title').last().fill('Garden');
  await page
    .getByText('Drag to reorder')
    .last()
    .dragTo(page.getByRole('group', { name: 'Item 1' }));
  await expect(page.getByLabel('Item title').first()).toHaveValue('Garden');
  const requests = page.getByRole('region', { name: 'Requests' });
  await requests.screenshot({ path: test.info().outputPath('builder.png') });
  await button('Save draft').click();
  await button('Create link').click();
  const link = await page.getByLabel('Share link').inputValue();
  await expect(page.getByLabel('Share message')).toHaveValue(new RegExp('Site photos'));
  await page
    .getByRole('region', { name: 'Requests' })
    .getByRole('button', { name: 'Waive item' })
    .first()
    .click();
  await expect(page.getByText('Waived', { exact: true })).toBeVisible();
  // The updated summary must be visible before the background GET can resolve.
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    '**/api/projects/*/requests',
    async (route) => {
      await held;
      await route.continue();
    },
    { times: 1 },
  );
  try {
    await button('All requests').click();
    await expect(button('Site photos')).toContainText('1 awaiting upload · 1 waived');
    await expect(button('Site photos')).toContainText('Sent');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: test.info().outputPath('project.png') });
  } finally {
    release();
  }
  await button('Site photos').click();
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await phone.goto(link);
    const upload = async (name: string) => {
      await phone
        .locator('input[type=file]')
        .first()
        .setInputFiles(path.join(process.env.E2E_OUTPUT_DIR!, name));
      await phone.getByRole('button', { name: 'Upload file' }).click();
      await expect(phone.getByText('Files submitted')).toBeVisible();
      await button('Refresh request').click();
      const image = page.getByRole('img', { name, exact: true });
      await expect(image).toBeVisible();
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    };
    await upload('test.jpg');
    await expect(page.getByText(/1 to review · 1 waived/)).toBeVisible();
    await requests.screenshot({ path: test.info().outputPath('pending.png') });
    await page.setViewportSize({ width: 320, height: 720 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
    await requests.screenshot({ path: test.info().outputPath('owner-mobile.png') });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await button('Send back').click();
    await page.getByLabel('Reason for replacement').fill('Please show the entire entrance.');
    await button('Request replacement').click();
    await expect(page.getByText(/Requested change/)).toBeVisible();
    await phone.getByRole('button', { name: 'Refresh checklist' }).click();
    await expect(phone.getByText(/Please show the entire entrance/)).toBeVisible();
    await expect(phone.getByText('Required items · 1 of 2')).toBeVisible();
    await expect(phone.getByRole('region').first()).toHaveAccessibleName('Entrance');
    await phone.screenshot({ path: test.info().outputPath('replacement.png'), fullPage: true });
    await upload('test.png');
    await button('Accept').click();
    await expect(page.getByRole('heading', { name: 'Site photos Complete' })).toBeVisible();
    await expect(page.getByText(/1 accepted · 1 waived/)).toBeVisible();
    await expect(button('Replace link')).toBeHidden();
    await page.getByText('Manage link').click();
    await expect(button('Replace link')).toBeVisible();
    await expect(button('Revoke request')).toBeVisible();
    await page.getByText('Manage link').click();
    await page
      .getByRole('region', { name: 'Requests' })
      .screenshot({ path: test.info().outputPath('review.png') });
    await phone.reload();
    await expect(phone.getByText('Review complete')).toBeVisible();
    await expect(phone.getByText('Required · Accepted')).toBeVisible();
    await phone.screenshot({ path: test.info().outputPath('accepted.png'), fullPage: true });
  } finally {
    await phone.close();
  }
});
