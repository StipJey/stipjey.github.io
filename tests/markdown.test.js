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
