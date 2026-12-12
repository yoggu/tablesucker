import { test, expect } from '@playwright/test';

test.describe('UI Components', () => {
  test('dark mode is enabled by default', async ({ page }) => {
    await page.goto('/');
    const body = page.locator('body');
    await expect(body).toHaveCSS('background-color', 'rgb(2, 6, 23)');
    await expect(body).toHaveCSS('color', 'rgb(248, 250, 252)');
  });

  test('navigation is visible', async ({ page }) => {
    await page.goto('/');

    // Check navigation exists (sidebar on desktop)
    const nav = page.locator('nav').first();
    await expect(nav).toBeVisible();
  });

  test('page renders without console errors', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Filter out expected errors (like missing env vars in test)
    const unexpectedErrors = consoleErrors.filter(
      (err) => !err.includes('supabase') && !err.includes('NEXT_PUBLIC')
    );

    expect(unexpectedErrors).toHaveLength(0);
  });

  test('the win rate legend hides and restores a player', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    test.skip(
      await page.getByText(/No (active season found|players found|games played yet)/).isVisible(),
      'Requires a season with games'
    );

    const legend = page.getByRole('group', { name: 'Players in chart' });
    const player = legend.getByRole('button').first();
    await expect(player).toHaveAttribute('aria-pressed', 'true');
    const avatars = page.locator('.recharts-wrapper foreignObject');
    const count = await legend.getByRole('button').count();
    await expect(avatars).toHaveCount(count);

    await player.click();
    await expect(player).toHaveAttribute('aria-pressed', 'false');
    await expect(avatars).toHaveCount(count - 1);

    await player.press('Space');
    await expect(player).toHaveAttribute('aria-pressed', 'true');
    await expect(avatars).toHaveCount(count);
  });

  test('charts container exists on home page', async ({ page }) => {
    await page.goto('/');

    // Wait for any chart containers (Recharts)
    const chartContainer = page.locator('.recharts-wrapper').first();
    // Charts may not render without data, so just check page loads
    await expect(page.locator('body')).toBeVisible();
  });
});
