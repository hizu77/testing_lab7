import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  catalog: async ({ page }, use) => {
    await page.goto('/#/');

    const welcome = page.getByRole('button', { name: 'Close Welcome Banner' });
    const product = page.getByRole('button', {
      name: 'Click for more information about the product',
    }).first();

    await expect(welcome.or(product).first()).toBeVisible();
    if (await welcome.isVisible()) {
      await welcome.click();
    }

    const cookies = page.getByRole('button', { name: 'dismiss cookie message' });
    if (await cookies.isVisible()) {
      await cookies.click();
    }
    await expect(product).toBeVisible();

    await use(page);
  },
});

export { expect };
