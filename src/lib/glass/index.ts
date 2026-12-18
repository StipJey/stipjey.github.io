import {
    getGlassEngine,
    stepSpring,
    SPRINGS,
    type GlassView,
    type Rgb,
} from './vendor/engine';
import { drawDom } from './vendor/dom-snapshot';

function trackLinks(lens: HTMLElement, reduced: MediaQueryList) {
    const track = lens.parentElement!;
    const x = { x: 0, v: 0 },
        width = { x: 0, v: 0 };
    let target = 0,
        size = 0,
        frame = 0,
        last = 0;
    function move(now: number) {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const moving = stepSpring(x, target, SPRINGS.slide, dt);
        const resizing = stepSpring(width, size, SPRINGS.slide, dt);
        lens.style.left = x.x + 'px';
        lens.style.width = width.x + 'px';
        frame = moving || resizing ? requestAnimationFrame(move) : 0;
    }
    function show(link: HTMLElement) {
        target = link.offsetLeft - 9;
        size = link.offsetWidth + 18;
        if (reduced.matches || !lens.hasAttribute('data-active')) {
            Object.assign(x, { x: target, v: 0 });
            Object.assign(width, { x: size, v: 0 });
        }
        lens.setAttribute('data-active', '');
        if (!frame) move(performance.now());
    }
    for (const link of track.querySelectorAll('a')) {
        link.addEventListener('pointerenter', () => show(link));
        link.addEventListener('focus', () => show(link));
    }
    const hide = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        lens.removeAttribute('data-active');
    };
    track.addEventListener('pointerleave', hide);
    track.addEventListener('focusout', hide);
}

export function mountGlass() {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const lens = document.querySelector<HTMLElement>('[data-glass="lens"]');
    if (lens) trackLinks(lens, reduced);
    const colors = document.querySelector('.hero-colors');
    if (colors)
        new IntersectionObserver(([entry]) =>
            colors.toggleAttribute('data-visible', entry.isIntersecting)
        ).observe(colors);
    // Keep touch-first devices on CSS, including restored scroll positions.
    if (matchMedia('(forced-colors: active), (hover: none), (pointer: coarse)').matches)
        return;
    // Let content and fonts settle before compiling shaders on text-heavy pages.
    if (colors) attachSurfaces(reduced);
    else window.setTimeout(() => attachSurfaces(reduced), 1500);
}

function attachSurfaces(reduced: MediaQueryList) {
    const engine = getGlassEngine();
    if (!engine) return;
    const views = new Map<Element, GlassView>();
    function refresh(el: Element) {
        const view = views.get(el);
        if (!view?.visible) return;
        view.dirty = view.repaint = true;
        engine?.wake();
    }
    const sizes = new ResizeObserver((entries) =>
        entries.forEach((e) => refresh(e.target))
    );
    const visibility = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            const view = views.get(entry.target)!;
            view.visible =
                entry.isIntersecting && entry.intersectionRect.width > 0;
            refresh(entry.target);
        }
    });
    const rgb = (value: string): Rgb => {
        const [r, g, b] = engine.resolveColor(value);
        return [r, g, b];
    };
    for (const host of document.querySelectorAll<HTMLElement>('[data-glass]')) {
        const kind = host.dataset.glass;
        const pinned = kind === 'header';
        const parent = host.parentElement?.closest('[data-glass]');
        const underlay = parent && views.get(parent)?.canvas;
        const interactive = kind === 'action' || kind === 'button';
        const canvas = document.createElement('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        host.prepend(canvas);
        const swell = { x: 0, v: 0 },
            press = { x: 0, v: 0 };
        let hover = 0,
            down = 0;
        const view: GlassView = {
            canvas,
            ctx,
            visible: false,
            dirty: true,
            choices: false,
            step(dt, still) {
                if (!interactive || !view.visible || still || reduced.matches)
                    return false;
                const a = stepSpring(swell, hover, SPRINGS.hoverX, dt);
                const b = stepSpring(press, down, SPRINGS.press, dt);
                return a || b;
            },
            lens() {
                const rect = host.getBoundingClientRect();
                const w = host.offsetWidth,
                    h = host.offsetHeight;
                if (!w || !h) return null;
                const style = getComputedStyle(host);
                const surface = rgb(
                    getComputedStyle(document.body)
                        .getPropertyValue('--surface')
                        .trim()
                );
                const color = rgb(
                    style.getPropertyValue('--glass-color').trim()
                );
                const tint =
                    parseFloat(style.getPropertyValue('--glass-opacity')) / 100;
                const unit = Math.min(68, h) / 120;
                const pad = interactive ? 6 : 0;
                const grow = reduced.matches ? 0 : swell.x * 1.6 + press.x * 2;
                const radius = Math.min(
                    parseFloat(style.borderTopLeftRadius),
                    h / 2,
                    w / 2
                );
                const origin = { left: rect.left - pad, top: rect.top - pad };
                return {
                    left: -pad - host.clientLeft,
                    top: -pad - host.clientTop,
                    width: w + 2 * pad,
                    height: h + 2 * pad,
                    unit,
                    cx: w / 2 + pad,
                    cy: h / 2 + pad,
                    hx: w / 2 + grow,
                    hy: h / 2 + grow,
                    radius: radius + grow,
                    bodyX: 0,
                    bevel: Math.min(50.4, (radius / unit) * 1.2),
                    shadow: 0,
                    shadowSoftness: 20,
                    shadowOffset: 11,
                    strength: pinned ? 0.42 : 0.55,
                    color,
                    surface,
                    edgeClear: 0.2,
                    cursorLight: !reduced.matches,
                    pointerLight: !reduced.matches,
                    screenX: rect.left + w / 2,
                    screenY: rect.top + h / 2,
                    refraction:
                        kind === 'action'
                            ? undefined
                            : {
                                  paint(back) {
                                      back.fillStyle =
                                          'rgb(' +
                                          surface
                                              .map((v) => v * 255)
                                              .join(' ') +
                                          ')';
                                      back.fillRect(
                                          0,
                                          0,
                                          w + 2 * pad,
                                          h + 2 * pad
                                      );
                                      // Nested controls refract the parent glass, without another DOM walk.
                                      if (underlay && !pinned) {
                                          const box =
                                              underlay.getBoundingClientRect();
                                          if (box.width && box.height) {
                                              back.drawImage(
                                                  underlay,
                                                  box.left - origin.left,
                                                  box.top - origin.top,
                                                  box.width,
                                                  box.height
                                              );
                                          }
                                          return;
                                      }
                                      drawDom(back, document.body, {
                                          origin,
                                          region: {
                                              ...origin,
                                              right: rect.right + pad,
                                              bottom: rect.bottom + pad,
                                          },
                                          skip: (el) =>
                                              el === host ||
                                              el.hasAttribute(
                                                  'data-glass-root'
                                              ) ||
                                              el.tagName ===
                                                  'ASTRO-DEV-TOOLBAR',
                                          cacheKey: surface.join(),
                                          onStale: () => refresh(host),
                                      });
                                  },
                                  refract: 44,
                                  magnify: 0,
                                  dispersion: 0.12,
                                  blurCenter: 0.35,
                                  blurEdge: 2.2,
                                  frost: tint,
                                  blur: pinned ? 10 : 2,
                              },
                };
            },
            drawn() {
                if (!host.hasAttribute('data-ready'))
                    host.setAttribute('data-ready', '');
            },
            lost() {
                host.removeAttribute('data-ready');
            },
        };
        if (interactive) {
            host.addEventListener('pointerenter', () => {
                hover = 1;
                refresh(host);
            });
            host.addEventListener('pointerleave', () => {
                hover = down = 0;
                refresh(host);
            });
            host.addEventListener('pointerdown', () => {
                down = 1;
                refresh(host);
            });
            for (const name of ['pointerup', 'pointercancel'])
                host.addEventListener(name, () => {
                    down = 0;
                    refresh(host);
                });
        }
        views.set(host, view);
        engine.add(view);
        sizes.observe(host);
        visibility.observe(host);
        if (pinned || underlay)
            addEventListener('scroll', () => refresh(host), { passive: true });
    }
    function redraw() {
        views.forEach((_, el) => refresh(el));
        // Re-sample after the page surfaces have painted in the new theme.
        requestAnimationFrame(() => {
            views.forEach((_, el) => {
                if (el.closest('[data-glass-root]')) refresh(el);
            });
        });
    }
    new MutationObserver(redraw).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
    });
    matchMedia('(prefers-color-scheme: dark)').addEventListener(
        'change',
        redraw
    );
    reduced.addEventListener('change', redraw);
    document.fonts.ready.then(redraw);
}
