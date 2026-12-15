const MODES = {
    channel: {
        label: 'КАНАЛ',
        intro: 'Это наш год.',
        sub: 'Спасибо, что читаете и отвечаете.',
        end: 'Спасибо, что вы здесь.',
        bye: 'За реакции, вопросы, голоса. И за то, что просто читаете.',
        shape: 'star',
    },
    love: {
        label: 'ВДВОЁМ',
        intro: 'Наш год вдвоём.',
        sub: 'А помнишь, о чём мы переписывались?',
        end: 'Как здорово, что мы есть друг у друга.',
        bye: 'За каждое «как ты?», за шутки и за то, что мы на связи. ♥',
        shape: 'heart',
    },
    friends: {
        label: 'ДРУЗЬЯ',
        intro: 'Вот это мы поболтали.',
        sub: 'Ладно, ещё одно сообщение — и спать.',
        end: 'Так, когда увидимся?',
        bye: 'Пусть в следующем году будет ещё больше поводов увидеться.',
        shape: 'bolt',
    },
    group: {
        label: 'ГРУППА',
        intro: 'Год в нашем чате.',
        sub: 'Всем привет, есть минутка?',
        end: 'Увидимся в чате.',
        bye: 'Спасибо всем, кто писал, отвечал и просто был на связи.',
        shape: 'ring',
    },
};
const ru = (n) => Math.round(n).toLocaleString('ru-RU'),
    pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
function makeStories(s, mode) {
    const m = MODES[mode],
        c = [],
        is = mode === 'channel';
    const add = (
        id,
        score,
        kind,
        tag,
        title,
        value = '',
        note = '',
        rows = [],
        shape = m.shape
    ) => c.push({ id, score, kind, tag, title, value, note, rows, shape });
    const metric = (id, score, tag, title, value, note, shape) =>
        add(id, score, 'metric', tag, title, value, note, [], shape);
    const bars = (id, score, tag, title, rows, note, shape) =>
        add(id, score, 'bars', tag, title, '', note, rows, shape);
    const quote = (id, score, tag, title, value, note, shape) =>
        add(id, score, 'quote', tag, title, value, note, [], shape);
    const head = {
        id: 'intro',
        kind: 'cover',
        tag: m.label,
        title: m.intro,
        value: s.period,
        note: m.sub,
        shape: m.shape,
        rows: [],
    };
    const tail = {
        id: 'end',
        kind: 'end',
        tag: 'ДО НОВЫХ ВСТРЕЧ',
        title: m.end,
        value: '',
        note: m.bye,
        shape: m.shape,
        rows: [],
    };
    metric(
        'total',
        99,
        is ? 'НАША ЛЕНТА' : 'МЫ НА СВЯЗИ',
        is
            ? 'Сообщений в канале'
            : mode === 'group'
              ? 'Сообщений в нашем чате'
              : 'Сообщений друг другу',
        s.n,
        is
            ? 'Спасибо, что находили время почитать.'
            : 'И всё равно есть о чём поговорить.',
        is ? 'ring' : 'heart'
    );
    if (s.days > 1)
        metric(
            'days',
            is ? 43 : 91,
            'ДНИ НА СВЯЗИ',
            is ? 'Дней с публикациями' : 'Дней на связи',
            s.days,
            is
                ? 'Приятно, что вы заглядываете сюда.'
                : mode === 'love'
                  ? 'Как хорошо, когда можно написать друг другу.'
                  : 'Всегда найдётся повод написать.',
            'ring'
        );
    if (s.streak > 2)
        metric(
            'streak',
            is ? 35 : 87,
            'БЕЗ ПЕРЕРЫВА',
            is ? 'Дней с постами подряд' : 'Дней общения подряд',
            s.streak,
            'И так день за днём.',
            'bolt'
        );
    if (s.peakDay && s.days > 3)
        metric(
            'peak',
            60,
            'РЕКОРДНЫЙ ДЕНЬ',
            s.peakDay[0],
            s.peakDay[1],
            'В тот день чат особенно оживился.',
            'star'
        );
    if (s.month.length > 2) {
        let r =
            s.month.length <= 12
                ? s.month.map(([k, v]) => [k.slice(5), v])
                : s.month.length <= 24
                  ? s.month.map(([k, v]) => [
                        k.slice(5) + '/' + k.slice(2, 4),
                        v,
                    ])
                  : Object.entries(
                        s.month.reduce(
                            (a, [k, v]) => (
                                (a[k.slice(0, 4)] =
                                    (a[k.slice(0, 4)] || 0) + v),
                                a
                            ),
                            {}
                        )
                    ).slice(-20);
        add(
            'months',
            is ? 84 : 68,
            'chart',
            'КАЛЕНДАРЬ',
            'Когда было больше всего сообщений',
            '',
            'Помните, что тогда происходило?',
            r,
            'ring'
        );
    }
    if (s.react > 0) {
        metric(
            'react',
            is ? 98 : 67,
            'НЕ ПРОШЛО МИМО',
            is ? 'Ваших реакций' : 'Реакций',
            s.react,
            is
                ? 'Спасибо за каждый отклик.'
                : 'Иногда одного эмодзи вполне достаточно.',
            'heart'
        );
        metric(
            'coverage',
            is ? 90 : 48,
            'С ОТКЛИКОМ',
            'Сообщений с реакциями',
            `${ru(s.reacted)} / ${ru(s.n)}`,
            is
                ? `Вы откликнулись на ${pct(s.reacted, s.n)}% сообщений. Спасибо!`
                : `${pct(s.reacted, s.n)}% сообщений — с откликом.`,
            'heart'
        );
        if (s.reactEmoji.length)
            bars(
                'reactions',
                is ? 88 : 63,
                'РЕАКЦИИ ГОДА',
                'Чаще всего ставили',
                s.reactEmoji.slice(0, 5),
                'Узнаёте свои любимые?',
                'star'
            );
        if (s.paid > 0)
            metric(
                'paid',
                is ? 94 : 60,
                'ОТДЕЛЬНОЕ СПАСИБО',
                'Платных реакций',
                s.paid,
                'Спасибо, что поддерживаете канал!',
                'star'
            );
    }
    if (s.topPosts.length) {
        let p = s.topPosts[0];
        quote(
            'top',
            is ? 96 : 62,
            is ? 'ПОСТ ГОДА' : 'РЕКОРД ПО РЕАКЦИЯМ',
            p.title,
            `${ru(p.n)} реакций`,
            is ? 'Спасибо, что так поддержали этот пост.' : 'Вот это отклик!',
            'star'
        );
        if (
            s.topPlain &&
            s.topPlain.title !== p.title &&
            s.topPlain.n > s.topPlain.paid
        ) {
            let q = s.topPlain;
            quote(
                'plain',
                is ? 84 : 52,
                'ЛЮБИМЧИК ПО ЭМОДЗИ',
                q.title,
                `${ru(q.n - q.paid)} реакций`,
                'Вот что особенно зацепило.',
                'bolt'
            );
        }
        if (s.topLaugh?.laugh > 2)
            quote(
                'laughpost',
                is ? 89 : 70,
                'НАСМЕШИЛО БОЛЬШЕ ВСЕГО',
                s.topLaugh.title,
                `${ru(s.topLaugh.laugh)} реакций смеха`,
                'Кажется, стоит перечитать.',
                'star'
            );
        if (s.topFire?.fire > 3)
            quote(
                'firepost',
                is ? 86 : 60,
                'БОЛЬШЕ ВСЕГО 🔥',
                s.topFire.title,
                `${ru(s.topFire.fire)} огоньков`,
                'Вот это вы зажгли!',
                'bolt'
            );
    }
    if (s.polls.length) {
        metric(
            'polls',
            is ? 97 : 56,
            'ВЫБИРАЛИ ВМЕСТЕ',
            'Участий в опросах',
            s.pollVoters,
            'Спасибо, что делились своим мнением.',
            'star'
        );
        for (const [i, p] of [...s.polls]
            .sort((a, b) => {
                let tied = (p) =>
                    p.answers.length > 1 &&
                    p.answers[0][1] === p.answers[1][1] &&
                    p.answers[0][1] > 0
                        ? 1
                        : 0;
                return tied(b) - tied(a) || b.total - a.total;
            })
            .slice(0, is ? 3 : 1)
            .entries()) {
            if (p.answers.length < 2 || p.total < 1) continue;
            let tie =
                p.answers[0][1] === p.answers[1][1] && p.answers[0][1] > 0;
            bars(
                'poll' + i,
                is ? (tie ? 95 : 92 - i) : 50,
                'ВАШ ВЫБОР',
                p.q,
                p.answers.slice(0, 5),
                tie
                    ? 'Ну вот, оба варианта хороши!'
                    : `Голосовали ${ru(p.total)} · спасибо за ваше мнение!`,
                'ring'
            );
        }
    }
    if (!is) {
        if (s.participants > 0) {
            bars(
                'people',
                98,
                'НА СВЯЗИ',
                mode === 'group'
                    ? 'Кто писал чаще всего'
                    : 'Кто сколько написал',
                s.people
                    .slice(0, mode === 'group' ? 5 : 2)
                    .map((p) => [p.name, p.n, p.id]),
                mode === 'group'
                    ? 'Без вас чат был бы совсем другим.'
                    : 'Хорошо, что есть кому написать.',
                'ring'
            );
            let starters = [...s.people].sort((a, b) => b.starts - a.starts);
            if (starters.reduce((a, p) => a + p.starts, 0) > 3)
                bars(
                    'starts',
                    mode === 'love' ? 88 : 78,
                    'ПЕРВЫЕ СООБЩЕНИЯ',
                    'Кто чаще писал первым',
                    starters.slice(0, 5).map((p) => [p.name, p.starts, p.id]),
                    'С одного сообщения всё и начинается.',
                    'bolt'
                );
        }
        if (s.night > 1)
            metric(
                'night',
                mode === 'friends' ? 90 : 81,
                'НОЧЬЮ ТОЖЕ',
                'Сообщений ночью',
                s.night,
                'Ну всё, теперь точно спать.',
                'star'
            );
        if (s.emoji.length)
            bars(
                'emoji',
                91,
                'СЛОВА НЕ НУЖНЫ',
                'Эмодзи года',
                s.emoji.slice(0, 5),
                'Узнаёте любимые?',
                'heart'
            );
        if (s.lex.laugh > 1)
            metric(
                'laugh',
                mode === 'friends' ? 97 : 87,
                'АХАХА',
                'Смех в сообщениях',
                s.lex.laugh,
                'Пусть поводов посмеяться будет ещё больше.',
                'star'
            );
        if (mode === 'love') {
            if (s.lex.love)
                metric(
                    'love',
                    100,
                    'САМОЕ ВАЖНОЕ',
                    '«Люблю» и «обожаю»',
                    s.lex.love,
                    'Это всегда приятно услышать. И написать.',
                    'heart'
                );
            if (s.lex.greet)
                metric(
                    'greet',
                    95,
                    'С УТРА ДО НОЧИ',
                    'Добрые утра и спокойные ночи',
                    s.lex.greet,
                    'Хорошо начинать и заканчивать день с тобой.',
                    'heart'
                );
            if (s.lex.care)
                metric(
                    'care',
                    93,
                    'КАК ТЫ?',
                    'Вопросы о самочувствии',
                    s.lex.care,
                    'И так приятно, когда кто-то спрашивает.',
                    'heart'
                );
        }
        if (mode === 'friends' && s.lex.plans)
            metric(
                'plans',
                94,
                'ДАВАЙ УВИДИМСЯ',
                'Фразы о встречах',
                s.lex.plans,
                'А что, если в следующий раз собраться прямо сейчас?',
                'bolt'
            );
        if (mode === 'group') {
            metric(
                'authors',
                96,
                'НЕ ОДИН В ПОЛЕ',
                'Авторов в чате',
                s.participants,
                'Спасибо каждому, кто был на связи.',
                'ring'
            );
            if (s.replies)
                metric(
                    'reply',
                    89,
                    'В ОТВЕТ',
                    'Ответов на сообщения',
                    s.replies,
                    'Есть с кем обсудить всё на свете.',
                    'bolt'
                );
            if (s.lex.work > 3)
                metric(
                    'work',
                    72,
                    'РАБОЧИЕ СЛОВА',
                    'Рабочих слов и фраз',
                    s.lex.work,
                    'Коллеги, а давайте без созвона?',
                    'ring'
                );
        }
        if (mode === 'love') {
            let hearts = s.hearts;
            if (hearts)
                metric(
                    'hearts',
                    96,
                    'СЕРДЕЧКИ',
                    'Сердечки и поцелуи',
                    hearts,
                    'Иногда вместо тысячи слов — одно сердечко.',
                    'heart'
                );
        }
        if (s.lex.thanks)
            metric(
                'thanks',
                85,
                'ПРИЯТНЫЕ СЛОВА',
                'Слова благодарности',
                s.lex.thanks,
                'И ещё раз спасибо. Просто за то, что вы есть.',
                'heart'
            );
    }
    if (s.photos)
        metric(
            'photos',
            is ? 45 : 89,
            'В КАРТИНКАХ',
            'Фотографий в истории',
            s.photos,
            'Пора пересмотреть любимые кадры.',
            'ring'
        );
    if (s.voice)
        metric(
            'voice',
            is ? 48 : 86,
            'ГОЛОСОМ',
            'Голосовых сообщений',
            s.voice,
            s.voiceSec
                ? `Примерно ${ru(Math.round(s.voiceSec / 60))} минут голоса.`
                : 'Приятно иногда услышать знакомый голос.',
            'bolt'
        );
    if (s.videoNotes)
        metric(
            'circles',
            82,
            'КРУЖОЧКИ',
            'Видеосообщений',
            s.videoNotes,
            'Привет! Смотрите, где я.',
            'ring'
        );
    if (s.videos)
        metric(
            'videos',
            54,
            'НА ВИДЕО',
            'Видеозаписей',
            s.videos,
            'Некоторые моменты хочется пересмотреть.',
            'ring'
        );
    if (s.stickers)
        metric(
            'stickers',
            77,
            'БЕЗ СЛОВ',
            'Стикеров',
            s.stickers,
            'Иногда стикер говорит лучше слов.',
            'star'
        );
    if (s.gifs)
        metric(
            'gifs',
            65,
            'В ДВИЖЕНИИ',
            'GIF и анимаций',
            s.gifs,
            'Когда обычного эмодзи уже мало.',
            'bolt'
        );
    if (s.links)
        metric(
            'links',
            53,
            'ПОДЕЛИЛИСЬ',
            'Ссылок в сообщениях',
            s.links,
            'Смотри, что я нашёл!',
            'ring'
        );
    if (s.forwards)
        metric(
            'forwards',
            67,
            'ПЕРЕСЛАЛИ',
            'Пересланных сообщений',
            s.forwards,
            'Это точно надо кому-то показать.',
            'bolt'
        );
    if (s.terms.length)
        bars(
            'terms',
            is ? 65 : 86,
            'СЛОВЕЧКИ',
            'Частые слова',
            s.terms.slice(0, 5),
            'Какие знакомые слова!',
            'star'
        );
    if (s.phrases.length)
        bars(
            'phrases',
            is ? 62 : 87,
            'ПОВТОРЯЕМСЯ',
            'Частые сочетания',
            s.phrases.slice(0, 4),
            'У каждой переписки свои словечки.',
            'heart'
        );
    if (s.words > 0)
        metric(
            'words',
            is ? 40 : 65,
            'В СЛОВАХ',
            'Слов в сообщениях',
            s.words,
            'И сколько ещё всего осталось сказать.',
            'ring'
        );
    if (s.longest?.words > 5)
        quote(
            'longest',
            is ? 63 : 62,
            'САМЫЙ ДЛИННЫЙ ТЕКСТ',
            s.longest.title,
            `${ru(s.longest.words)} слов`,
            'Уложиться в пару слов не получилось.',
            'bolt'
        );
    if (s.n > 5) {
        let h = [...s.hours].sort((a, b) => b[1] - a[1])[0];
        metric(
            'hour',
            55,
            'ЧАС ПИК',
            `${h[0]}:00–${h[0]}:59`,
            h[1],
            'В это время чат особенно оживал.',
            'ring'
        );
        bars(
            'week',
            53,
            'РИТМ НЕДЕЛИ',
            'Когда чаще писали',
            s.weekday,
            'В любой день можно написать.',
            'star'
        );
    }
    // Prefer story arc: volume -> engagement -> themes -> highlights. Select best eligible cards only.
    const selected = c.sort((a, b) => b.score - a.score).slice(0, 14);
    const order = [
        'total',
        'days',
        'streak',
        'people',
        'authors',
        'starts',
        'react',
        'coverage',
        'reactions',
        'paid',
        'love',
        'hearts',
        'greet',
        'care',
        'thanks',
        'laugh',
        'night',
        'plans',
        'work',
        'emoji',
        'photos',
        'voice',
        'circles',
        'videos',
        'stickers',
        'gifs',
        'links',
        'forwards',
        'replies',
        'words',
        'months',
        'week',
        'hour',
        'peak',
        'polls',
        'poll0',
        'poll1',
        'poll2',
        'poll3',
        'poll4',
        'poll5',
        'terms',
        'phrases',
        'longest',
        'laughpost',
        'firepost',
        'plain',
        'top',
    ];
    selected.sort((a, b) => {
        let x = order.indexOf(a.id),
            y = order.indexOf(b.id);
        return (x < 0 ? 100 : x) - (y < 0 ? 100 : y);
    });
    return [head, ...selected, tail];
}

export { makeStories, ru, MODES };
