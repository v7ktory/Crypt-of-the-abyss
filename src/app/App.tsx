import { HeroActions } from '../ui/HeroActions'
import { Creation } from '../ui/Creation'
import { Inventory } from '../ui/Inventory'
import { useEffect } from 'react'
import { Title } from '../ui/Title'
import { Settings, SettingsButton } from '../ui/Settings'
import { SkipTurn, Journal, Diagnostics, Details } from '../ui/Journal'
import { useStage } from '../renderer/stage'
import { locale } from '../i18n/i18n'
import { bindGame } from '../ui/presenters'
import { accessibility } from '../ui/accessibility'
export function App() {
  useStage()
  useEffect(() => {
    bindGame()
    locale.init()
    return accessibility()
  }, [])
  return (
    <>
      <div id="svg-defs" />
      <Title />
      <Settings />
      {import.meta.env.DEV && location.search.includes('debug') && <Diagnostics />}
      <Creation />
      <Tavern />
      <Game />
      <Dialogs />
    </>
  )
}
function Tavern() {
  return (
    <section id="scr-tavern" className="screen hidden">
      <div className="tavern-bg"></div>
      <div className="tavern-box">
        <div id="tavern-body"></div>
      </div>
    </section>
  )
}
function Game() {
  return (
    <section id="scr-game" className="screen hidden">
      <header id="topbar">
        <div className="tb-left">
          <span id="tb-hero"></span>
          <span id="tb-floor"></span>
        </div>
        <div className="tb-mid">
          <span id="tb-room"></span>
          <span id="tb-gold"></span>
        </div>
        <div className="tb-right">
          <SettingsButton />
          <button className="btn tiny" id="btn-music" title="Музыка: вкл/выкл">
            🎵
          </button>
          <button className="btn tiny" id="btn-sound" title="Звук: вкл/выкл">
            🔊
          </button>
          <button className="btn tiny" id="btn-speed" title="Темп анимаций">
            Темп: обычный
          </button>
          <button className="btn tiny" id="btn-inv">
            Инвентарь (I)
          </button>
          <button className="btn tiny" id="btn-rules">
            Правила
          </button>
          <button className="btn tiny" id="btn-menu">
            Меню
          </button>
        </div>
      </header>

      <div id="main">
        <div id="stage-col">
          <div id="scene">
            <div className="sc-wall"></div>
            <div className="sc-floor"></div>
            <div id="sc-decor"></div>
            <div id="sc-torches"></div>
            <div id="sc-prop"></div>
            <div id="sc-enemies"></div>
            <div id="sc-hero"></div>
            <div className="mist">
              <div className="sc-fog f1"></div>
              <div className="sc-fog f2"></div>
            </div>
            <div className="sc-vig"></div>
            <div id="sc-fx"></div>
            <div id="sc-banner-host"></div>
            <SkipTurn />
          </div>
          <div id="init-strip"></div>
          <div id="ctx-row"></div>
        </div>
        <aside id="side">
          <div id="hero-panel">
            <div id="hero-portrait" aria-hidden="true"></div>
            <div id="hero-values"></div>
            <HeroActions />
          </div>
          <div id="log-panel">
            <div id="log-resizer" title="Потяни, чтобы изменить размер хроники">
              <span></span>
            </div>
            <Details />
            <Journal />
          </div>
        </aside>
      </div>

      <footer id="actionbar">
        <div id="act-quick" className="hidden"></div>
        <div id="act-row">
          <div id="act-combat" className="hidden">
            <button className="btn gold act" id="btn-attack">
              ⚔ Атака
            </button>
            <button className="btn act hidden" id="btn-smite">
              ✦ Кара
            </button>
            <button className="btn act" id="btn-abilities">
              Умения
            </button>
            <button className="btn act" id="btn-spells">
              Заклинания
            </button>
            <button className="btn act" id="btn-item">
              Предмет
            </button>
            <button className="btn act hidden" id="btn-endturn">
              ⏭ Завершить ход
            </button>
            <button className="btn red act" id="btn-flee">
              🏃 Бежать
            </button>
          </div>
          <div id="act-explore" className="hidden">
            <button className="btn gold act" id="btn-advance">
              🚪 Идти дальше
            </button>
            <button className="btn act" id="btn-shortrest">
              🔥 Привал
            </button>
            <button className="btn act" id="btn-inv2">
              🎒 Инвентарь
            </button>
          </div>
          <div id="act-hint"></div>
        </div>
      </footer>
    </section>
  )
}
function Dialogs() {
  return (
    <>
      <section id="scr-death" className="screen hidden">
        <div className="death-box">
          <h1>ВЫ ПАЛИ</h1>
          <div id="death-who"></div>
          <div id="death-epitaph"></div>
          <div id="death-stats"></div>
          <div className="title-btns">
            <button className="btn gold big" id="btn-death-new">
              Новая экспедиция
            </button>
            <button className="btn ghost big" id="btn-death-menu">
              В меню
            </button>
          </div>
        </div>
      </section>

      <div role="dialog" aria-modal="true" tabIndex={-1} className="modal hidden" id="modal-inv">
        <div className="modal-card">
          <button aria-label="Закрыть" className="modal-close" data-close="modal-inv">
            ✕
          </button>
          <h2>Снаряжение и кукла героя</h2>
          <Inventory />
        </div>
      </div>

      <div role="dialog" aria-modal="true" tabIndex={-1} className="modal hidden" id="modal-spells">
        <div className="modal-card">
          <button aria-label="Закрыть" className="modal-close" data-close="modal-spells">
            ✕
          </button>
          <h2>Заклинания</h2>
          <div id="spells-body"></div>
        </div>
      </div>

      <div role="dialog" aria-modal="true" tabIndex={-1} className="modal hidden" id="modal-shop">
        <div className="modal-card">
          <button aria-label="Закрыть" className="modal-close" data-close="modal-shop">
            ✕
          </button>
          <h2>Лавка торговца</h2>
          <div id="shop-body"></div>
        </div>
      </div>

      <div role="dialog" aria-modal="true" tabIndex={-1} className="modal hidden" id="modal-rest">
        <div className="modal-card narrow">
          <button aria-label="Закрыть" className="modal-close" data-close="modal-rest">
            ✕
          </button>
          <h2>🔥 Привал</h2>
          <div id="rest-body"></div>
        </div>
      </div>

      <div role="dialog" aria-modal="true" tabIndex={-1} className="modal hidden" id="modal-level">
        <div className="modal-card narrow">
          <div id="level-body"></div>
        </div>
      </div>

      <div role="dialog" aria-modal="true" tabIndex={-1} className="modal hidden" id="modal-victory">
        <div className="modal-card narrow">
          <h2>🏆 Победа!</h2>
          <div id="victory-body"></div>
        </div>
      </div>

      <div role="dialog" aria-modal="true" tabIndex={-1} className="modal hidden" id="modal-picker">
        <div className="modal-card narrow">
          <h2>⚔ Вернуться в подземелье</h2>
          <div id="picker-body"></div>
        </div>
      </div>

      <div role="dialog" aria-modal="true" tabIndex={-1} className="modal hidden" id="modal-menu">
        <div className="modal-card narrow">
          <button aria-label="Закрыть" className="modal-close" data-close="modal-menu">
            ✕
          </button>
          <h2>Меню</h2>
          <div id="menu-body"></div>
        </div>
      </div>

      <div role="dialog" aria-modal="true" tabIndex={-1} className="modal hidden" id="modal-stats">
        <div className="modal-card">
          <button aria-label="Закрыть" className="modal-close" data-close="modal-stats">
            ✕
          </button>
          <h2>Книга рекордов склепа</h2>
          <div id="stats-body"></div>
        </div>
      </div>

      <div role="dialog" aria-modal="true" tabIndex={-1} className="modal hidden" id="modal-rules">
        <div className="modal-card">
          <button aria-label="Закрыть" className="modal-close" data-close="modal-rules">
            ✕
          </button>
          <h2>Правила</h2>
          <div className="rules-body">
            <h4>Цель</h4>
            <p>
              Поход начинается в таверне у ворот подземелья. Исследуйте склеп комнат за комнатой, достигните
              5-го уровня к 5-му этажу и повергните Древнего Белого Дракона — стража 15-го этажа; после его
              гибели откроется выбор: вернуться в город или продолжить охоту. После этого будет доступна
              возможность путешествия из таверны в подземелье, и обратно. Уровни растут до 99-го, усиливая
              способности. Продержитесь как можно глубже. Каждая смерть необратима: склеп забирает сохранение
              (но рекорды остаются в книге статистики). У каждого класса свой слот сохранения.
            </p>
            <h4>Бой (D&amp;D 5e)</h4>
            <ul>
              <li>
                <b>Инициатива:</b> d20 + модификатор ЛОВ; порядок хода виден на полосе инициативы над панелью
                действий.
              </li>
              <li>
                <b>Атака:</b> d20 + модификатор + бонус мастерства против КД врага. Натуральная 20 —
                критическое попадание (кубики урона удваиваются), натуральная 1 — автопромах.
              </li>
              <li>
                <b>Действия:</b> каждое действие — атака <i>или</i> умение класса <i>или</i> заклинание. Зелья
                и предметы — бонусное действие: <b>все классы</b> сохраняют ход после зелья и могут атаковать.
              </li>
              <li>
                <b>Двойная атака:</b> с 5-го уровня каждым действием атаки совершаются две атаки — у{' '}
                <b>воина, паладина, плута и барда</b>. Засада плута при этом срабатывает лишь на первом
                попадании.
              </li>
              <li>
                <b>⚡ Второе заклинание</b> (чародей, со 2-го уровня): после первого заклинания в ходу можно
                потратить <b>1 очко колдовства</b> и сотворить второе заклинание в том же ходу; если ход
                закончен другим действием (атакой, умением), очко не тратится. Пул очков колдовства равен
                уровню героя (максимум <b>10</b>) и восполняется привалом и отдыхом.
              </li>
              <li>
                <b>Заклинательная способность:</b> у паладина, барда и чародея — Харизма (ХАР): бросок атаки
                заклинанием, урон заклинаний и их сложность (СЛ), Божественная кара и эффекты читаемых
                свитков. Зелья усиливает Интеллект (ИНТ): его модификатор добавляется к лечению.
              </li>
              <li>
                <b>Свитки</b> читаются действием: творят заклинание без ячеек и без знания класса, затем
                рассыпаются пеплом. Второй шанс для тех, кто магию не знает.
              </li>
              <li>
                <b>Спасброски, концентрация, ячейки заклинаний, помеха/преимущество</b> — по правилам 5e.
              </li>
              <li>
                <b>Защита от обездвиживания:</b> паралич, очарование песней и скованность каменного взгляда
                могут действовать на вас не чаще <b>одного раза за бой</b> и не дольше <b>одного хода</b>.
              </li>
              <li>
                <b>Побег:</b> отступив, вы возвращаетесь в <b>предыдущую комнату</b>. При повторном входе
                твари снова атакуют — <b>здоровье они не восстанавливают</b>. Из <b>первой комнаты</b> сбежать
                нельзя: за спиной вход в склеп.
              </li>
            </ul>
            <h4>Создание героя</h4>
            <ul>
              <li>
                <b>Покупка очков:</b> фиксированный бюджет 27 очков; каждое значение от 8 до 15. Стоимость
                подъёма: 9→1, 10→2, 11→3, 12→4, 13→5, 14→7, 15→9 очков. «Все по 15» невозможно — бюджет
                ограничен.
              </li>
            </ul>
            <h4>Лут и золото</h4>
            <ul>
              <li>
                С врагов могут выпадать предметы: зелья, свитки, оружие, броня, щит, плащ или кольцо. Набор
                предметов компактный: каждая вещь полезна, а её сила соответствует редкости.
              </li>
              <li>
                🛡 <b>Владение бронёй</b>: Воин и Паладин носят лёгкую, среднюю и тяжёлую броню; Плут и Бард —
                лёгкую и среднюю; Чародей — только лёгкую. Броню сверх владения классом не выпадает и не
                продаётся.
              </li>
            </ul>
            <h4>Отдых и уровни</h4>
            <ul>
              <li>
                <b>Привал</b> (между комнатами, не чаще <b>раз в 4 комнаты</b>) полностью восстанавливает всё:
                хиты, кости хитов, ячейки заклинаний и одноразовые способности. В бою недоступен.
              </li>
              <li>
                <b>Фонтан</b> — длинный отдых в любой момент: всё восстановлено полностью; ещё сбрасывает
                перезарядку привала. <b>Плут</b> может черпнуть из воды зелье: качество зависит от уровня
                героя (1–4 — лечение, 5–9 — большее лечение, 10+ — превосходное).
              </li>
              <li>
                <b>Медитация</b> — умение магических классов (Бард, Чародей; в бою тратит действие):
                восстановите хиты — <b>+ХАР к лечению, по 2 раза за привал и возврат одной ячейки</b>. Боевые
                классы восстанавливаются зельями: зелье — бонусное действие, а его лечение растёт с уровнем
                героя; у магов лечение тоже растёт — +1d8 за каждые 2 уровня.
              </li>
            </ul>
            <h4>Игровые упрощения</h4>
            <ul>
              <li className="dim">
                Засада плута срабатывает при первом попадании каждым ходом фехтовальным или дальнобойным
                оружием (кинжал, рапира, лук) (в 5e — от союзника; здесь вы сражаетесь единолично).
              </li>
              <li className="dim">
                Колкое слово барда и Невероятный уклон плут срабатывают <b>автоматически как реакции</b>.
              </li>
              <li className="dim">
                Паладин начинает с одной ячейкой 1-го круга (по правилам 5e — только со 2-го уровня).
              </li>
              <li className="dim">
                «Переплавка» чародея: 2 очка колдовства → одна ячейка 1-го круга. «Перегрузка»: очки
                колдовства тратятся на дополнительный силовой урон заклинания (+1d6 за очко).
              </li>
            </ul>
            <p className="dim" style={{ marginTop: 10 }}>
              Правила: адаптация SRD Dungeons &amp; Dragons 5e. Атмосфера: тёмное фэнтези-приключение.
              Управление: клавиша <b>I</b> — инвентарь, <b>Пробел/Enter</b> — атака, <b>Esc</b> — закрыть
              окно.
            </p>
          </div>
        </div>
      </div>

      <div role="status" id="toast" className="hidden"></div>
      <div id="popups"></div>
      <div id="pop-panel" className="hidden"></div>
      <div id="item-tip" className="hidden"></div>
    </>
  )
}
