// Optional Netlify deployment. GitHub Pages serves the static files directly.
export function prefersMarkdown(accept) {
    const weights = new Map();
    for (const range of accept.toLowerCase().split(',')) {
        const [type, ...params] = range.split(';').map((part) => part.trim());
        const q = params.find((param) => param.startsWith('q='));
        const weight = q ? Number(q.slice(2)) : 1;
        if (weight >= 0 && weight <= 1) weights.set(type, weight);
    }
    const fallback = weights.get('text/*') ?? weights.get('*/*') ?? 0;
    const markdown = weights.get('text/markdown') ?? fallback;
    const html = weights.get('text/html') ?? fallback;
    return markdown > 0 && (markdown > html ||
        (markdown === html && weights.has('text/markdown')));
}

export default async function markdown(request, context) {
    const url = new URL(request.url);
    if (!['GET', 'HEAD'].includes(request.method)) return context.next();
    if (url.pathname.endsWith('.md')) {
        const response = await context.next();
        if (response.ok) response.headers.set('Content-Type', 'text/markdown; charset=utf-8');
        return response;
    }
    if (!url.pathname.endsWith('/')) return context.next();
    const alternate = new URL('index.md', url);
    const wantsMarkdown = prefersMarkdown(request.headers.get('Accept') ?? '');
    const response = wantsMarkdown
        ? await context.rewrite(alternate)
        : await context.next();
    if (!response.ok) return response;
    if (wantsMarkdown) response.headers.set('Content-Type', 'text/markdown; charset=utf-8');
    response.headers.append('Vary', 'Accept');
    response.headers.append('Link', '<' + alternate.href + '>; rel="alternate"; type="text/markdown"');
    return response;
}

export const config = { path: '/*' };
