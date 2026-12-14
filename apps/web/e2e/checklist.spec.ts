import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import path from 'node:path';

const root = '../../node_modules/.pnpm';
const axe = path.resolve(root, readdirSync(root).find(name => name.startsWith('axe-core@'))!, 'node_modules/axe-core/axe.min.js');
const project = '39f7c890-a5aa-4a74-8a3a-7fba28ac58b6';

async function audit(page: Page, name: string) {
  await page.addScriptTag({ path: axe });
  const violations = await page.evaluate(async () => {
    const engine = (window as unknown as { axe: { run(): Promise<{ violations: { id: string }[] }> } }).axe;
    return (await engine.run()).violations.map(v => v.id);
  });
  expect(violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: test.info().outputPath(name + '.png'), fullPage: true });
}

test('mobile checklist enforces codes and resumes only the missing PDF part', async ({ page, playwright }) => {
  const owner = await playwright.request.newContext({ baseURL: process.env.E2E_WEB_ORIGIN });
  expect((await owner.post('/api/auth/login', {
    data: { email: process.env.OWNER_EMAIL, password: process.env.E2E_OWNER_PASSWORD },
  })).status()).toBe(204);
  const draft = await owner.post('/api/projects/' + project + '/requests', { data: {
    title: 'Riverside records', expiresInDays: 5, items: [{
      title: 'Site report', required: true, sensitive: false, maxBytes: 8000000, maxFiles: 1,
      instructions: 'Include the inspection date.', allowedTypes: ['application/pdf', 'image/jpeg'],
    }],
  } });
  const request = '/api/requests/' + (await draft.json()).id;
  const { path: link } = await (await owner.post(request + '/send', { data: { code: '012345' } })).json();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(link);
  const code = page.getByLabel('Six-digit access code');
  await expect(code).toBeVisible();
  await audit(page, 'code');
  await page.keyboard.press('Tab');
  await expect(code).toBeFocused();
  await code.fill('111111');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Check your access code');
  await code.fill('012345');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Site report')).toBeVisible();
  await page.setViewportSize({ width: 320, height: 720 });
  await audit(page, 'narrow');
  await page.setViewportSize({ width: 390, height: 844 });
  const item = (await (await owner.get(request)).json()).items[0];
  const base = '/api/public/' + link.split('/').pop() + '/items/' + item.id + '/uploads';
  const dto = { fileName: 'report.pdf', fileSizeBytes: 8000001, mimeType: 'application/pdf', expectedSha256: 'a'.repeat(64) };
  expect((await page.request.post(base, { data: dto })).status()).toBe(400);
  const pdf = { name: 'report.pdf', mimeType: 'application/pdf',
    buffer: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(5500000, 32), Buffer.from('%%EOF')]) };
  const choose = page.locator('input[type=file]').first();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('Choose file').focus();
  await page.keyboard.press('Tab');
  await expect(button('Take photo')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button('Refresh checklist')).toBeFocused();
  await page.route('**/parts/1', route => route.abort());
  await choose.setInputFiles(pdf);
  await button('Upload file').click();
  await expect(button('Check upload status')).toBeVisible();
  await page.unroute('**/parts/1');
  await page.reload();
  await expect(button('Resume upload')).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Upload progress' })).toHaveAttribute('aria-valuenow', '95');
  await audit(page, 'resume');
  const parts: string[] = [];
  page.on('request', req => { if (req.method() === 'PUT') parts.push(req.url().split('/').pop()!); });
  await choose.setInputFiles(pdf);
  await button('Take photo').focus();
  await page.keyboard.press('Tab');
  await expect(button('Resume upload')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button('Cancel upload')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Files submitted')).toBeVisible();
  expect(parts).toEqual(['1']);
  const file = (await (await owner.get(request)).json()).items[0].files[0];
  await owner.post(request + '/items/' + item.id + '/review', {
    data: { action: 'send_back', submissionId: file.id, reason: 'Include the final page' },
  });
  await button('Refresh checklist').click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Include the final page');
  await audit(page, 'returned');
  await page.getByLabel('Replace file 1', { exact: true }).setInputFiles({ ...pdf, name: 'updated.pdf', buffer: Buffer.from('%PDF-1.7\nUpdated\n%%EOF') });
  await button('Upload file').click();
  await expect(page.getByText('Files submitted')).toBeVisible();
  await audit(page, 'done');
  const rotated = await (await owner.post(request + '/send', { data: { code: '012345' } })).json();
  await page.reload();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('unavailable');
  await page.goto(rotated.path);
  await expect(code).toBeVisible();
  await owner.dispose();
});

test('an on-time receipt survives link expiry during processing and after publication', async ({ page }) => {
  const id = 'badb39ce-52bb-43a4-a7b9-ea9df9debe11';
  const key = 'dochome:submission:guide';
  const hash = '1'.repeat(64);
  const expiresAt = '2026-12-13T01:00:00Z';
  const receipt = 'Received before the link expired. The sender will review it.';
  await page.addInitScript(([key, id]) => localStorage.setItem(key, id), [key, id]);
  // The checklist was loaded while open. Its next read would return 410.
  await page.route('**/api/public/receipt', route => route.fulfill({ status: 410 }));
  await page.route('**/api/public/receipt', route => route.fulfill({ json: {
    locked: false, owner: 'Northbank Studio', project: 'Riverside House', title: 'Guide', expiresAt,
    items: [{ id: 'guide', title: 'Report', required: true, allowedTypes: ['application/pdf'],
      maxFiles: 1, maxBytes: 500, files: [], returns: [], status: 'pending', count: 0 }],
  } }), { times: 1 });
  let published = false;
  await page.route('**/items/guide/uploads/' + id, route => route.fulfill({ json: {
    uploadId: id, state: published ? 'READY' : 'PROCESSING', requestExpired: true, expiresAt,
    fileName: 'report.pdf', fileSizeBytes: 3, expectedSha256: hash, chunkSizeBytes: 5242880,
    receivedParts: [{ partNumber: 0, sizeBytes: 3, sha256: hash }], totalParts: 1, receivedBytes: 3,
    uploadPercent: 100, assetAvailable: false, asset: null, error: null,
  } }));
  await page.goto('/r/receipt');
  await expect(page.getByText(receipt)).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(id);
  published = true;
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(receipt);
  await expect(page.getByText(/Ask the sender for a new link/)).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBeNull();
});
