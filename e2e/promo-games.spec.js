import { test, expect } from '@playwright/test';

test('Промоигра на телефоне и переход к обсуждению', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/promo-games/');
    const contact = page.getByRole('link', { name: 'Обсудить проект' });
    await expect(contact.first()).toBeInViewport();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
    const coins = page.getByRole('button', { name: /Собрать монету/ });
    await coins.last().click();
    await expect(coins.last()).toBeDisabled();
    await coins.first().focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(page.getByText('+100 бонусов')).toBeVisible();
    await expect(contact.nth(1)).toHaveAttribute(
        'href',
        'https://t.me/stipjey'
    );
    await page.getByRole('button', { name: 'Сыграть ещё' }).click();
    await expect(page.locator('output')).toHaveText('0 / 3');
    await expect(coins.last()).toBeEnabled();
});
