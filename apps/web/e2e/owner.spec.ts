import { expect, test } from '@playwright/test';

test('owner protection, interactive login and session revocation', async ({ page }) => {
  const project = '/api/projects/39f7c890-a5aa-4a74-8a3a-7fba28ac58b6';
  for (const path of ['/assets', '/photos', '/uploads/00000000-0000-4000-8000-000000000001']) {
    expect((await page.request.get(project + path)).status()).toBe(401);
  }
  await page.goto('/');
  await page.getByLabel('Email').fill(process.env.OWNER_EMAIL!);
  await page.getByLabel('Password').fill(process.env.E2E_OWNER_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Riverside House' })).toBeVisible();
  const cookie = (await page.context().cookies()).find(item => item.name === 'dochome_owner')!;
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax' });
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  const replay = await page.request.get(project + '/assets', {
    headers: { cookie: 'dochome_owner=' + cookie.value },
  });
  expect(replay.status()).toBe(401);
});
