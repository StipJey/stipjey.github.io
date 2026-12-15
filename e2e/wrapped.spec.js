import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    await page.route('https://mc.yandex.ru/**', (route) => route.abort());
    await page.goto('/happy2027/');
});

test('Приватность, выбор чата и события Wrapped', async ({ page }) => {
    const message = {
        type: 'message',
        date: '2026-03-08T09:30:00',
        from: 'Личное имя',
        text: 'Личное сообщение',
        poll: {
            question: 'Личный вопрос',
            total_voters: 3,
            answers: [
                { text: 'Личный ответ', voters: 1 },
                { text: 'Другой', voters: 2 },
            ],
        },
    };
    const chats = {
        list: [
            { messages: [] },
            ...['Первый', 'Второй'].map((name) => ({
                name,
                type: 'public_channel',
                messages: [message],
            })),
        ],
    };
    await page.locator('#file').setInputFiles({
        name: 'secret.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify({ chats })),
    });
    const create = page.locator('#generate');
    await expect(create).toBeEnabled();
    await expect(page.locator('#editorPanel')).toBeHidden();
    await create.click();
    const editor = page.locator('#editor');
    await expect(editor).toContainText('Опрос от');
    await expect(editor).not.toContainText('Личный');
    await page.locator('#quotes').check();
    await expect(page.locator('#webm')).toBeDisabled();
    await create.click();
    await expect(editor).toContainText('Личный вопрос');
    await page.locator('#anon').check();
    await expect(page.locator('#quotes')).toBeDisabled();
    await create.click();
    await expect(editor).toContainText('Опрос от');
    await page.selectOption('#chat', { label: 'Второй' });
    await expect(page.locator('#record')).toBeDisabled();
    await expect(editor).toBeEmpty();
    const queue = await page.evaluate(() =>
        window.ym.a.map((call) => Array.from(call))
    );
    expect(queue[0][2].webvisor).toBe(false);
    expect(queue).toContainEqual([
        106572860,
        'reachGoal',
        'wrapped_story_ready',
    ]);
    expect(JSON.stringify(queue)).not.toMatch(/secret|Личн|Первый|Второй/);
});

test('Демо и редактирование на телефоне', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#demo');
    await expect(page.locator('#editorPanel')).toBeVisible();
    await page.locator('.editrow').first().getByTitle('Изменить').click();
    await page.getByLabel('Заголовок', { exact: true }).fill('Наш год');
    await expect(page.locator('.editrow').first()).toContainText('Наш год');
    await page.click('#restore');
    await expect(page.locator('.editrow').first()).not.toContainText('Наш год');
    await expect(page.locator('#support')).toHaveAttribute(
        'href',
        /^https:\/\/t.me\//
    );
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
});
