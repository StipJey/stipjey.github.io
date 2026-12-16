import { makeStories, ru, MODES } from './stories.js';
// Только фиксированные имена действий. Не передаём значения полей или текст кнопок.
function track(action) {
    if (typeof window.ym !== 'function') return;
    window.ym(106572860, 'params', { TelegramWrapped: { [action]: 1 } });
    window.ym(106572860, 'reachGoal', 'wrapped_' + action);
}
for (const id of [
    'demo',
    'names',
    'cancel',
    'restore',
    'prev',
    'play',
    'pause',
    'next',
    'full',
    'film',
    'record',
    'webm',
    'support',
    'file',
]) {
    document.getElementById(id).addEventListener('click', () => track(id));
}
for (const id of ['chat', 'year', 'theme', 'quotes', 'seek', 'videoTitle']) {
    document.getElementById(id).addEventListener('change', () => track(id));
}
for (const modeName of Object.keys(MODES)) {
    document
        .querySelector('[data-mode="' + modeName + '"]')
        .addEventListener('click', () => track('mode_' + modeName));
}
const canvas = document.getElementById('film'),
    ctx = canvas.getContext('2d'),
    W = 540,
    H = 960,
    D = 60;
const $ = (id) => document.getElementById(id),
    clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
const palettes = [
    ['#ff3e59', '#ffb22e', '#fff279', '#a91864'],
    ['#33218b', '#7557e7', '#f7fc75', '#1d125b'],
    ['#b8ed58', '#e8fa99', '#21372e', '#5c9b3c'],
    ['#e92c4c', '#ff8a7b', '#fff26d', '#9d143c'],
    ['#291b66', '#a083ff', '#fff27b', '#542ab8'],
    ['#ff982e', '#ffdf77', '#442040', '#ef6336'],
    ['#0c6557', '#48c6a5', '#f5ff8b', '#06443e'],
    ['#251e58', '#7151bf', '#fff47a', '#1a123a'],
    ['#ec5d37', '#ffc15d', '#40203b', '#bd3340'],
    ['#b9d6ff', '#e1e9ff', '#25265f', '#879cef'],
    ['#f5a1b9', '#ffd8ba', '#632752', '#ec629c'],
    ['#372080', '#a157e6', '#faff86', '#ef4477'],
];
palettes.push(
    ['#c62c64', '#ffabce', '#fff38a', '#92204f'],
    ['#372080', '#a157e6', '#faff86', '#ef4477']
);
let P = palettes[0];
const font = (s, w = 800) => `${w} ${s}px Arial, 'DejaVu Sans', sans-serif`;
function text(s, x, y, size, color = P[2], weight = 800, align = 'left') {
    ctx.font = font(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(s), x, y);
}
function fit(s, x, y, size, max, color = P[2], weight = 800, align = 'left') {
    ctx.font = font(size, weight);
    while (ctx.measureText(s).width > max && size > 12) {
        size--;
        ctx.font = font(size, weight);
    }
    text(
        wrap(s, size, max, 1, weight)[0] || '',
        x,
        y,
        size,
        color,
        weight,
        align
    );
}
function lines(
    a,
    x,
    y,
    size,
    step = size * 1.04,
    color = P[2],
    weight = 800,
    align = 'left'
) {
    a.forEach((s, i) => text(s, x, y + i * step, size, color, weight, align));
}
function rr(x, y, w, h, r, fill) {
    if (w <= 0 || h <= 0) return;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
    ctx.fillStyle = fill;
    ctx.fill();
}
function glow(x, y, r, color) {
    let g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
}
function shape(kind, x, y, s, angle, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(s, s);
    ctx.beginPath();
    if (kind === 'heart') {
        ctx.moveTo(0, 45);
        ctx.bezierCurveTo(-75, -5, -54, -62, -20, -42);
        ctx.bezierCurveTo(-8, -36, 0, -23, 0, -23);
        ctx.bezierCurveTo(25, -72, 75, -41, 53, 4);
        ctx.bezierCurveTo(39, 23, 17, 35, 0, 45);
    } else if (kind === 'star') {
        for (let i = 0; i < 20; i++) {
            let a = -Math.PI / 2 + (i * Math.PI) / 10,
                r = i % 2 ? 24 : 53;
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
    } else if (kind === 'bolt') {
        ctx.moveTo(7, -55);
        ctx.lineTo(-38, 6);
        ctx.lineTo(-6, 6);
        ctx.lineTo(-13, 55);
        ctx.lineTo(39, -13);
        ctx.lineTo(5, -13);
        ctx.closePath();
    } else if (kind === 'ring') {
        ctx.arc(0, 0, 48, 0, Math.PI * 2);
        ctx.arc(0, 0, 24, 0, Math.PI * 2, true);
    } else {
        ctx.roundRect(-42, -42, 84, 84, 20);
    }
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
}
function extrude(s, x, y, size, front, side, angle = 0, depth = 16) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    for (let i = depth; i > 0; i--)
        text(s, i * 0.65, i * 0.85, size, side, 900, 'center');
    text(s, 0, 0, size, front, 900, 'center');
    ctx.restore();
}
function solidShape(k, x, y, s, a, front, side, d = 19) {
    for (let i = d; i > 0; i--)
        shape(k, x + i * 0.72, y + i * 0.86, s, a, side);
    shape(k, x, y, s, a, front);
}
function appear(t, delay, draw) {
    let a = ease((t - delay) / 0.55);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(0, (1 - a) * 36);
    draw(a);
    ctx.restore();
}
// MODULE 3: renderer. Receives only card descriptions and palette.
const bright = palettes.slice(),
    themePal = {
        bright,
        romance: [
            ['#98235f', '#ec659b', '#fff1d2', '#651846'],
            ['#49205e', '#ae64bb', '#fff0d6', '#2c133d'],
            ['#f5afc6', '#ffe5d4', '#632752', '#ec629c'],
            ['#b83050', '#ff8c91', '#fff0a8', '#7d1838'],
        ],
        electric: [
            ['#2b1d75', '#7970ed', '#f9ff9d', '#1b1152'],
            ['#075c68', '#24b4a4', '#f4ffc5', '#06414a'],
            ['#bbed65', '#e6fbb2', '#263a2f', '#50972e'],
            ['#202953', '#6076d0', '#f4f6ff', '#121938'],
        ],
        warm: [
            ['#ad4c32', '#f3ab63', '#fff4d5', '#713727'],
            ['#f1bc94', '#ffe8cb', '#643c32', '#d18b65'],
            ['#306b5c', '#7ab7a0', '#fff4c9', '#204c40'],
            ['#87506e', '#d995ac', '#fff0df', '#603c54'],
        ],
    };
let cards = [],
    baseCards = [],
    stats = null,
    mode = 'channel',
    renderMode = 'channel',
    theme = 'auto',
    pos = 0,
    playing = false,
    origin = 0,
    raf = 0,
    recording = false,
    rec = null,
    stream = null,
    sourceName = '',
    isDemo = false,
    worker = null,
    chatList = [],
    loaded = false;
const chosenTheme = () =>
    themePal[
        theme === 'auto'
            ? {
                  channel: 'bright',
                  love: 'romance',
                  friends: 'bright',
                  group: 'electric',
              }[renderMode]
            : theme
    ] || bright;
function wrap(s, size, max, limit = 4, weight = 800) {
    ctx.font = font(size, weight);
    let out = [],
        line = '';
    for (let word of String(s ?? '').split(/\s+/)) {
        if (!word) continue;
        if (ctx.measureText(word).width > max) {
            let buf = '';
            for (const ch of Array.from(word)) {
                if (ctx.measureText(buf + ch).width > max) {
                    if (line) {
                        out.push(line);
                        line = '';
                    }
                    out.push(buf);
                    buf = ch;
                } else buf += ch;
            }
            word = buf;
        }
        if (line && ctx.measureText(line + ' ' + word).width > max) {
            out.push(line);
            line = word;
        } else line += (line ? ' ' : '') + word;
    }
    if (line) out.push(line);
    if (out.length > limit) {
        out = out.slice(0, limit);
        let last = out.at(-1);
        while (ctx.measureText(last + '…').width > max && last.length)
            last = last.slice(0, -1);
        out[out.length - 1] = last + '…';
    }
    return out;
}
function block(
    s,
    x,
    y,
    size,
    max = 472,
    maxLines = 4,
    weight = 800,
    color = P[2],
    align = 'left'
) {
    let a = wrap(s, size, max, maxLines, weight);
    a.forEach((v, i) =>
        text(v, x, y + i * size * 1.12, size, color, weight, align)
    );
    return y + a.length * size * 1.12;
}
function backdrop(i, t) {
    P = chosenTheme()[i % chosenTheme().length];
    let g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, P[0]);
    g.addColorStop(0.58, P[1]);
    g.addColorStop(1, P[0]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    glow(440 + Math.sin(t * 0.8) * 70, 320, 380, P[1]);
    glow(-65, 830, 330, P[3]);
    ctx.save();
    ctx.globalAlpha = 0.12;
    for (let j = 0; j < 12; j++) {
        ctx.strokeStyle = P[2];
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(0, 80 + j * 83);
        ctx.lineTo(W, -50 + j * 83);
        ctx.stroke();
    }
    ctx.restore();
}
// Decorative artwork occupies its own safe band. All motion and shadows stay inside it.
function deco(k, t, top, bottom, preferred = 2.2) {
    const h = bottom - top,
        mid = (top + bottom) / 2,
        b = Math.sin(t * 1.7) * 6;
    const dark = P[3],
        front = P[2],
        scale = Math.min(preferred, (h - 48) / 140);
    ctx.save();
    ctx.beginPath();
    ctx.rect(22, top, W - 44, h);
    ctx.clip();
    if (renderMode === 'love') {
        for (let i = 0; i < 5; i++) {
            let yy = top + 20 + ((i * 47 + t * 18) % (h - 40));
            ctx.save();
            ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t + i);
            shape(
                'heart',
                34 + ((i * 117) % 475),
                yy,
                0.17 + (i % 3) * 0.08,
                Math.sin(t + i) * 0.3,
                front
            );
            ctx.restore();
        }
    }
    solidShape(
        k,
        270,
        mid + b - 8,
        scale,
        -0.12 + Math.sin(t) * 0.04,
        front,
        dark,
        Math.min(23, h * 0.09)
    );
    let small = Math.min(0.62, (h - 36) / 160);
    solidShape(
        k === 'star' ? 'ring' : 'star',
        440,
        top + h * 0.25 - b * 0.4,
        small,
        0.18,
        front,
        dark,
        8
    );
    solidShape(
        k === 'heart' ? 'heart' : 'bolt',
        85,
        top + h * 0.73 + b * 0.4,
        small * 0.82,
        -0.22,
        front,
        dark,
        7
    );
    ctx.restore();
}
function slideIndex(t) {
    return Math.min(
        cards.length - 1,
        Math.floor((Math.min(59.99999, Math.max(0, t)) / 60) * cards.length)
    );
}
function drawFooter(period = '') {
    ctx.save();
    ctx.globalAlpha = 0.75;
    text(period, 34, 928, 12, P[2], 700);
    text('stipjey.github.io/happy2027', 506, 928, 12, P[2], 700, 'right');
    ctx.restore();
}
function frame(t) {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.globalAlpha = 1;
    if (!cards.length) {
        backdrop(1, 0);
        deco('star', 1, 150, 480, 2.4);
        extrude('WRAPPED', 270, 585, 68, P[2], P[3], -0.06, 17);
        block('Ваши истории. Ваши цифры.', 34, 745, 40, 472, 3);
        drawFooter();
        return 0;
    }
    let i = slideIndex(t),
        dur = 60 / cards.length,
        local = Math.max(0, t - i * dur),
        c = cards[i];
    backdrop(i, local);
    const show = (d, fn) => appear(local, d, fn);
    let title = c.title || '',
        note = c.note || '';
    if (c.kind === 'cover') {
        deco(c.shape, local, 150, 284, 2.4);
        show(0.02, () => {
            if (String(c.value).length === 4) {
                extrude(
                    String(c.value).slice(0, 2),
                    182,
                    435,
                    150,
                    P[2],
                    P[3],
                    -0.12,
                    25
                );
                extrude(
                    String(c.value).slice(2),
                    347,
                    552,
                    150,
                    P[2],
                    P[3],
                    0.09,
                    25
                );
            } else
                fit(String(c.value), 270, 543, 145, 470, P[2], 900, 'center');
            block(title, 34, 657, 55, 472, 3);
            block(note, 34, 837, 23, 472, 3, 600);
        });
    } else if (c.kind === 'end') {
        deco(c.shape, local, 155, 510, 2.6);
        show(0.1, () => {
            block(title, 34, 585, 61, 472, 3);
            block(note, 34, 793, 25, 472, 4, 500);
        });
    } else if (c.kind === 'metric') {
        deco(c.shape, local, 370, 548, 2.55);
        show(0.05, () => block(title, 34, 208, 47, 472, 3));
        show(0.12, () => {
            let v =
                typeof c.value === 'number'
                    ? ru(c.value * ease(local / 1.05))
                    : String(c.value); // shadow + readable foreground on a translucent plate
            rr(34, 557, 472, 174, 28, P[0] + 'dd');
            fit(v, 270, 680, 133, 438, P[2], 900, 'center');
        });
        show(0.5, () => block(note, 34, 816, 23, 472, 4, 600));
    } else if (c.kind === 'quote') {
        deco(c.shape, local, 490, 612, 1.55);
        show(0.03, () => block(title, 34, 218, 49, 472, 5));
        show(0.15, () => {
            rr(34, 621, 472, 120, 24, P[0] + 'ee');
            fit(String(c.value), 270, 699, 70, 430, P[2], 900, 'center');
        });
        show(0.5, () => block(note, 34, 821, 23, 472, 3, 600));
    } else if (c.kind === 'bars') {
        show(0.02, () => block(title, 34, 207, 43, 472, 3));
        let r = c.rows || [],
            mx = Math.max(1, ...r.map((x) => x[1]));
        let step = Math.min(96, 425 / Math.max(1, r.length)),
            start = 365;
        r.forEach(([label, v, author], j) =>
            show(0.12 + j * 0.09, () => {
                let y = start + j * step,
                    fs = r.length > 5 ? 19 : 23;
                fit(
                    aliases.get(author) || String(label),
                    34,
                    y,
                    fs,
                    342,
                    P[2],
                    700
                );
                text(ru(v), 506, y, fs, P[2], 800, 'right');
                rr(34, y + 10, 472, 14, 7, P[2] + '33');
                rr(
                    34,
                    y + 10,
                    ((472 * v) / mx) * ease((local - 0.12 - j * 0.09) / 0.65),
                    14,
                    7,
                    P[2]
                );
            })
        );
        show(0.4, () => block(note, 34, 828, 21, 472, 3, 600));
    } else if (c.kind === 'chart') {
        show(0.03, () => block(title, 34, 208, 47, 472, 3));
        let r = c.rows || [],
            mx = Math.max(1, ...r.map((x) => x[1])),
            w = 472 / Math.max(r.length, 1);
        r.forEach(([label, v], j) => {
            let h = ((290 * v) / mx) * ease((local - 0.1 - j * 0.025) / 0.85),
                x = 34 + j * w;
            rr(x + 2, 720 - h, w - 4, h, 5, P[2]);
            if (r.length <= 12) {
                text(label, x + w / 2, 746, 14, P[2], 600, 'center');
                if (v && w > 30)
                    text(ru(v), x + w / 2, 710 - h, 12, P[2], 700, 'center');
            } else if (
                j === 0 ||
                j === r.length - 1 ||
                j % Math.ceil(r.length / 6) === 0
            )
                text(label, x + w / 2, 746, 11, P[2], 600, 'center');
        });
        show(0.5, () => block(note, 34, 823, 23, 472, 3, 600));
    }
    // Story chrome: no player controls, same frame in exported video.
    for (let j = 0; j < cards.length; j++) {
        let w = (472 - (cards.length - 1) * 5) / cards.length,
            x = 34 + j * (w + 5);
        rr(x, 24, w, 4, 2, P[2] + '55');
        if (j <= i) rr(x, 24, w * (j < i ? 1 : clamp(local / dur)), 4, 2, P[2]);
    }
    const titleText = $('videoTitle').value.trim();
    if (titleText) fit(titleText, 34, 62, 15, 365, P[2], 800);
    text(
        `${String(i + 1).padStart(2, '0')} / ${cards.length}`,
        506,
        62,
        14,
        P[2],
        700,
        'right'
    );
    fit(c.tag || MODES[mode].label, 34, 132, 15, 472, P[2], 700);
    drawFooter(stats.period);
    return i;
}
// MODULE 4: app state and local file loading.
function status(id, msg, error = false) {
    $(id).textContent = msg;
    $(id).classList.toggle('error', error);
}
function modeSet(m) {
    mode = m;
    document.querySelectorAll('.mode').forEach((b) => {
        b.classList.toggle('active', b.dataset.mode === m);
        b.setAttribute('aria-pressed', String(b.dataset.mode === m));
    });
}
let request = 0;
const aliases = new Map();
const customTitles = new Map();
function defaultTitle() {
    if (mode === 'love') return 'Наш год ❤️';
    if (mode === 'friends') return 'Наш год в Telegram';
    return stats.name;
}
$('videoTitle').oninput = () => {
    customTitles.set(mode, $('videoTitle').value);
    pause();
};
function showNames(open) {
    $('namePanel').hidden = !open;
    $('names').setAttribute('aria-expanded', String(open));
    $('nameRows').replaceChildren();
    if (!open || !stats) return;
    const rows = document.createDocumentFragment();
    function addRow(key, original) {
        const row = document.createElement('tr');
        const label = document.createElement('th');
        label.scope = 'row';
        label.textContent = original;
        const cell = document.createElement('td');
        const input = document.createElement('input');
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.maxLength = 80;
        input.placeholder = original;
        input.value = aliases.get(key) || '';
        input.setAttribute('aria-label', 'В видео вместо ' + original);
        input.oninput = () => {
            if (input.value.trim()) aliases.set(key, input.value.trim());
            else aliases.delete(key);
            pause();
            const i = cards.findIndex((c) => c.rows?.some((r) => r[2] === key));
            if (i >= 0) seek((i * D) / cards.length + 1.6);
        };
        cell.append(input);
        row.append(label, cell);
        rows.append(row);
    }
    for (const person of stats.people) addRow(person.id, person.name);
    $('nameRows').append(rows);
}
$('names').onclick = () => showNames($('namePanel').hidden);
function applyStory() {
    renderMode = mode;
    $('videoTitle').value = customTitles.get(mode) ?? defaultTitle();
    cards = makeStories(stats, renderMode);
    baseCards = structuredClone(cards);
    $('editorPanel').hidden = false;
    status(
        'analysisStatus',
        `${stats.first} — ${stats.last} · Сообщений — ${ru(stats.n)} · Карточек — ${cards.length}`
    );
    if ((mode === 'love' || mode === 'friends') && stats.participants !== 2)
        status(
            'analysisStatus',
            `Найдено авторов: ${stats.participants}. Для чатов не из двух человек лучше режим группы.`,
            true
        );
    renderEditor();
    pos = 0;
    update();
    unlock();
    status('hint', 'Проверьте карточки перед публикацией. Видео без звука.');
}
function createWorker(demo) {
    let first = true;
    const w = new Worker(new URL('./analysis.worker.js', import.meta.url), {
        type: 'module',
    });
    w.onmessage = ({ data: d }) => {
        if (worker !== w || (d.request !== undefined && d.request !== request))
            return;
        if (d.cmd === 'loaded') {
            chatList = d.chats;
            loaded = true;
            $('chat').replaceChildren();
            for (const c of chatList) {
                let o = document.createElement('option');
                o.value = c.i;
                o.textContent = c.name;
                $('chat').append(o);
            }
            $('chatField').hidden = chatList.length === 1;
            setChat();
            status(
                'fileStatus',
                `${sourceName} · ${chatList.length === 1 ? 'Записей в файле — ' + ru(chatList[0].count) : 'Чатов — ' + chatList.length}`
            );
            if (!demo) track('file_loaded');
        } else if (d.cmd === 'result') {
            track(demo ? 'demo_ready' : 'story_ready');
            stats = d.stats;
            applyStory();
            showNames(!$('namePanel').hidden);
            if (first && demo) {
                if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
                    start(0);
                if (matchMedia('(max-width: 800px)').matches)
                    $('preview').scrollIntoView({ block: 'start' });
            }
            first = false;
        } else if (d.cmd === 'error') {
            track('analysis_error');
            status(loaded ? 'analysisStatus' : 'fileStatus', d.message, true);
            unlock();
        }
    };
    w.onerror = (e) => {
        status('fileStatus', 'Ошибка Web Worker: ' + e.message, true);
    };
    return w;
}
function setChat() {
    let c = chatList.find((c) => c.i === +$('chat').value);
    if (!c) return;
    $('year').replaceChildren();
    for (let year of [...c.years, 'all']) {
        let o = document.createElement('option');
        o.value = year;
        o.textContent = year === 'all' ? 'Вся история' : year;
        $('year').append(o);
    }
    $('year').disabled = !c.years.length;

    modeSet(
        /channel/.test(c.type || '')
            ? 'channel'
            : /personal|bot/.test(c.type || '')
              ? 'friends'
              : 'group'
    );
    customTitles.clear();
    $('videoTitle').value = '';
    aliases.clear();
    showNames(false);
    generateStory();
}
function load(file, demo = false) {
    if (!file || recording) return;
    pause();
    worker?.terminate();
    loaded = false;
    cards = [];
    baseCards = [];
    stats = null;
    pos = 0;
    $('editorPanel').hidden = true;
    customTitles.clear();
    $('videoTitle').value = '';
    aliases.clear();
    showNames(false);
    $('year').disabled = true;
    $('chatField').hidden = true;
    unlock();
    update();
    $('editor').replaceChildren();
    $('chat').replaceChildren();
    $('year').replaceChildren();
    status('analysisStatus', '');
    status('hint', 'Видео без звука · 60 секунд');
    isDemo = demo;
    sourceName = file.name;
    status(
        'fileStatus',
        `Читаем ${file.name} (${(file.size / 1048576).toFixed(1)} МБ)…`
    );
    worker = createWorker(demo);
    worker.postMessage({ cmd: 'load', file });
}
$('file').onchange = (e) => {
    let f = e.target.files[0];
    load(f);
    e.target.value = '';
};
$('drop').ondragover = (e) => {
    e.preventDefault();
    $('drop').classList.add('drag');
};
$('drop').ondragleave = () => $('drop').classList.remove('drag');
$('drop').ondrop = (e) => {
    e.preventDefault();
    $('drop').classList.remove('drag');
    load(e.dataTransfer.files[0]);
};

$('chat').onchange = setChat;
$('modes').onclick = (e) => {
    const b = e.target.closest('[data-mode]');
    if (!b || recording || mode === b.dataset.mode) return;
    pause();
    modeSet(b.dataset.mode);
    if (stats) applyStory();
};
$('theme').onchange = () => {
    theme = $('theme').value;
    update();
};
$('quotes').onchange = $('year').onchange = generateStory;
$('demo').onclick = () => {
    const messages = Array.from({ length: 365 }, (_, day) =>
        Array.from({ length: 1 + (day % 17) }, (_, j) => ({
            type: 'message',
            date: new Date(Date.UTC(2026, 0, 1 + day, j + 6)).toISOString(),
            from: ['Саша', 'Лена'][(day + j) % 2],
            text: ['Ахаха 😂', 'Спасибо ❤️', 'Когда увидимся?', 'В субботу!'][
                j % 4
            ],
        }))
    ).flat();
    load(
        new File(
            [
                JSON.stringify({
                    name: 'Демо · Друзья',
                    type: 'personal_chat',
                    messages,
                }),
            ],
            'Демо'
        ),
        true
    );
};

function generateStory() {
    if (!loaded || recording) return;
    pause();
    cards = [];
    baseCards = [];
    stats = null;
    pos = 0;
    $('editorPanel').hidden = true;
    $('editor').replaceChildren();
    $('nameRows').replaceChildren();
    unlock();
    update();
    status('analysisStatus', 'Считаем статистику…');
    worker.postMessage({
        cmd: 'analyze',
        request: ++request,
        index: +$('chat').value,
        year: $('year').value,
        opts: { quotes: $('quotes').checked },
    });
}
function renderEditor() {
    let el = $('editor');
    el.replaceChildren();
    $('count').textContent = cards.length;
    cards.forEach((c, i) => {
        let row = document.createElement('div');
        row.className = 'editrow';
        let label = document.createElement('button'),
            b = document.createElement('strong'),
            sm = document.createElement('small');
        b.textContent = `${String(i + 1).padStart(2, '0')} · ${c.title}`;
        sm.textContent =
            typeof c.value === 'number' ? ru(c.value) : c.value || c.tag;
        label.append(b, sm);
        label.onclick = () => {
            track('card_preview');
            pause();
            seek((60 / cards.length) * i + 1.5);
        };
        let controls = document.createElement('div');
        function action(t, fn, disabled = false) {
            let b = document.createElement('button');
            b.title = {
                '↑': 'Выше',
                '↓': 'Ниже',
                '✎': 'Изменить',
                '×': 'Удалить',
            }[t];
            b.textContent = t;
            b.disabled = disabled;
            b.onclick = () => {
                track(
                    {
                        '↑': 'card_up',
                        '↓': 'card_down',
                        '✎': 'card_edit',
                        '×': 'card_remove',
                    }[t]
                );
                fn();
            };
            controls.append(b);
            return b;
        }
        action('↑', () => move(i, -1), i === 0);
        action('↓', () => move(i, 1), i === cards.length - 1);
        action('✎', () => {
            let f = row.querySelector('.editform');
            if (f) {
                f.remove();
                return;
            }
            pause();
            seek((i * 60) / cards.length + 1.5);
            f = document.createElement('div');
            f.className = 'editform';
            for (const field of ['title', 'note']) {
                let x = document.createElement(
                    field === 'note' ? 'textarea' : 'input'
                );
                x.value = c[field];
                x.setAttribute(
                    'aria-label',
                    field === 'title' ? 'Заголовок' : 'Подпись'
                );
                x.maxLength = field === 'title' ? 140 : 180;
                x.oninput = () => {
                    c[field] = x.value;
                    b.textContent = `${String(i + 1).padStart(2, '0')} · ${c.title}`;
                    update();
                };
                f.append(x);
            }
            row.append(f);
        });
        action(
            '×',
            () => {
                if (cards.length <= 2) return;
                cards.splice(i, 1);
                renderEditor();
                seek((Math.min(i, cards.length - 1) * 60) / cards.length + 0.7);
            },
            cards.length <= 2
        );
        row.append(label, controls);
        el.append(row);
    });
}
function move(i, d) {
    [cards[i], cards[i + d]] = [cards[i + d], cards[i]];
    renderEditor();
    seek(((i + d) * 60) / cards.length + 0.7);
}
$('restore').onclick = () => {
    cards = structuredClone(baseCards);
    renderEditor();
    seek(0);
};
function update() {
    let i = frame(
        !playing && !recording && pos === 0 && cards.length ? 0.9 : pos
    );
    $('seek').value = pos;
    let s = Math.floor(pos);
    $('clock').textContent =
        `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} / 1:00`;
    $('page').textContent = cards.length
        ? `${i + 1} / ${cards.length} · 1080p`
        : '9:16 · 1080p';
    $('pause').textContent = playing
        ? 'Пауза'
        : pos && pos < D
          ? 'Продолжить'
          : '▶ Старт';
}
function tick(now) {
    if (!playing) return;
    pos = Math.min(D, (now - origin) / 1000);
    update();
    if (recording) {
        $('progress').value = pos;
        const label = 'Запись видео · ' + Math.floor((pos / D) * 100) + '%';
        if ($('recordingLabel').textContent !== label)
            $('recordingLabel').textContent = label;
    }
    if (pos >= D) {
        playing = false;
        update();
        if (recording && rec?.state === 'recording') rec.stop();
        return;
    }
    raf = requestAnimationFrame(tick);
}
function start(from = pos) {
    if (!cards.length) return;
    cancelAnimationFrame(raf);
    pos = from >= 60 ? 0 : from;
    playing = true;
    origin = performance.now() - pos * 1000;
    update();
    raf = requestAnimationFrame(tick);
}
function pause() {
    if (recording) return;
    playing = false;
    cancelAnimationFrame(raf);
    update();
}
function seek(p) {
    if (recording || !cards.length) return;
    pos = clamp(p, 0, 60);
    if (playing) origin = performance.now() - pos * 1000;
    update();
}
function toggle() {
    if (!recording && cards.length) playing ? pause() : start();
}
function skip(d) {
    if (!cards.length) return;
    seek(
        (clamp(slideIndex(pos) + d, 0, cards.length - 1) * 60) / cards.length +
            (playing ? 0.04 : 1.5)
    );
}
$('play').onclick = () => {
    if (!recording) start(0);
};
$('pause').onclick = toggle;
$('prev').onclick = () => skip(-1);
$('next').onclick = () => skip(1);
$('seek').oninput = (e) => seek(+e.target.value);
canvas.onclick = toggle;
$('exitFull').onclick = () => $('stage').classList.remove('fakefull');
canvas.ondblclick = () => $('stage').classList.remove('fakefull');
$('full').onclick = async () => {
    try {
        if ($('stage').classList.contains('fakefull'))
            $('stage').classList.remove('fakefull');
        else if (document.fullscreenElement) await document.exitFullscreen();
        else await $('stage').requestFullscreen();
    } catch {
        $('stage').classList.add('fakefull');
    }
};
window.addEventListener('keydown', (e) => {
    if (
        /INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A/.test(
            document.activeElement?.tagName
        )
    )
        return;
    if (e.key === 'Escape') $('stage').classList.remove('fakefull');
    if (e.code === 'Space') {
        e.preventDefault();
        toggle();
    }
    if (e.key === 'ArrowRight') skip(1);
    if (e.key === 'ArrowLeft') skip(-1);
});
let tx = 0;
canvas.addEventListener(
    'touchstart',
    (e) => (tx = e.changedTouches[0].clientX),
    { passive: true }
);
canvas.addEventListener(
    'touchend',
    (e) => {
        let dx = e.changedTouches[0].clientX - tx;
        if (Math.abs(dx) > 40) skip(dx > 0 ? -1 : 1);
    },
    { passive: true }
);
// MODULE 5: real H.264/MP4 recording, never rename WebM to MP4.
const types = {
    mp4: [
        'video/mp4;codecs=avc1.420034',
        'video/mp4;codecs=avc1.4d0034',
        'video/mp4;codecs=avc1.640034',
        'video/mp4;codecs=avc1',
    ],
    webm: ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'],
};
function unlock() {
    $('demo').disabled = false;
    $('editorPanel').inert = false;
    for (let id of ['play', 'pause', 'prev', 'next', 'seek', 'record', 'webm'])
        $(id).disabled = !cards.length;
    for (let id of ['file', 'theme', 'quotes', 'chat']) $(id).disabled = false;
    $('names').disabled = !stats?.people.length;
    $('namePanel').inert = false;
    $('year').disabled = !loaded;

    document.querySelectorAll('.mode').forEach((b) => (b.disabled = false));
    $('editorPanel').classList.remove('loading');
    $('drop').classList.remove('loading');
}
function lock() {
    $('namePanel').inert = true;
    $('exports').hidden = true;
    $('recordingPanel').hidden = false;
    $('progress').value = 0;
    status('hint', 'Не сворачивайте вкладку до окончания записи.');
    $('cancel').focus({ preventScroll: true });
    $('demo').disabled = true;
    $('editorPanel').inert = true;
    for (let id of [
        'play',
        'pause',
        'prev',
        'next',
        'seek',
        'record',
        'webm',
        'file',
        'theme',
        'names',
        'quotes',
        'chat',
        'year',
    ])
        $(id).disabled = true;
    document.querySelectorAll('.mode').forEach((b) => (b.disabled = true));
    $('editorPanel').classList.add('loading');
    $('drop').classList.add('loading');
}
$('cancel').onclick = () => {
    if (!recording) return;
    if (rec.state !== 'inactive') rec.stop();
    pos = 0;
    finish();
    status('hint', 'Запись отменена. Карточки и настройки сохранены.');
};
function finish() {
    rec = null;
    $('exports').hidden = false;
    $('recordingPanel').hidden = true;
    recording = false;
    playing = false;
    cancelAnimationFrame(raf);
    stream?.getTracks().forEach((x) => x.stop());
    stream = null;
    unlock();
    update();
}
function record(format) {
    if (recording || !cards.length) return;
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
        status(
            'hint',
            'Запись не поддерживается. Откройте Chrome или Edge на компьютере.',
            true
        );
        return;
    }
    let supported = types[format].filter((x) =>
        MediaRecorder.isTypeSupported(x)
    );
    if (!supported.length) {
        status(
            'hint',
            format === 'mp4'
                ? 'H.264 недоступен. Попробуйте актуальный Chrome/Edge или сохраните WebM.'
                : 'WebM не поддерживается этим браузером.',
            true
        );
        return;
    }
    pause();
    const chunks = [];
    try {
        pos = 0;
        update();
        stream = canvas.captureStream(30);
        rec = null;
        for (let mime of supported) {
            try {
                rec = new MediaRecorder(stream, {
                    mimeType: mime,
                    videoBitsPerSecond: 10000000,
                });
                break;
            } catch {}
        }
        if (!rec) throw Error('Кодировщик недоступен');
        const session = rec;
        rec.ondataavailable = (e) => {
            if (e.data.size) chunks.push(e.data);
        };
        rec.onerror = () => {
            if (rec !== session) return;
            finish();
            status('hint', 'Ошибка записи видео.', true);
        };
        rec.onstop = async () => {
            if (rec !== session) return;
            try {
                let blob = new Blob(chunks, { type: 'video/' + format }),
                    h = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
                if (rec !== session) return;
                if (
                    blob.size < 100 ||
                    (format === 'mp4'
                        ? String.fromCharCode(...h.slice(4, 8)) !== 'ftyp'
                        : !(
                              h[0] === 0x1a &&
                              h[1] === 0x45 &&
                              h[2] === 0xdf &&
                              h[3] === 0xa3
                          ))
                )
                    throw Error('Некорректный контейнер');
                let url = URL.createObjectURL(blob),
                    a = document.createElement('a');
                a.href = url;
                a.download = `telegram-wrapped-${stats.period.replace(/[^\d–-]/g, '') || 'story'}.${format}`;
                document.body.append(a);
                a.click();
                track(format === 'mp4' ? 'mp4_download' : 'webm_download');
                if (!isDemo)
                    track(format === 'mp4' ? 'user_mp4_download' : 'user_webm_download');
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 120000);
                status(
                    'hint',
                    `${format.toUpperCase()} готов · ${(blob.size / 1048576).toFixed(1)} МБ. Проверьте загрузки.`
                );
            } catch (e) {
                status(
                    'hint',
                    'Не удалось сохранить видео: ' + e.message,
                    true
                );
            } finally {
                if (rec === session) finish();
            }
        };
        recording = true;
        lock();
        rec.start(1000);
        start(0);
    } catch (e) {
        finish();
        status('hint', 'Не удалось начать запись: ' + e.message, true);
    }
}
$('record').onclick = () => record('mp4');
$('webm').onclick = () => record('webm');

modeSet('channel');
update();
