import { expect, type Page, test } from '@playwright/test';

const theme = (page: Page) =>
  page.locator('header').getByRole('group', { name: 'Color theme' });

const expectTheme = async (page: Page, name: 'Light' | 'Dark') => {
  await expect(theme(page).getByRole('button', { pressed: true })).toHaveText(
    name,
  );
  await expect
    .poll(() =>
      page.locator('html').evaluate((root) => root.classList.contains('dark')),
    )
    .toBe(name === 'Dark');
};

test('the home preview follows its URL and leaves the guide preference alone', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() =>
    localStorage.setItem('tina-design-mode', 'dark'),
  );
  await page.goto('/?ref=review#top');
  await expectTheme(page, 'Light');
  await theme(page).getByText('Dark').click();
  await expectTheme(page, 'Dark');
  await expect(page).toHaveURL('/?ref=review&theme=dark#top');
  await page.reload();
  await expectTheme(page, 'Dark');
  await theme(page).getByText('Light').click();
  await expectTheme(page, 'Light');
  await expect(page).toHaveURL('/?ref=review#top');
  expect(
    await page.evaluate(() => localStorage.getItem('tina-design-mode')),
  ).toBe('dark');
});

test('dark preview ends on navigation and returns with browser Back', async ({
  page,
}) => {
  await page.goto('/?theme=dark');
  await expectTheme(page, 'Dark');
  await page.locator('main a[href="/blog"]').first().click();
  await page.waitForURL('**/blog');
  await expect(theme(page)).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
  await page.goBack();
  await expectTheme(page, 'Dark');
});

test('both homepage themes fit phones, tablets and desktop', async ({
  page,
}) => {
  await page.goto('/');
  for (const name of ['Light', 'Dark'] as const) {
    await theme(page).getByText(name).click();
    await expectTheme(page, name);
    for (const width of [320, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(
        page.getByRole('group', { name: 'Color theme' }),
      ).toHaveCount(1);
      await expect(theme(page)).toBeInViewport({ ratio: 1 });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
    }
  }
});

test('the desktop theme control stays beside the language picker on scroll', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const nav = page
    .locator('header nav')
    .filter({ has: page.getByRole('group', { name: 'Color theme' }) });
  const flag = nav.getByRole('button', { name: 'Change language' });
  await expect(flag).toBeVisible();
  const flagBox = await flag.boundingBox();
  const switchBox = await theme(page).boundingBox();
  expect(switchBox.x).toBeGreaterThan(flagBox.x + flagBox.width);
  await page.mouse.wheel(0, 600);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(400);
  await expect(theme(page)).toBeInViewport({ ratio: 1 });
  await theme(page).getByText('Dark').click();
  await expectTheme(page, 'Dark');
});
