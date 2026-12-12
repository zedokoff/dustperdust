export const MARKUP = String.raw`<div id="wrap">
<div id="stage">
  <canvas id="view"></canvas>
  <div id="hud">
    <div id="pv" class="pv"></div><div id="fl"></div><div id="fl2"></div>
    <div id="msgs"></div>
    <canvas id="mini"></canvas>
    <div id="boss"><span id="bossLbl">ОПЕРАТОР БАШНИ</span><i><b id="bossF"></b></i></div>
    <div id="lock"></div><div id="xh"></div><div id="hm"><i></i><i></i><i></i><i></i></div>
    <div id="pu"></div>
    <div id="wbn"></div><div id="sawHud"></div>
    <div id="hl">
      <div id="vit">
        <div class="face"><canvas id="face" width="24" height="24"></canvas></div>
        <div class="vbars">
          <div class="vrow hp" id="rHp"><span class="ic">✚</span><b class="vl" id="vHp">100</b><i class="bar"><u id="hpF"></u></i></div>
          <div class="vrow ar"><span class="ic">◈</span><b class="vl teal" id="vAr">0</b><i class="bar"><u id="arF"></u></i></div>
        </div>
        <div class="keys"><i class="key y" id="kY"></i><i class="key t" id="kT"></i><i class="key r" id="kR"></i></div>
      </div>
      <div id="obj"><span class="ol"><em>▶</em> КУДА ИДТИ</span><span class="ot" id="objT"></span></div>
    </div>
    <div id="hr">
      <div id="wpn">
        <div class="slots"><div class="slot" id="s0"></div><div class="slot" id="s6"></div><div class="slot" id="s1"></div><div class="slot" id="s7"></div><div class="slot" id="s2"></div><div class="slot" id="s8"></div><div class="slot" id="s3"></div><div class="slot" id="s9"></div><div class="slot" id="s4"></div><div class="slot" id="s5"></div><div class="slot" id="s10"></div><div class="slot" id="s11"></div><div class="slot" id="s12"></div><div class="slot" id="s13"></div><div class="slot" id="s14"></div></div>
        <div class="wbox" id="pAm"><span class="lb" id="wName">ПУЛЬС-ПИСТОЛЕТ</span><span class="vl yel" id="vAmW"><span id="vAm">50</span><small id="vRs"></small></span><span class="rbar" id="rbar"><b id="rbF"></b></span></div>
      </div>
      <div id="dsh"><span class="lb">РЫВОК <kbd>SHIFT</kbd></span><div class="dash"><b id="dashF"></b></div></div>
    </div>
  </div>

  <div class="scr show" id="scMenu">
    <div class="title">DUST CIRCUIT</div>
    <div class="sub">ШУТЕР ОТ ПЕРВОГО ЛИЦА · РОБОТЫ · ПУСТОШИ</div>
    <div class="story">Пустоши молчат, но фабрика на сигнальной башне всё ещё штампует боевых роботов. Ты — разведчик «ИСКРА». Десять миссий: каньон, завод, шахта, руины, реактор, архив, цитадель и сама башня — плюс СЕКРЕТНЫЕ уровни. Ищи трещины в стенах, потайные двери, телепорты и бонусы: суперсфера, квад-урон, неуязвимость.</div>
    <div class="ctl">
      <span><b>W A S D</b> — движение</span><span><b>МЫШЬ</b> — поворот</span><span><b>ЛКМ</b> — огонь</span><span><b>1–9</b> — оружие (повтор — следующее в слоте), <b>Q</b> — прошлое</span><span><b>ПКМ</b> — заводка бензопилы</span>
      <span><b>E</b> — действие</span><span><b>SHIFT</b> — рывок</span><span><b>ESC / P</b> — пауза</span><span><b>TAB</b> — карта</span><span><b>R</b> — перезарядка</span><span><b>M</b> — звук</span>
    </div>
    <div class="aud"><button class="btn sm amute">ЗВУК: ВКЛ</button><label>ЭФФЕКТЫ<input type="range" class="avol" min="0" max="100" step="5"></label><button class="btn sm ashk">ТРЯСКА: ВКЛ</button></div>
    <div class="dsel"><span>СЛОЖНОСТЬ:</span><button class="dbtn" data-d="easy">ЛЁГКИЙ</button><button class="dbtn" data-d="normal">НОРМАЛЬНЫЙ</button><button class="dbtn" data-d="hard">СЛОЖНЫЙ</button><button class="dbtn" data-d="nightmare">КОШМАР</button></div>
    <div class="ddesc"></div>
    <div class="dsel lselw"><span>МИССИЯ:</span><div class="lsel" id="lsel"></div></div>
    <button class="btn" id="btnStart">НАЧАТЬ КАМПАНИЮ</button>
    <div class="note">Клик по экрану захватывает мышь. Если захват недоступен: ← → — поворот (или мышь у краёв экрана), Пробел — огонь.</div>
  </div>

  <div class="scr" id="scPause">
    <div class="h2">ПАУЗА</div>
    <div class="ctl">
      <span><b>W A S D</b> — движение</span><span><b>ЛКМ / Пробел</b> — огонь</span><span><b>1–9 / колесо / Q</b> — оружие (5 нож, 6 топор, 9 бензопила)</span><span><b>E</b> — дверь, рычаг, выход</span>
      <span><b>SHIFT</b> — рывок</span><span><b>← →</b> — поворот</span><span><b>TAB</b> — мини-карта</span><span><b>M</b> — звук вкл/выкл</span><span><b>R</b> — перезарядка</span>
    </div>
    <div class="aud"><button class="btn sm amute">ЗВУК: ВКЛ</button><label>ЭФФЕКТЫ<input type="range" class="avol" min="0" max="100" step="5"></label><button class="btn sm ashk">ТРЯСКА: ВКЛ</button></div>
    <div class="dsel"><span>СЛОЖНОСТЬ:</span><button class="dbtn" data-d="easy">ЛЁГКИЙ</button><button class="dbtn" data-d="normal">НОРМАЛЬНЫЙ</button><button class="dbtn" data-d="hard">СЛОЖНЫЙ</button><button class="dbtn" data-d="nightmare">КОШМАР</button></div>
    <div class="ddesc"></div>
    <button class="btn" id="btnResume">ПРОДОЛЖИТЬ</button>
    <button class="btn sm" id="btnRestart">ПЕРЕЗАПУСТИТЬ УРОВЕНЬ</button>
  </div>

  <div class="scr" id="scDead">
    <div class="title red">СБОЙ СИСТЕМЫ</div>
    <div class="sub">Разведчик уничтожен</div>
    <div class="story">Корпус разрушен, но копия сознания сохранена на последней контрольной точке.</div>
    <button class="btn" id="btnRetry">ПОВТОРИТЬ УРОВЕНЬ</button>
  </div>

  <div class="scr" id="scInter">
    <div class="h2" id="iTitle">УРОВЕНЬ ПРОЙДЕН</div>
    <div class="stats" id="iStats"></div>
    <div class="story" id="iBrief"></div>
    <button class="btn" id="btnNext">ДАЛЬШЕ</button>
  </div>

  <div class="scr" id="scWin">
    <div class="title teal">БАШНЯ ОТКЛЮЧЕНА</div>
    <div class="sub">КАМПАНИЯ ПРОЙДЕНА</div>
    <div class="story">Сигнал оборвался. Конвейеры остановились, красные огни погасли, а над пустошью впервые за долгие годы стало тихо. Разведчик «ИСКРА» выполнил задание.</div>
    <div class="stats" id="wStats"></div>
    <button class="btn" id="btnAgain">ИГРАТЬ ЗАНОВО</button>
  </div>
</div>
</div>`;
