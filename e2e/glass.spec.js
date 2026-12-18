import { test, expect } from '@playwright/test';

test('Меню и ссылки работают без WebGL2 и с отключёнными анимациями', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
    await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
            return type === 'webgl2'
                ? null
                : original.call(this, type, ...args);
        };
    });
    await page.goto('/');
    await expect(page.locator('.hero-colors')).toHaveCSS(
        'animation-name',
        'none'
    );
    await expect(page.locator('[data-glass] canvas')).toHaveCount(0);
    const menu = page.getByLabel('Меню', { exact: true });
    await menu.click();
    await expect(page.locator('.mobile-menu-links')).toBeVisible();
    await expect(page.locator('.mobile-menu-links canvas')).toHaveCount(0);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();
    await expect(page.locator('.mobile-menu-links')).toBeHidden();
    await expect(page.locator('[data-glass="action"]')).toHaveAttribute(
        'href',
        'https://t.me/stipjey'
    );
});

test('Меню не сдвигает переключатель, обе иконки центрированы', async ({
    page,
}) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
    await page.goto('/');
    const toggle = page.locator('#site-theme');
    const menu = page.locator('.mobile-menu summary');
    const thumb = page.locator('.theme-thumb');
    for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        for (const icon of ['sun', 'moon']) {
            const before = await toggle.boundingBox();
            if (width < 980) {
                await menu.click();
                await expect(page.locator('.mobile-menu-links')).toBeVisible();
                await expect(
                    page.locator('.mobile-menu-links canvas')
                ).toHaveCount(0);
                await expect(toggle).toBeInViewport();
                expect(await toggle.boundingBox()).toEqual(before);
                expect(
                    await page.evaluate(() => document.body.scrollWidth)
                ).toBe(width);
                await page.keyboard.press('Escape');
            }
            const a = await thumb.boundingBox();
            const b = await page.locator('.theme-' + icon).boundingBox();
            expect(a.x + a.width / 2).toBeCloseTo(b.x + b.width / 2, 1);
            expect(a.y + a.height / 2).toBeCloseTo(b.y + b.height / 2, 1);
            await toggle.click();
        }
    }
});

test('История кликов не меняет плавающее меню инструментов', async ({
    page,
}) => {
    await page.setViewportSize({ width: 729, height: 740 });
    for (const path of ['/tools/', '/tools/clicker/']) {
        await page.goto(path);
        const trigger = page.locator('.mobile-menu summary');
        await expect(trigger).toHaveCSS('width', '36px');
        await expect(trigger).toHaveCSS('height', '36px');
        await page.evaluate(() => window.scrollTo(0, 330));
        await expect(trigger).toBeInViewport();
        await trigger.click();
        const lastLink = page.locator('.mobile-menu-links a').last();
        await expect(lastLink).toBeInViewport({ ratio: 1 });
        await lastLink.click({ trial: true });
        await page.keyboard.press('Escape');
        await expect(lastLink).toBeHidden();
    }
    await expect(page.locator('.history-section details')).toHaveCSS(
        'overflow',
        'hidden'
    );
});

test('На сенсорном экране стекло остаётся на CSS после прокрутки', async ({
    browser,
}) => {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
    });
    try {
        await page.goto('/');
        const fonts = await page.evaluate(async () => {
            await document.fonts.ready;
            return Array.from(document.fonts)
                .filter((font) => font.status === 'loaded')
                .map((font) => font.family);
        });
        expect(fonts).toEqual(expect.arrayContaining([
            expect.stringContaining('Montserrat'),
            expect.stringContaining('Unbounded'),
        ]));
        const canvas = page.locator('[data-glass] canvas');
        await expect(canvas).toHaveCount(0);
        await page.evaluate(() => window.scrollTo(0, 320));
        await page.waitForFunction(() => window.scrollY > 0);
        await page.locator('.mobile-menu summary').click();
        await expect(page.locator('.mobile-menu-links')).toBeVisible();
        await expect(canvas).toHaveCount(0);
        await expect(page.locator('.mobile-menu-links')).toHaveCSS(
            'backdrop-filter',
            /blur\(14px\)/
        );
    } finally {
        await page.close();
    }
});

test('На десктопе с WebGL2 шапка преломляет фон', async ({ page }) => {
    await page.goto('/');
    const supported = await page.evaluate(() =>
        Boolean(document.createElement('canvas').getContext('webgl2'))
    );
    test.skip(!supported, 'WebGL2 недоступен');
    await expect(page.locator('[data-glass="header"][data-ready] > canvas'))
        .toHaveCount(1, { timeout: 15000 });
});
