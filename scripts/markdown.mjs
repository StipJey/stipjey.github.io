import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unified } from 'unified';
import parse from 'rehype-parse';
import { toMdast } from 'hast-util-to-mdast';
import { toMarkdown } from 'mdast-util-to-markdown';
import { gfmToMarkdown } from 'mdast-util-gfm';

const parser = unified().use(parse);
const skip = new Set(['script', 'style', 'svg', 'canvas', 'button', 'template']);

function clean(node, url) {
    const props = node.properties;
    if (skip.has(node.tagName) || props?.ariaHidden === 'true' || props?.hidden) {
        return false;
    }
    for (const key of ['href', 'src']) {
        if (props?.[key]) props[key] = new URL(props[key], url).href;
    }
    // Shiki splits source code into adjacent spans inside pre/code.
    if (!node.children || ['pre', 'code'].includes(node.tagName)) return true;

    if (node.tagName === 'summary') node.tagName = 'div';
    const tags = props?.className?.some((name) =>
        ['chips', 'chapter-stack'].includes(name),
    );
    const children = node.children.filter((child) => clean(child, url));
    node.children = [];
    for (const child of children) {
        const previous = node.children.at(-1);
        if (previous?.type === 'text' && child.tagName === 'select') {
            previous.value = previous.value.trimEnd() + ' — ';
        }
        if (previous?.type === 'element' && child.type === 'element' &&
            previous.tagName !== 'br' && child.tagName !== 'br') {
            node.children.push({ type: 'text', value: tags ? ', ' : ' ' });
        }
        node.children.push(child);
    }
    return true;
}

function findMain(node) {
    if (node.tagName === 'main') return node;
    for (const child of node.children ?? []) {
        const main = findMain(child);
        if (main) return main;
    }
}

async function generate({ dir }) {
    const root = fileURLToPath(dir);
    for (const path of await readdir(root, { recursive: true })) {
        if (!path.endsWith('index.html')) continue;
        const file = join(root, path);
        const html = await readFile(file, 'utf8');
        const tree = parser.parse(html);
        const page = tree.children.find((n) => n.tagName === 'html');
        const head = page.children.find((n) => n.tagName === 'head');
        const body = page.children.find((n) => n.tagName === 'body');
        const main = findMain(body);
        const alternate = head.children.find(
            (n) => n.tagName === 'link' && n.properties.type === 'text/markdown',
        );
        const url = new URL('./', alternate.properties.href);
        if (decodeURIComponent(url.pathname) !== '/' + relative(root, file).slice(0, -10)) {
            throw new Error('Invalid Markdown link in ' + path);
        }
        clean(main, url);
        const content = toMarkdown(toMdast(main), {
            extensions: [gfmToMarkdown()],
            bullet: '-',
        });
        const author = new URL('/', url);
        const source = '[Евгений Черкасов (Evgeny Cherkasov)](' + author +
            ') · [HTML](' + url + ')';
        await writeFile(join(dirname(file), 'index.md'), content + '\n---\n\n' + source + '\n');
    }
}

export default {
    name: 'markdown-pages',
    hooks: { 'astro:build:done': generate },
};
