# Liquid Glass для Astro

Подключите `glass.css` и вызовите `mountGlass()` один раз после разбора HTML.
В проекте это делает Header.astro. Атрибут `data-glass` задаёт материал
обычного HTML-элемента. Текст, ссылки и обработчики остаются в DOM.

- `header` обновляет снимок при прокрутке. Поставьте
  `data-glass-root` на обёртку шапки, чтобы исключить её из снимка.
- Мобильное меню использует CSS backdrop-filter. Иконки и бегунок переключателя расположены на общей сетке без дополнительных холстов.
- `lens` следует за ссылками внутри `data-lens-track` при наведении и фокусе.
- `action` использует фирменную заливку, `button` преломляет фон.

Цвет и долю тонировки задают `--glass-color` и `--glass-opacity`.
Без WebGL2 остаются CSS-стили. Движок рисует видимые поверхности по событию.
Фоновый градиент анимируется отдельно, без покадрового копирования DOM.
Поэтому в покое под линзой остаётся последний снимок фона.

Файлы vendor/engine.ts и vendor/dom-snapshot.ts взяты без изменений из
[Liquid Glass UI](https://github.com/bilalgursen/liquid-glass/tree/eb79ea775ff7f099145a2731c4468dc756337fbf/src/components/liquid-glass).
Автор Bilal Abdullah Gürşen, лицензия MIT в vendor/LICENSE.
Адаптер использует параметры из glass-layer.tsx и пружины движка.
