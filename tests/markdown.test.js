import test from 'node:test';
import assert from 'node:assert/strict';
import markdown from '../netlify/edge-functions/markdown.js';

for (const [accept, expected] of [
    ['text/markdown', true],
    ['text/html, text/markdown;q=0.5', false],
    ['text/html, text/markdown', true],
    ['text/markdown;q=0, */*', false],
    ['*/*', false],
    ['image/png', false],
]) {
    test('Article with Accept ' + accept, async () => {
        const url = 'https://example.org/blog/post/';
        const request = new Request(url, { headers: { Accept: accept } });
        const response = await markdown(request, {
            next: () => new Response('html'),
            rewrite: (target) => new Response(target.href),
        });
        assert.equal(await response.text(), expected ? url + 'index.md' : 'html');
        assert.equal(response.headers.get('Vary'), 'Accept');
        assert.ok(response.headers.get('Link').includes(url + 'index.md'));
        if (expected) assert.match(response.headers.get('Content-Type'), /^text\/markdown/);
    });
}

test('Markdown separates UI labels and preserves highlighted code', async (t) => {
    const { mkdtemp, writeFile, readFile, rm } = await import('node:fs/promises');
    const { tmpdir } = await import('node:os');
    const { pathToFileURL } = await import('node:url');
    const { default: pages } = await import('../scripts/markdown.mjs');
    const root = await mkdtemp(tmpdir() + '/blog-markdown-');
    t.after(() => rm(root, { recursive: true, force: true }));
    await writeFile(root + '/index.html', `
        <head><link type="text/markdown" href="https://example.org/index.md"></head>
        <main>
            <div class="chips"><span>React</span><span>TypeScript</span></div>
            <details><summary><span>01</span><h3>Задача</h3><p>Описание</p></summary></details>
            <label>Период<select><option>Год</option></select></label>
            <pre><code><span>foo</span><span>()</span></code></pre>
        </main>`);
    await pages.hooks['astro:build:done']({ dir: pathToFileURL(root) });
    const output = await readFile(root + '/index.md', 'utf8');
    assert.match(output, /React, TypeScript/);
    assert.match(output, /01\n\n### Задача\n\nОписание/);
    assert.match(output, /Период — Год/);
    assert.match(output, /foo\(\)/);
});
