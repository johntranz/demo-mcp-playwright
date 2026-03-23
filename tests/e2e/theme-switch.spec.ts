import { test, expect } from '@playwright/test';

test.describe('Theme Selector', () => {
  test('switches theme and updates body class + cookie', async ({ page }) => {
    await page.goto('/dashboard');

    await expect(page.locator('body')).toHaveClass(/theme-[a-z]+(?:-scaled)?/);

    const themeCases = [
      { name: 'Default', expectedClass: /theme-default/, cookie: 'active_theme=default' },
      { name: 'Blue', expectedClass: /theme-blue/, cookie: 'active_theme=blue' },
      { name: 'Green', expectedClass: /theme-green/, cookie: 'active_theme=green' },
      { name: 'Amber', expectedClass: /theme-amber/, cookie: 'active_theme=amber' },
      {
        name: 'Default',
        expectedClass: /theme-default-scaled/,
        cookie: 'active_theme=default-scaled',
        position: 1,
      },
      {
        name: 'Blue',
        expectedClass: /theme-blue-scaled/,
        cookie: 'active_theme=blue-scaled',
        position: 1,
      },
      { name: 'Mono', expectedClass: /theme-mono-scaled/, cookie: 'active_theme=mono-scaled' },
    ];

    for (const { name, expectedClass, cookie, position } of themeCases) {
      await page.locator('#theme-selector').click();

      const option = position
        ? page.getByRole('option', { name }).nth(position)
        : page.getByRole('option', { name }).first();
      await option.click();

      await expect(page.locator('body')).toHaveClass(expectedClass);
      if (cookie.includes('-scaled')) {
        await expect(page.locator('body')).toHaveClass(/theme-scaled/);
      }
      const actualCookie = await page.evaluate(() => document.cookie);
      expect(actualCookie).toContain(cookie);
    }

    await page.close();
  });
});
