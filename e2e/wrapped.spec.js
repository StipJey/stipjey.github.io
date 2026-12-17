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
        text: 'Личное сообщение из семи слов для проверки',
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
    const editor = page.locator('#editor');
    await expect(page.locator('#quotes')).toBeChecked();
    await expect(editor).toContainText('Личное сообщение');
    await expect(page.locator('#videoTitle')).toHaveValue('Первый');
    await page.locator('#videoTitle').fill('Свой заголовок');
    await expect(editor).toContainText('Личный вопрос');
    await page.click('#names');
    await page.getByLabel('В видео вместо Личное имя').fill('Псевдоним');
    await page.locator('#quotes').uncheck();
    await expect(editor).toContainText('Личный вопрос');
    await expect(editor).not.toContainText('Личное сообщение');
    await expect(page.locator('#videoTitle')).toHaveValue('Свой заголовок');
    await expect(page.locator('#nameRows input').last()).toHaveValue(
        'Псевдоним'
    );
    await page.selectOption('#chat', { label: 'Второй' });
    await expect(page.locator('#record')).toBeEnabled();
    await expect(page.locator('#videoTitle')).toHaveValue('Второй');
    await page.click('#names');
    await expect(page.locator('#nameRows input').last()).toHaveValue('');
    const queue = await page.evaluate(() =>
        window.ym.a.map((call) => Array.from(call))
    );
    expect(queue[0][2].webvisor).toBe(false);
    expect(queue).toContainEqual([
        106572860,
        'reachGoal',
        'wrapped_story_ready',
    ]);
    expect(JSON.stringify(queue)).not.toMatch(
        /Свой заголовок|Псевдоним|secret|Личн|Первый|Второй/
    );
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

test('Автопересчёт, замена имён и отмена записи', async ({ page }) => {
    const downloads = [];
    page.on('download', (d) => downloads.push(d));
    await page.evaluate(() => {
        const draw = CanvasRenderingContext2D.prototype.fillText;
        window.labels = [];
        CanvasRenderingContext2D.prototype.fillText = function (...args) {
            window.labels.push(args[0]);
            return draw.apply(this, args);
        };
    });
    const data = {
        name: 'Пётр Девопс',
        type: 'personal_chat',
        messages: ['Василий Иванов', 'Пётр Девопс'].flatMap((from, i) =>
            [2025, 2026].map((year) => ({
                type: 'message',
                from,
                from_id: 'user' + i,
                date: year + '-01-02T12:00:00',
                text: 'Привет',
            }))
        ),
    };
    await page.locator('#file').setInputFiles({
        name: 'result.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
    });
    await expect(page.locator('#analysisStatus')).toContainText(
        'Сообщений — 2'
    );
    await page.selectOption('#year', 'all');
    await expect(page.locator('#analysisStatus')).toContainText(
        'Сообщений — 4'
    );
    const title = page.locator('#editorPanel #videoTitle');
    await expect(title).toHaveValue('Наш год в Telegram');
    await page.click('[data-mode=love]');
    await expect(title).toHaveValue('Наш год ❤️');
    await title.fill('Мы вдвоём');
    await expect(page.locator('#editor')).toContainText('Наш год вдвоём');
    await page.click('#names');
    await page.getByLabel('В видео вместо Василий Иванов').fill('Я');
    await page.getByLabel('В видео вместо Пётр Девопс').fill('Петя');
    await page.evaluate(() => (window.labels = []));
    await page.selectOption('#theme', 'warm');
    const labels = await page.evaluate(() => window.labels);
    expect(labels).toEqual(expect.arrayContaining(['Я', 'Петя', 'Мы вдвоём']));
    expect(labels.join(' ')).not.toMatch(/Василий|Девопс/);
    await page.evaluate(() => (window.labels = []));
    await title.fill('');
    await page.selectOption('#theme', 'bright');
    expect(await page.evaluate(() => window.labels.join(' '))).not.toMatch(
        /Мы вдвоём|Наш год|Девопс|TELEGRAM WRAPPED/
    );
    for (let i = 0; i < 2; i++) {
        await page.click('#webm');
        await expect(page.locator('#progress')).toBeVisible();
        await expect
            .poll(() => page.locator('#progress').evaluate((el) => el.value))
            .toBeGreaterThan(0);
        await page.click('#cancel');
        await expect(page.locator('#webm')).toBeEnabled();
        await expect(page.locator('#hint')).toContainText('отменена');
    }
    await expect(page.getByLabel('В видео вместо Пётр Девопс')).toHaveValue(
        'Петя'
    );
    expect(downloads).toHaveLength(0);
});

test('Отличаем канал от личного Telegram на разных страницах', async ({ page }) => {
    const goals = (selector) =>
        page.locator(selector).first().evaluate((link) => {
            link.addEventListener('click', (e) => e.preventDefault(), { once: true });
            const start = window.ym.a.length;
            link.click();
            return window.ym.a.slice(start)
                .filter((call) => call[1] === 'reachGoal')
                .map((call) => call[2]);
        });
    expect(await goals('#support')).toEqual(['wrapped_support', 'telegram_channel']);
    await page.goto('/');
    expect(await goals('a[data-goal="telegram"]')).toEqual(['telegram']);
    expect(await goals('a.philosophy')).toEqual(['telegram_channel']);
    await page.goto('/blog/itogi-goda-v-telegram/');
    expect(await goals('a[href="https://t.me/frontend_lead_mentor/1214"]')).toEqual([
        'telegram_channel',
    ]);
});
