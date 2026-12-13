/*
  Мини-иконки оружия для HUD арсенала. Все — векторные силуэты (viewBox 40×20), дулом вправо.
  Индексы совпадают с индексами WEAPONS в game.js:
   0 пульс-пистолет · 1 дробовик · 2 энерго-винтовка · 3 ракетница · 4 шок-нож · 5 гидро-молот
   6 револьвер · 7 двустволка · 8 миниган · 9 гранатомёт · 10 плазмаган · 11 рельсотрон
   12 огнемёт · 13 тесла-пушка · 14 бензопила
  Цвета задаются классами (см. game.css, блок «иконки оружия»):
   m — светлый металл · d — тёмный металл · w — дерево/пластик · a — циан · p — фиолет · r — красный · o — оранжевый · y — жёлтый
   ln — линия-обводка без заливки (искры, дуги, трубки)
*/
const ICONS: string[] = [
  // 0 · ПУЛЬС-ПИСТОЛЕТ «СВЕРЧОК»
  `<path class="d" d="M9 9h8l-1.5 9H9.6z"/><rect class="m" x="6" y="4" width="25" height="6" rx="1.4"/>
   <rect class="d" x="30" y="3.4" width="4.4" height="7.2" rx="1"/><rect class="a" x="11" y="5.6" width="13" height="1.8" rx=".6"/>
   <path class="ln" d="M17 10.4v3.2h-3.2"/><rect class="d" x="5" y="3" width="3" height="2.4"/>`,
  // 1 · ДРОБОВИК «ШРАПНЕЛЬ»
  `<path class="w" d="M6 6.4 1 9.6l1.2 4.4 5-2.4z"/><rect class="m" x="10" y="5.4" width="29" height="2.8" rx="1"/>
   <rect class="d" x="10" y="8.8" width="24" height="2" rx="1"/><rect class="w" x="19" y="8.6" width="9" height="4" rx="1.2"/>
   <rect class="d" x="5.5" y="5" width="11" height="6.4" rx="1.2"/><path class="d" d="M10 11h4l-1.6 6h-3.4z"/>
   <rect class="y" x="36.5" y="4.6" width="1.6" height="1.2"/>`,
  // 2 · ЭНЕРГО-ВИНТОВКА «СТРЕКОЗА»
  `<path class="d" d="M8 6 2 7v5.4l6-.8z"/><rect class="m" x="7" y="6" width="20" height="5.4" rx="1.4"/>
   <rect class="d" x="26" y="7.2" width="11" height="2.4" rx=".8"/><rect class="a" x="35.4" y="6.8" width="3.2" height="3.2" rx="1"/>
   <rect class="d" x="11" y="3.6" width="10" height="2.6" rx="1"/><rect class="a" x="10.5" y="7.4" width="13" height="1.4" rx=".5"/>
   <rect class="a" x="13.5" y="11.4" width="5.4" height="5.4" rx="1"/><path class="d" d="M21.5 11.4h4l-1 5.2h-3z"/>`,
  // 3 · РАКЕТНИЦА «ГРОМ»
  `<rect class="d" x="1" y="4.4" width="4" height="8.6" rx="1"/><rect class="m" x="3" y="5.2" width="30" height="7" rx="3.4"/>
   <rect class="o" x="9.5" y="5.2" width="2.4" height="7"/><rect class="d" x="30" y="4" width="4.4" height="9" rx="1"/>
   <path class="r" d="M34 6.4 40 8.7 34 11z"/><rect class="d" x="21" y="2.6" width="5" height="2.8" rx=".8"/>
   <path class="d" d="M14 12h5l-1 6.4h-3.6z"/>`,
  // 4 · ШОК-НОЖ «ЖАЛО»
  `<path class="m" d="M14 6.6 39 10 14 13.4z"/><path class="d" d="M14 10 39 10 14 13.4z"/>
   <rect class="d" x="11" y="4.6" width="3.4" height="10.8" rx="1.2"/><rect class="w" x="2" y="7.8" width="9.4" height="4.4" rx="1.8"/>
   <path class="ln a" d="M17 10 21 8.4 23.6 11.4 27.4 9.6 31 10.2"/>`,
  // 5 · ГИДРО-МОЛОТ «ТИТАН»
  `<rect class="w" x="19" y="7.6" width="18" height="3.6" rx="1.4"/><rect class="d" x="35" y="6.8" width="4" height="5.2" rx="1.4"/>
   <rect class="m" x="3" y="2.4" width="18" height="12.4" rx="2"/><rect class="d" x="3" y="2.4" width="4" height="12.4" rx="1.6"/>
   <rect class="d" x="17" y="2.4" width="4" height="12.4" rx="1.6"/><rect class="a" x="10" y="2.4" width="3.4" height="12.4"/>`,
  // 6 · РЕВОЛЬВЕР «ШЕРИФ»
  `<rect class="m" x="16" y="4.4" width="21" height="3.6" rx="1"/><rect class="d" x="16" y="8" width="16" height="1.8" rx=".8"/>
   <rect class="d" x="35" y="3.2" width="2.2" height="1.6"/><rect class="m" x="5.5" y="4.6" width="8" height="5.6" rx="1.4"/>
   <rect class="d" x="10.4" y="3.2" width="8.6" height="7.6" rx="2.4"/><path class="d" d="M5 2.8 8.4 4.4 6 6.6z"/>
   <path class="w" d="M5.4 9.4h6.4L9.6 18.6H3.2z"/><path class="ln" d="M14 10.6v3.6h-3.4"/>`,
  // 7 · ДВУСТВОЛКА «ДУПЛЕТ»
  `<path class="w" d="M9.4 4.8 1 8v6.4l2.4 1.2 6-4.6z"/><rect class="m" x="12" y="4.6" width="27" height="2.6" rx="1"/>
   <rect class="m" x="12" y="7.4" width="27" height="2.6" rx="1"/><rect class="d" x="12" y="7" width="27" height="0.7"/>
   <rect class="w" x="18" y="10.2" width="10" height="3" rx="1.2"/><rect class="d" x="7.6" y="3.8" width="6.4" height="7.2" rx="1.2"/>
   <path class="ln" d="M12 11v3.2H9.4"/>`,
  // 8 · МИНИГАН «УРАГАН»
  `<rect class="m" x="15" y="3.6" width="23" height="1.9" rx=".8"/><rect class="m" x="15" y="6.4" width="23" height="1.9" rx=".8"/>
   <rect class="m" x="15" y="9.2" width="23" height="1.9" rx=".8"/><rect class="d" x="36" y="3.2" width="2.6" height="8.4" rx=".8"/>
   <rect class="d" x="26" y="3.2" width="2.6" height="8.4" rx=".8"/><rect class="d" x="7" y="2.6" width="10" height="10" rx="2.4"/>
   <rect class="m" x="2" y="4.8" width="6" height="5.6" rx="1.4"/><rect class="w" x="8" y="13" width="8.6" height="5" rx="1"/>
   <rect class="m" x="8.6" y="0.6" width="6" height="2.2" rx="1"/><circle class="r" cx="12" cy="7.6" r="1.5"/>`,
  // 9 · ГРАНАТОМЁТ «БАРАБАН»
  `<path class="d" d="M10 6.6 2 8.4v4.6l8-.6z"/><rect class="m" x="19" y="5.2" width="17" height="4.8" rx="1.2"/>
   <rect class="d" x="34" y="4.4" width="5" height="6.4" rx="1.2"/><rect class="o" x="24" y="5.2" width="5.4" height="4.8"/>
   <circle class="d" cx="15" cy="9" r="6.6"/><circle class="m" cx="15" cy="9" r="4.6"/>
   <circle class="d" cx="15" cy="6.2" r="1.2"/><circle class="d" cx="17.8" cy="9" r="1.2"/><circle class="d" cx="15" cy="11.8" r="1.2"/><circle class="d" cx="12.2" cy="9" r="1.2"/>
   <path class="d" d="M18 14.4h4.4l-1 5h-3.6z"/>`,
  // 10 · ПЛАЗМАГАН «НОВА»
  `<ellipse class="d" cx="14" cy="9" rx="11" ry="6.6"/><circle class="p" cx="14" cy="9" r="4.4"/>
   <circle class="m" cx="12.6" cy="7.6" r="1.4"/><rect class="m" x="22" y="6.6" width="12" height="4.8" rx="1.2"/>
   <rect class="d" x="29" y="4.4" width="2.2" height="9.2" rx=".8"/><rect class="d" x="33" y="4.8" width="2.2" height="8.4" rx=".8"/>
   <circle class="p" cx="37" cy="9" r="2.4"/><path class="d" d="M8.4 14.4h5l-1.6 5H7.4z"/>`,
  // 11 · РЕЛЬСОТРОН «ЛОНГИНУС»
  `<rect class="m" x="9" y="3.8" width="30" height="2.2" rx=".8"/><rect class="m" x="9" y="10" width="30" height="2.2" rx=".8"/>
   <rect class="a" x="9" y="6" width="30" height="4" opacity=".85"/><rect class="d" x="15" y="2.8" width="2.4" height="10.4" rx=".8"/>
   <rect class="d" x="21" y="2.8" width="2.4" height="10.4" rx=".8"/><rect class="d" x="27" y="2.8" width="2.4" height="10.4" rx=".8"/>
   <rect class="d" x="1.5" y="4.4" width="9" height="7.2" rx="1.6"/><path class="d" d="M4 11.4h5l-1 6.4H3.4z"/>`,
  // 12 · ОГНЕМЁТ «ВУЛКАН»
  `<rect class="r" x="1.5" y="2.6" width="8" height="15" rx="3.4"/><rect class="y" x="1.5" y="6.4" width="8" height="1.8"/>
   <path class="ln d" d="M9.4 13.6C13 14.4 12 10.4 14.6 9.6"/><rect class="d" x="11" y="6.4" width="11" height="5" rx="1.4"/>
   <rect class="m" x="21.5" y="7.2" width="12" height="3.4" rx="1"/><rect class="d" x="32" y="6.2" width="2.4" height="5.4" rx=".8"/>
   <path class="o" d="M34.6 9C36.6 5.4 38.6 6.4 40 9 38.6 11.6 36.6 12.6 34.6 9z"/><path class="y" d="M34.8 9C36.2 7.4 37.6 7.8 38.4 9 37.6 10.2 36.2 10.6 34.8 9z"/>
   <path class="d" d="M13.6 11.4h4l-1.2 6h-3.4z"/>`,
  // 13 · ТЕСЛА-ПУШКА «ГРОЗА»
  `<rect class="d" x="2" y="6.8" width="13" height="5.4" rx="1.6"/><rect class="a" x="14" y="8" width="17" height="3" opacity=".9"/>
   <rect class="m" x="15" y="4.8" width="3.2" height="9.4" rx="1"/><rect class="m" x="20.6" y="4.8" width="3.2" height="9.4" rx="1"/>
   <rect class="m" x="26.2" y="4.8" width="3.2" height="9.4" rx="1"/><circle class="a" cx="33.6" cy="9.6" r="3.2"/>
   <circle class="m" cx="32.8" cy="8.8" r="1"/><path class="d" d="M5.4 12h5l-1.2 6.4H4.4z"/>
   <path class="ln a" d="M35 6.8 37.4 4.2 36.2 3.4 39 .8M36.4 12 38.6 14 37.6 15"/>`,
  // 14 · БЕНЗОПИЛА «ДРУЖБА»
  `<rect class="o" x="2" y="4.6" width="14" height="10.4" rx="2.4"/><rect class="d" x="4" y="1.8" width="10" height="2.4" rx="1.2"/>
   <path class="ln d" d="M3.6 8.6C-.4 8.6-.4 14 3.4 14"/><circle class="d" cx="8.6" cy="10" r="2.6"/><circle class="m" cx="8.6" cy="10" r="1"/>
   <rect class="m" x="15" y="6.2" width="23" height="5.6" rx="2.8"/><rect class="d" x="18" y="7.8" width="17" height="2.4" rx="1.2"/>
   <path class="ln" stroke-dasharray="1.2 1.1" d="M17 6.2h19.4a2.8 2.8 0 0 1 0 5.6H17"/>`,
];

/** Ряд клавиши слота для маленького значка в углу. */
const KEYS = [2, 3, 4, 5, 1, 1, 2, 3, 4, 5, 6, 6, 7, 7, 8];

/** HTML одного слота: иконка + вертикальная шкала патронов (+ крошечный номер клавиши). */
export function slotHTML(i: number): string {
  const alt = i >= 6 && i < 14 ? "+" : "";
  return (
    `<div class="slot" id="s${i}">` +
    `<svg class="wi" viewBox="0 0 40 20" preserveAspectRatio="xMidYMid meet">${ICONS[i]}</svg>` +
    `<span class="am"><b></b></span><em class="kb">${KEYS[i]}${alt}</em></div>`
  );
}
