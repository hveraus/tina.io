import { expect, type Page, test } from '@playwright/test';

const switchName = /^Switch to (dark|light) mode$/;
const theme = (page: Page) =>
  page.locator('header').getByRole('button', { name: switchName });
const sky = (page: Page) => page.locator('.decor-home-sky');

const expectTheme = async (page: Page, name: 'Light' | 'Dark') => {
  await expect(theme(page)).toHaveAccessibleName(
    name === 'Dark' ? 'Switch to light mode' : 'Switch to dark mode',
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
  await theme(page).click();
  await expectTheme(page, 'Dark');
  await expect(page).toHaveURL('/?ref=review&theme=dark#top');
  await page.reload();
  await expectTheme(page, 'Dark');
  await theme(page).click();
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
  await expect(sky(page)).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
  await page.goBack();
  await expectTheme(page, 'Dark');
});

test('both homepage themes fit phones, tablets and desktop', async ({
  page,
}) => {
  await page.goto('/');
  for (const name of ['Light', 'Dark'] as const) {
    if (name === 'Dark') {
      await theme(page).click();
    }
    await expectTheme(page, name);
    for (const width of [320, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(theme(page)).toHaveCount(1);
      await expect(theme(page)).toHaveText('');
      await expect(theme(page)).toHaveCSS('width', '44px');
      await expect(theme(page).locator('svg')).toHaveCSS('width', '20px');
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
    .filter({ has: page.getByRole('button', { name: switchName }) });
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
  await theme(page).click();
  await expectTheme(page, 'Dark');
});

test('stars descend before daylight covers them and rise into the night sky', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=dark');
  await expectTheme(page, 'Dark');
  const moving = () =>
    sky(page).evaluate((el) => el.getAnimations({ subtree: true }).length > 0);
  // Check the actual star layer while the daylight wash is mostly transparent.
  const visibleOffset = () =>
    sky(page).evaluate((el) => {
      const stars = getComputedStyle(el, '::before');
      const day = getComputedStyle(el, '::after');
      if (
        Number(day.opacity) > 0.25 ||
        !stars.backgroundImage.includes('night-sky.png')
      ) {
        return null;
      }
      return new DOMMatrixReadOnly(stars.transform).m42 / el.clientHeight;
    });
  expect(await moving()).toBe(false);
  expect(await visibleOffset()).toBe(0);
  await theme(page).click();
  await expect.poll(visibleOffset, { intervals: [50] }).toBeGreaterThan(0.1);
  await expectTheme(page, 'Light');
  await expect.poll(moving).toBe(false);
  expect(await visibleOffset()).toBeNull();
  await theme(page).click();
  await expect.poll(visibleOffset, { intervals: [50] }).toBeGreaterThan(0.1);
  await expectTheme(page, 'Dark');
  await expect.poll(moving).toBe(false);
  expect(await visibleOffset()).toBe(0);
});

test('a second switch reverses the stars without changing the final theme', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=dark');
  await expectTheme(page, 'Dark');
  await theme(page).click();
  await expect(sky(page)).toHaveAttribute('data-night', 'false');
  await theme(page).click();
  await expectTheme(page, 'Dark');
  await expect
    .poll(() =>
      sky(page).evaluate((el) => el.getAnimations({ subtree: true }).length),
    )
    .toBe(0);
  await expect(sky(page)).toHaveAttribute('data-night', 'true');
  await expect(page).toHaveURL('/?theme=dark');
});

test('keyboard switching respects reduced motion and keeps focus', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expectTheme(page, 'Light');
  await theme(page).focus();
  await page.keyboard.press('Enter');
  await expectTheme(page, 'Dark');
  await expect(theme(page)).toBeFocused();
  expect(
    await sky(page).evaluate(
      (el) => el.getAnimations({ subtree: true }).length,
    ),
  ).toBe(0);
  await page.keyboard.press('Space');
  await expectTheme(page, 'Light');
  await expect(theme(page)).toBeFocused();
});
