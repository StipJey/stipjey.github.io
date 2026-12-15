let chats = [];
const flat = (x) =>
    typeof x === 'string'
        ? x
        : Array.isArray(x)
          ? x.map(flat).join('')
          : x && typeof x.text === 'string'
            ? x.text
            : '';
const inc = (m, k, n = 1) => m.set(k, (m.get(k) || 0) + n),
    rank = (m) =>
        [...m].sort(
            (a, b) =>
                b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'ru')
        );
const num = (x) => (Number.isFinite(+x) && +x > 0 ? Math.floor(+x) : 0);
const stamp = (m) => {
    if (
        typeof m.date === 'string' &&
        /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(m.date)
    ) {
        let d = Date.parse(m.date.slice(0, 19) + 'Z');
        if (Number.isFinite(d)) return d;
    }
    return num(m.date_unixtime) * 1000 || NaN;
};
const clean = (s) =>
    String(s || '')
        .replace(/\s+/g, ' ')
        .trim();
const trunc = (s, n = 135) => {
    let a = Array.from(clean(s));
    return a.length > n ? a.slice(0, n - 1).join('') + '…' : a.join('');
};
const days = (t) => new Date(t).toISOString().slice(0, 10),
    dateFmt = (d) =>
        d ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : '';
const stop = new Set(
    'это как что так вот или для уже еще ещё если когда где кто чем над под про все всё очень просто тоже только меня тебя тебе мне ему она они оно был была были быть есть нет да не ну на по из от до за то же бы мы вы вас нам вам наш ваш моя твоя мой твой свои себя его ее её их там тут здесь потом сейчас теперь можно надо хочу буду будет было раз два три такой такая такие которые который потому поэтому почему хотя чтобы чтоб этот эта эти того того того типа типа типа вообще реально короче прям значит вроде кажется может могу можешь должен должна должны ааа ага угу ок окей ладно хорошо спасибо привет пока http https www com telegram tme'.split(
        ' '
    )
);
const words = (s) =>
    s
        .toLowerCase()
        .replace(/https?:\/\/\S+|@[\p{L}\p{N}_]+/gu, ' ')
        .match(/[\p{L}]{2,}/gu) || [];
const emojiRE =
    /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*/gu;
const lex = {
    love: /(?:^|[^\p{L}])(?:я тебя люблю|люблю тебя очень|люблю тебя|тебя люблю|я тебя обожаю|обожаю тебя|люблю|обожаю)(?=$|[^\p{L}])/giu,
    care: /(?:^|[^\p{L}])(?:как ты|как себя чувствуешь|береги себя|ты как|всё хорошо\?|все хорошо\?|ты в порядке)(?=$|[^\p{L}])/giu,
    greet: /(?:^|[^\p{L}])(?:доброе утро|с добрым утром|доброй ночи|спокойной ночи|сладких снов)(?=$|[^\p{L}])/giu,
    laugh: /(?:ха){2,}|(?:ах){2,}|[😂🤣😁😆]/giu,
    thanks: /(?:^|[^\p{L}])(?:спасибо|спасибочки|благодарю|спасиб)(?=$|[^\p{L}])/giu,
    plans: /(?:^|[^\p{L}])(?:давай встретимся|когда увидимся|куда пойдём|куда пойдем|го гулять|погнали|го в|давай сходим|давай поедем|встретимся)(?=$|[^\p{L}])/giu,
    work: /(?:^|[^\p{L}])(?:созвон|созвоне|митинг|встреча|дедлайн|релиз|деплой|пулл реквест|ревью|таска|задача)(?=$|[^\p{L}])/giu,
};
function normalize(c) {
    return c.messages
        .filter((m) => m && m.type === 'message' && Number.isFinite(stamp(m)))
        .map((m) => ({ raw: m, t: stamp(m) }))
        .sort((a, b) => a.t - b.t);
}
function calc(c, year, opts) {
    const all = normalize(c),
        ms = all.filter(
            (x) => year === 'all' || days(x.t).startsWith(year + '-')
        );
    if (!ms.length) throw Error('За выбранный период нет сообщений.');
    const S = {
        name: opts.anon ? '' : trunc(c.name, 80),
        type: c.type || '',
        period:
            year === 'all'
                ? days(ms[0].t).slice(0, 4) === days(ms.at(-1).t).slice(0, 4)
                    ? days(ms[0].t).slice(0, 4)
                    : days(ms[0].t).slice(0, 4) +
                      '–' +
                      days(ms.at(-1).t).slice(0, 4)
                : year,
        first: dateFmt(days(ms[0].t)),
        last: dateFmt(days(ms.at(-1).t)),
        n: ms.length,
        days: 0,
        streak: 0,
        words: 0,
        chars: 0,
        night: 0,
        photos: 0,
        voice: 0,
        voiceSec: 0,
        videos: 0,
        videoNotes: 0,
        stickers: 0,
        gifs: 0,
        links: 0,
        forwards: 0,
        replies: 0,
        react: 0,
        reacted: 0,
        paid: 0,
        custom: 0,
        polls: [],
        pollVoters: 0,
        longest: null,
        topPosts: [],
        topPlain: null,
        topLaugh: null,
        topFire: null,
        lex: {},
        people: [],
        reactEmoji: [],
        emoji: [],
        terms: [],
        phrases: [],
        month: [],
        hours: [],
        weekday: [],
        peakDay: null,
        participants: 0,
    };
    const dates = new Map(),
        months = new Map(),
        hours = new Map(),
        week = new Map(),
        people = new Map(),
        reactions = new Map(),
        emojis = new Map(),
        terms = new Map(),
        phrases = new Map();
    let prev = null;
    const authors = new Map();
    for (const { raw: m } of ms) {
        let k = String(m.from_id || m.from || '');
        if (k && !authors.has(k))
            authors.set(
                k,
                opts.anon
                    ? 'Участник ' + (authors.size + 1)
                    : trunc(m.from || 'Участник ' + (authors.size + 1), 32)
            );
    }
    for (const { raw: m, t } of ms) {
        const d = new Date(t),
            day = days(t),
            hour = d.getUTCHours(),
            k = String(m.from_id || m.from || ''),
            txt = flat(m.text) || flat(m.text_entities) || flat(m.rich_message),
            own = !m.forwarded_from && !m.forwarded_from_id,
            w = words(txt),
            mt = m.media_type || '',
            es = txt.match(emojiRE) || [];
        let p = people.get(k);
        if (!p && k) {
            p = {
                name: authors.get(k),
                n: 0,
                starts: 0,
                night: 0,
                voice: 0,
                photos: 0,
                replies: 0,
                words: 0,
                laugh: 0,
                thanks: 0,
            };
            people.set(k, p);
        }
        inc(dates, day);
        inc(months, day.slice(0, 7));
        inc(hours, hour);
        inc(week, d.getUTCDay());
        S.words += w.length;
        S.chars += Array.from(txt).length;
        if (p) {
            p.n++;
            p.words += w.length;
            if (prev === null || t - prev >= 28800000) p.starts++;
        }
        prev = t;
        if (hour < 6) {
            S.night++;
            if (p) p.night++;
        }
        if (m.photo) {
            S.photos++;
            if (p) p.photos++;
        }
        if (mt === 'voice_message') {
            S.voice++;
            S.voiceSec += num(m.duration_seconds);
            if (p) p.voice++;
        }
        if (mt === 'video_file') S.videos++;
        if (mt === 'video_message') S.videoNotes++;
        if (mt === 'sticker') S.stickers++;
        if (mt === 'animation') S.gifs++;
        if (m.reply_to_message_id != null) {
            S.replies++;
            if (p) p.replies++;
        }
        if (!own) S.forwards++;
        const links = txt.match(/https?:\/\/[^\s]+/gi) || [];
        S.links += links.length;
        if (own) {
            for (const [key, re] of Object.entries(lex)) {
                let n = (txt.match(re) || []).length;
                S.lex[key] = (S.lex[key] || 0) + n;
                if (p && ['laugh', 'thanks'].includes(key)) p[key] += n;
            }
            for (const e of es) inc(emojis, e.replace(/\uFE0F/g, ''));
            if (opts.quotes && !opts.anon) {
                for (const word of w)
                    if (
                        word.length >= 4 &&
                        !stop.has(word) &&
                        word.length <= 28
                    )
                        inc(terms, word);
                for (let i = 0; i < w.length - 1; i++) {
                    let a = w[i],
                        b = w[i + 1];
                    if (
                        a.length >= 3 &&
                        b.length >= 3 &&
                        !stop.has(a) &&
                        !stop.has(b) &&
                        a.length + b.length < 38
                    )
                        inc(phrases, a + ' ' + b);
                }
            }
        }
        let r = 0,
            paid = 0,
            laugh = 0,
            fire = 0;
        for (const x of Array.isArray(m.reactions) ? m.reactions : []) {
            let n = num(x.count);
            r += n;
            if (x.type === 'paid') paid += n;
            else if (x.type === 'custom_emoji') S.custom += n;
            else if (typeof x.emoji === 'string') {
                let e = x.emoji.replace(/\uFE0F/g, '');
                inc(reactions, e, n);
                if (['😁', '😂', '🤣', '😆'].includes(e)) laugh += n;
                if (e === '🔥') fire += n;
            }
        }
        S.react += r;
        S.paid += paid;
        if (r) S.reacted++;
        const firstBold = Array.isArray(m.text)
            ? m.text.find((x) => x && x.type === 'bold')
            : null;
        let title =
            opts.quotes && !opts.anon
                ? trunc(firstBold?.text || txt.split('\n')[0] || txt, 100)
                : 'Сообщение от ' + dateFmt(day);
        if (!title) title = 'Сообщение от ' + dateFmt(day);
        const rec = {
            title,
            n: r,
            paid,
            laugh,
            fire,
            date: dateFmt(day),
            words: w.length,
        };
        if (r) {
            S.topPosts.push(rec);
            if (!S.topPlain || r - paid > S.topPlain.n - S.topPlain.paid)
                S.topPlain = rec;
            if (!S.topLaugh || laugh > S.topLaugh.laugh) S.topLaugh = rec;
            if (!S.topFire || fire > S.topFire.fire) S.topFire = rec;
        }
        if (!S.longest || w.length > S.longest.words) S.longest = rec;
        if (m.poll && typeof m.poll === 'object') {
            let q = m.poll,
                answers = (Array.isArray(q.answers) ? q.answers : [])
                    .map((a) => [
                        opts.anon || !opts.quotes
                            ? 'Вариант ' + (q.answers.indexOf(a) + 1)
                            : trunc(flat(a.text), 62),
                        num(a.voters),
                    ])
                    .sort((a, b) => b[1] - a[1]);
            let total = num(q.total_voters);
            S.pollVoters += total;
            S.polls.push({
                q:
                    opts.anon || !opts.quotes
                        ? 'Опрос от ' + dateFmt(day)
                        : trunc(flat(q.question), 100),
                date: dateFmt(day),
                total,
                answers,
                multi: answers.reduce((a, b) => a + b[1], 0) > total,
            });
        }
    }
    S.people = [...people.values()].sort((a, b) => b.n - a.n);
    S.participants = S.people.length;
    S.days = dates.size;
    let run = 0,
        last = -Infinity;
    for (let day of [...dates.keys()].sort()) {
        let x = Date.parse(day) / 86400000;
        run = x === last + 1 ? run + 1 : 1;
        S.streak = Math.max(S.streak, run);
        last = x;
    }
    let pd = rank(dates)[0];
    S.peakDay = [dateFmt(pd[0]), pd[1]];
    S.reactEmoji = rank(reactions).slice(0, 8);
    S.emoji = rank(emojis).slice(0, 8);
    S.hearts = [...emojis]
        .filter(([e]) =>
            [
                '❤',
                '💕',
                '💗',
                '💖',
                '💘',
                '💓',
                '💞',
                '💝',
                '🩷',
                '♥',
                '😍',
                '🥰',
                '😘',
            ].includes(e)
        )
        .reduce((a, x) => a + x[1], 0);
    S.terms = rank(terms)
        .filter((x) => x[1] >= 3)
        .slice(0, 8);
    S.phrases = rank(phrases)
        .filter((x) => x[1] >= 3)
        .slice(0, 6);
    S.topPosts = S.topPosts.sort((a, b) => b.n - a.n).slice(0, 5);
    S.polls.sort((a, b) => b.total - a.total);
    S.hours = Array.from({ length: 24 }, (_, i) => [
        String(i).padStart(2, '0'),
        hours.get(i) || 0,
    ]);
    S.weekday = [1, 2, 3, 4, 5, 6, 0].map((x, i) => [
        ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'][i],
        week.get(x) || 0,
    ]);
    const a = days(ms[0].t).slice(0, 7),
        b = days(ms.at(-1).t).slice(0, 7);
    if (year !== 'all') {
        for (let i = 1; i <= 12; i++) {
            let k = year + '-' + String(i).padStart(2, '0');
            S.month.push([k, months.get(k) || 0]);
        }
    } else {
        let [y, mo] = a.split('-').map(Number),
            end = b.split('-').map(Number);
        while (y * 12 + mo <= end[0] * 12 + end[1] && S.month.length < 1200) {
            let k = y + '-' + String(mo).padStart(2, '0');
            S.month.push([k, months.get(k) || 0]);
            if (++mo === 13) {
                mo = 1;
                y++;
            }
        }
    }
    return S;
}
self.onmessage = async ({ data: d }) => {
    try {
        if (d.cmd === 'load') {
            const obj = JSON.parse(
                (await d.file.text()).replace(/^\uFEFF/, '')
            );
            chats = Array.isArray(obj?.messages)
                ? [obj]
                : Array.isArray(obj?.chats?.list)
                  ? obj.chats.list.filter((c) => Array.isArray(c?.messages))
                  : [];
            if (!chats.length)
                throw Error(
                    'Не найдена история сообщений. Нужен JSON-экспорт Telegram Desktop.'
                );
            let out = chats
                .map((c, i) => ({
                    i,
                    name: trunc(c.name || 'Чат ' + (i + 1), 75),
                    type: c.type,
                    years: [
                        ...new Set(
                            normalize(c).map((x) => days(x.t).slice(0, 4))
                        ),
                    ]
                        .sort()
                        .reverse(),
                    count: c.messages.length,
                }))
                .filter((c) => c.years.length);
            if (!out.length)
                throw Error(
                    'В файле нет сообщений с датами. Проверьте период экспорта.'
                );
            self.postMessage({ cmd: 'loaded', chats: out });
        } else if (d.cmd === 'analyze') {
            self.postMessage({
                cmd: 'result',
                stats: calc(chats[d.index], d.year, d.opts),
            });
        }
    } catch (e) {
        self.postMessage({
            cmd: 'error',
            message:
                e instanceof SyntaxError
                    ? 'Не удалось прочитать JSON. Выберите result.json из экспорта Telegram Desktop.'
                    : e.message || 'Ошибка обработки файла',
        });
    }
};
