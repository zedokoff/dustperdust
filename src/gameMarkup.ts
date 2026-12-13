import { slotHTML } from "./weaponIcons";

export const MARKUP = String.raw`<div id="wrap">
<div id="stage">
  <canvas id="view"></canvas>
  <div id="hud">
    <div id="vig"></div>
    <div id="pv" class="pv"></div><div id="fl"></div><div id="fl2"></div>
    <div id="msgs"></div>
    <canvas id="mini"></canvas>
    <div id="nav">
      <div id="navR"><i></i>
        <svg id="navA" viewBox="-50 -50 100 100"><defs>
          <linearGradient id="navG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8fffb"/><stop offset=".55" stop-color="#32f0e0"/><stop offset="1" stop-color="#0e8f88"/></linearGradient>
          <linearGradient id="navGo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c0"/><stop offset=".55" stop-color="#ffd23a"/><stop offset="1" stop-color="#d98a10"/></linearGradient>
        </defs><path d="M0,-44 L33,14 L10,6 L10,38 L-10,38 L-10,6 L-33,14 Z"/></svg>
        <div id="navH"></div>
      </div>
      <div id="navT"><span id="navK"></span><span id="navD"></span></div>
      <div id="navS"></div>
    </div>
    <div id="boss"><span id="bossLbl">ОПЕРАТОР БАШНИ</span><i><b id="bossF"></b></i><span id="bossSt"></span></div>
    <div id="lock"></div><div id="xh"></div><div id="hm"><i></i><i></i><i></i><i></i></div>
    <div id="pu"></div>
    <div id="wnm"></div>
    <div id="sawhud"><div id="shT"></div><div id="shC"></div><div id="shB"><b></b></div></div>
    <div id="empfx"></div>
    <div id="wave"><b id="wvN"></b><span id="wvS"></span></div>
    <div id="abil">
      <div class="abrow" id="abRowE"><span class="abk">F</span><span class="abn">ЭМИ-ИМПУЛЬС</span><div class="abb"><b id="abE"></b></div></div>
      <div class="abrow" id="abRowT"><span class="abk">C</span><span class="abn">ХАК-ТУРЕЛЬ</span><div class="abb"><b id="abT"></b></div></div>
      <div class="abscr">ДЕТАЛИ <b id="abS">0</b> <small id="abB"></small></div>
    </div>

    <div id="vit" class="pnl"><div class="in">
      <span class="cap">КОРПУС</span>
      <div id="pFace"><canvas id="face" width="24" height="24"></canvas></div>
      <div class="bars">
        <div class="stat hp"><div class="top"><span class="lb">ЗДОРОВЬЕ</span><span class="vl" id="vHp">100</span></div><div class="seg"><b id="hpF"></b></div></div>
        <div class="stat ar"><div class="top"><span class="lb">БРОНЯ</span><span class="vl" id="vAr">0</span></div><div class="seg"><b id="arF"></b></div></div>
      </div>
    </div></div>

    <div id="cen" class="pnl"><div class="in">
      <span class="cap">АРСЕНАЛ</span>
      <div class="keys"><i class="key y" id="kY"></i><i class="key t" id="kT"></i><i class="key r" id="kR"></i></div>
      <div class="slots">
        ${slotHTML(4)}${slotHTML(5)}
        ${slotHTML(0)}${slotHTML(6)}
        ${slotHTML(1)}${slotHTML(7)}
        ${slotHTML(2)}${slotHTML(8)}
        ${slotHTML(3)}${slotHTML(9)}
        ${slotHTML(10)}${slotHTML(11)}
        ${slotHTML(12)}${slotHTML(13)}
        ${slotHTML(14)}<i></i>
      </div>
    </div></div>

    <div id="rgt" class="pnl"><div class="in">
      <span class="cap">ОРУЖИЕ</span>
      <div id="pAm">
        <span id="wName">ПУЛЬС-ПИСТОЛЕТ «СВЕРЧОК»</span>
        <span id="vAmW" class="vl yel"><span id="vAm">50</span><small id="vRs"></small></span>
        <span id="wtag"></span>
        <span class="rbar" id="rbar"><b id="rbF"></b></span>
      </div>
      <div id="dashw" class="rdy"><span class="lb">РЫВОК</span><kbd>SHIFT</kbd><div class="dash" id="dashB"><b id="dashF"></b></div></div>
    </div></div>
  </div>

  <div class="scr show" id="scMenu">
    <div class="title">DUST CIRCUIT</div>
    <div class="sub">ШУТЕР ОТ ПЕРВОГО ЛИЦА · РОБОТЫ · ПУСТОШИ</div>
    <div class="story">Пустоши молчат, но фабрика на сигнальной башне всё ещё штампует боевых роботов. Ты — разведчик «ИСКРА». Десять миссий: каньон, завод, шахта, руины, реактор, архив, цитадель и сама башня — плюс СЕКРЕТНЫЕ уровни. Ищи трещины в стенах, потайные двери, телепорты и бонусы: суперсфера, квад-урон, неуязвимость.</div>
    <div class="ctl">
      <span><b>W A S D</b> — движение</span><span><b>МЫШЬ</b> — поворот</span><span><b>ЛКМ</b> — огонь</span><span><b>1–8</b> — оружие (повтор — следующее в слоте), <b>Q</b> — прошлое</span>
      <span><b>E</b> — действие</span><span><b>SHIFT</b> — рывок</span><span><b>F</b> — ЭМИ-импульс</span><span><b>C</b> — хак-турель</span><span><b>ESC / P</b> — пауза</span><span><b>TAB</b> — карта</span><span><b>R</b> — перезарядка</span><span><b>M</b> — звук</span>
    </div>
    <div class="aud"><button class="btn sm amute">ЗВУК: ВКЛ</button><label>ЭФФЕКТЫ<input type="range" class="avol" min="0" max="100" step="5"></label><button class="btn sm ashk">ТРЯСКА: ВКЛ</button></div>
    <div class="dsel"><span>СЛОЖНОСТЬ:</span><button class="dbtn" data-d="easy">ЛЁГКИЙ</button><button class="dbtn" data-d="normal">НОРМАЛЬНЫЙ</button><button class="dbtn" data-d="hard">СЛОЖНЫЙ</button><button class="dbtn" data-d="nightmare">КОШМАР</button></div>
    <div class="ddesc"></div>
    <div class="dsel lselw"><span>МИССИЯ:</span><div class="lsel" id="lsel"></div></div>
    <button class="btn" id="btnStart">НАЧАТЬ КАМПАНИЮ</button>
    <div class="mrow"><button class="btn sm" id="btnSurv">∞ ВЫЖИВАНИЕ</button><button class="btn sm" id="btnShop">⚙ МАСТЕРСКАЯ</button></div>
    <div class="mbank" id="mBank"></div>
    <div class="note">Клик по экрану захватывает мышь. Если захват недоступен: ← → — поворот (или мышь у краёв экрана), Пробел — огонь.</div>
  </div>

  <div class="scr" id="scPause">
    <div class="h2">ПАУЗА</div>
    <div class="sub" id="pObj"></div>
    <div class="ctl">
      <span><b>W A S D</b> — движение</span><span><b>ЛКМ / Пробел</b> — огонь</span><span><b>1–8 / колесо / Q</b> — оружие (1 нож и молот, 8 пила)</span><span><b>E</b> — дверь, рычаг, выход</span>
      <span><b>SHIFT</b> — рывок</span><span><b>F</b> — ЭМИ</span><span><b>C</b> — турель</span><span><b>← →</b> — поворот</span><span><b>TAB</b> — мини-карта</span><span><b>M</b> — звук вкл/выкл</span><span><b>R</b> — перезарядка</span>
    </div>
    <div class="ars-t">АРСЕНАЛ</div><div id="ars"></div>
    <div class="aud"><button class="btn sm amute">ЗВУК: ВКЛ</button><label>ЭФФЕКТЫ<input type="range" class="avol" min="0" max="100" step="5"></label><button class="btn sm ashk">ТРЯСКА: ВКЛ</button></div>
    <div class="dsel"><span>СЛОЖНОСТЬ:</span><button class="dbtn" data-d="easy">ЛЁГКИЙ</button><button class="dbtn" data-d="normal">НОРМАЛЬНЫЙ</button><button class="dbtn" data-d="hard">СЛОЖНЫЙ</button><button class="dbtn" data-d="nightmare">КОШМАР</button></div>
    <div class="ddesc"></div>
    <button class="btn" id="btnResume">ПРОДОЛЖИТЬ</button>
    <button class="btn sm" id="btnRestart">ПЕРЕЗАПУСТИТЬ УРОВЕНЬ</button>
    <button class="btn sm" id="btnMenuP">В ГЛАВНОЕ МЕНЮ</button>
  </div>

  <div class="scr" id="scDead">
    <div class="title red" id="dTitle">СБОЙ СИСТЕМЫ</div>
    <div class="sub" id="dSub">Разведчик уничтожен</div>
    <div class="story" id="dStory">Корпус разрушен, но копия сознания сохранена на последней контрольной точке.</div>
    <div class="stats" id="dInfo"></div>
    <button class="btn" id="btnRetry">ПОВТОРИТЬ УРОВЕНЬ</button>
    <div class="mrow"><button class="btn sm" id="btnShopD">⚙ МАСТЕРСКАЯ</button><button class="btn sm" id="btnMenuD">В МЕНЮ</button></div>
  </div>

  <div class="scr" id="scInter">
    <div class="h2" id="iTitle">УРОВЕНЬ ПРОЙДЕН</div>
    <div class="stats" id="iStats"></div>
    <div class="story" id="iBrief"></div>
    <button class="btn" id="btnNext">ДАЛЬШЕ</button>
    <button class="btn sm" id="btnShopI">⚙ МАСТЕРСКАЯ</button>
  </div>

  <div class="scr" id="scWin">
    <div class="title teal">БАШНЯ ОТКЛЮЧЕНА</div>
    <div class="sub">КАМПАНИЯ ПРОЙДЕНА</div>
    <div class="story">Сигнал оборвался. Конвейеры остановились, красные огни погасли, а над пустошью впервые за долгие годы стало тихо. Разведчик «ИСКРА» выполнил задание.</div>
    <div class="stats" id="wStats"></div>
    <button class="btn" id="btnAgain">ИГРАТЬ ЗАНОВО</button>
    <div class="mrow"><button class="btn sm" id="btnShopW">⚙ МАСТЕРСКАЯ</button><button class="btn sm" id="btnMenuW">В МЕНЮ</button></div>
  </div>
  <div class="scr" id="scShop">
    <div class="h2">МАСТЕРСКАЯ</div>
    <div class="shbank">ДЕТАЛИ: <b id="shScrap">0</b></div>
    <div class="shgrid"><div id="shList"></div><div id="shDet"></div></div>
    <button class="btn sm" id="btnShopBack">← НАЗАД</button>
  </div>
</div>
</div>`;
