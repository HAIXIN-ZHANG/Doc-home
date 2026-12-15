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
  const siteRequest = page.getByRole('button', { name: /^Site photos Sent/ });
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
  await page.getByText('Instructions and item settings').click();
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
    await expect(siteRequest).toContainText('1 item awaiting upload · 1 item waived');
    await expect(siteRequest).toContainText('Sent');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: test.info().outputPath('project.png') });
  } finally {
    release();
  }
  await siteRequest.click();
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
    await expect(page.getByText(/1 item to review · 1 item waived/)).toBeVisible();
    await requests.screenshot({ path: test.info().outputPath('pending.png') });
    await page.setViewportSize({ width: 320, height: 720 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
    const dialog = page.getByRole('dialog');
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog.screenshot({ path: test.info().outputPath('owner-mobile.png') });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await button('Send back').click();
    await page.getByLabel('Reason for replacement').fill('Please show the entire entrance.');
    await button('Request replacement').click();
    await expect(page.getByText('Please show the entire entrance.')).toBeVisible();
    await phone.getByRole('button', { name: 'Refresh checklist' }).click();
    await expect(phone.getByText(/Please show the entire entrance/)).toBeVisible();
    await expect(phone.getByText('Required items · 1 of 2 submitted or waived')).toBeVisible();
    await expect(phone.getByRole('region').first()).toHaveAccessibleName('Entrance');
    await phone.screenshot({ path: test.info().outputPath('replacement.png'), fullPage: true });
    await upload('test.png');
    await button('Accept').click();
    await expect(page.getByRole('heading', { name: 'Site photos Complete' })).toBeVisible();
    await expect(page.getByText(/1 item accepted · 1 item waived/)).toBeVisible();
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
    await expect(phone.getByText('Item complete. No more files needed.')).toBeVisible();
    await phone.screenshot({ path: test.info().outputPath('accepted.png'), fullPage: true });
  } finally {
    await phone.close();
  }
});

test('Maya Chen replaces two illustrations out of order without losing approval or feedback', async ({ page, browser }) => {
  const api = page.request;
  const login = await api.post('/api/auth/login', {
    data: { email: process.env.OWNER_EMAIL, password: process.env.E2E_OWNER_PASSWORD },
  });
  expect(login.status()).toBe(204);
  const title = 'Website launch';
  await page.setViewportSize({ width: 1440, height: 900 });
  const draft = await api.post('/api/projects/39f7c890-a5aa-4a74-8a3a-7fba28ac58b6/requests', {
    data: { title, expiresInDays: 7, items: [{
      title: 'Homepage illustrations', instructions: 'Send landscape artwork for the homepage.',
      required: true, sensitive: false, maxFiles: 3, maxBytes: 2000000, allowedTypes: ['image/png'],
    }] },
  });
  const request = '/api/requests/' + (await draft.json()).id;
  const link = (await (await api.post(request + '/send', { data: {} })).json()).path;
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await phone.goto(link);
    await expect(phone.getByRole('heading', { name: title })).toBeVisible();
    await expect(phone.getByText('Northbank Studio')).toBeVisible();
    for (const [index, name] of ['dawn', 'dusk', 'river'].entries()) {
      await phone.locator('input[type=file]').setInputFiles(path.join(process.env.E2E_OUTPUT_DIR!, name + '.png'));
      await phone.getByRole('button', { name: 'Upload file' }).click();
      await expect(phone.getByRole('group', { name: 'File ' + (index + 1) + ' · v1' })).toContainText('Awaiting review');
    }
    const item = (await (await api.get(request)).json()).items[0];
    const [first, second, third] = item.files;
    const review = request + '/items/' + item.id + '/review';
    const approved = (id: string) => request + '/files/' + id + '/approved';
    expect((await api.get(approved(first.id))).status()).toBe(404);
    await api.post(review, { data: { action: 'accept', submissionId: third.id } });
    await api.post(review, { data: { action: 'send_back', submissionId: first.id, reason: 'Leave more space above the hills.' } });
    await page.goto('/');
    await page.getByRole('button', { name: title }).click();
    const section = page.getByRole('region', { name: 'Requests' });
    await expect(section.getByRole('img', {name: 'dusk.png'})).toBeVisible();
    await section.getByRole('button', {name: 'Send back'}).click();
    await section.getByLabel('Reason for replacement').fill('Use the lighter coastal palette.');
    await section.screenshot({path: test.info().outputPath('studio-return.png')});
    await section.getByRole('button', {name: 'Request replacement'}).click();
    await expect(section.getByText('Use the lighter coastal palette.')).toBeVisible();
    await section.getByRole('button', {name: 'All requests'}).click();
    await phone.reload();
    const target = phone.getByRole('group', { name: 'File 2 · v1' });
    await expect(target).toContainText('Use the lighter coastal palette.');
    await expect(phone.getByRole('group', {name:'File 3 · v1'})).toContainText('Approved');
    await expect(phone.getByText('Replace two files')).toBeVisible();
    await expect(target.getByRole('button', {name:'Replace file 2'})).toBeInViewport({ratio:1});
    await expect(phone.getByText('1 of 3 approved')).toBeVisible();
    await phone.screenshot({ path: test.info().outputPath('studio-client.png'), fullPage: true });
    await target.locator('input[type=file]').setInputFiles(path.join(process.env.E2E_OUTPUT_DIR!, 'coast.png'));
    await target.getByRole('button', { name: 'Upload file' }).click();
    await expect(phone.getByRole('group', {name:'File 2 · v2'})).toContainText('Awaiting review');
    await expect(phone.getByText('One more to replace')).toBeVisible();
    await expect(phone.getByText('Leave more space above the hills.')).toBeVisible();
    await expect(target).toHaveCount(0);
    await expect(phone.getByRole('button', { name: 'Replace file 1' })).toBeVisible();
    await phone.screenshot({ path: test.info().outputPath('studio-partial.png'), fullPage: true });
    await phone.setViewportSize({ width: 320, height: 720 });
    expect(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const publicPath = '/api/public/' + link.split('/').pop();
    const visible = await (await phone.request.get(publicPath)).text();
    expect(visible).not.toMatch(/dusk.png|storageKey|sha256|supersededBy|returnReason|previousReason/);
    for (const name of ['coast.png', 'river.png', 'dawn.png']) {
      await expect(phone.getByTitle(name)).toBeVisible();
    }
    await expect(phone.locator('time[datetime]')).toHaveCount(4);
    await expect(phone.getByRole('img')).toHaveCount(0);
    await expect(phone.getByText(/of 3 received/)).toHaveCount(0);
    const stale = await phone.request.post(publicPath + '/items/' + item.id + '/uploads', {
      data: { replacesId: second.id, fileName: 'stale.png', fileSizeBytes: 10, mimeType: 'image/png', expectedSha256: 'a'.repeat(64) },
    });
    expect(stale.status()).toBe(409);
    await page.goto('/');
    await page.getByRole('button', { name: title }).click();
    await expect(section.getByText('1 of 3 approved')).toBeVisible();
    await expect(section.getByRole('link', { name: 'Download river.png' })).toBeVisible();
    await expect(section.getByRole('link', { name: /Download/ })).toHaveCount(1);
    await expect(section.getByRole('button', {name:/File 2 · v2/})).toHaveAttribute('aria-pressed','true');
    await expect(section.getByRole('img', {name:'coast.png'})).toBeVisible();
    await expect(section.getByText('Use the lighter coastal palette.')).toBeVisible();
    await section.getByText('Instructions and item settings').click();
    await expect(section.getByText(/1 item to review · 1 item awaiting upload/)).toBeVisible();
    await section.getByText('Instructions and item settings').click();
    const coast = section.getByRole('button', {name:/File 2 · v2.*Replacement to review/});
    const river = section.getByRole('button', {name:/File 3 · v1.*Approved/});
    await expect(section.getByRole('button',{name:/File 1 · v1.*Awaiting replacement/})).toBeDisabled();
    await river.click();
    await expect(section.getByRole('img', {name:'river.png'})).toBeVisible();
    await expect(section.getByRole('button',{name:'Accept',exact:true})).toHaveCount(0);
    await coast.click();
    await expect(section.getByRole('img', {name:'coast.png'})).toBeVisible();
    await section.screenshot({ path: test.info().outputPath('studio-owner.png') });
    await section.getByRole('button', { name: 'Accept', exact: true }).click();
    await expect(section.getByRole('link', { name: /Download/ })).toHaveCount(2);
    await phone.setViewportSize({ width: 390, height: 844 });
    await phone.getByRole('button', {name:'Refresh checklist'}).click();
    await expect(phone.getByText('2 of 3 approved')).toBeVisible();
    await phone.locator('input[type=file]').setInputFiles(path.join(process.env.E2E_OUTPUT_DIR!, 'hills.png'));
    await phone.getByRole('button',{name:'Upload file'}).click();
    await expect(phone.getByText('Files submitted')).toBeVisible();
    await section.getByRole('button',{name:'Refresh request'}).click();
    await expect(section.getByRole('img',{name:'hills.png'})).toBeVisible();
    await section.getByRole('button',{name:'Accept',exact:true}).click();
    await expect(section.getByRole('link',{name:/Download/})).toHaveCount(3);
    await expect(section.getByRole('button', {name:/File .*Approved/})).toHaveCount(3);
    await section.screenshot({path:test.info().outputPath('studio-approved.png')});
    await phone.getByRole('button', {name:'Refresh checklist'}).click();
    await expect(phone.getByText('All files approved')).toBeVisible();
    await phone.screenshot({path:test.info().outputPath('studio-complete.png'),fullPage:true});
    expect((await api.get(approved(second.id))).status()).toBe(404);
    expect((await phone.request.get(approved(third.id))).status()).toBe(401);
    expect((await api.get(approved(third.id))).headers()['content-disposition']).toContain('attachment');
    await api.post(review, { data: { action: 'send_back', submissionId: third.id, reason: 'New palette' } });
    expect((await api.get(approved(third.id))).status()).toBe(404);
  } finally {
    await phone.close();
  }
});
