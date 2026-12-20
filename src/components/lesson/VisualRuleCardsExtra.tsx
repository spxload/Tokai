import type { ReactNode } from 'react';
import type { StageType } from '../../data/lessonEngine/types';
import { CadInsertSvg } from '../stages/CadInsertSvg';

export interface VisualCardSpec {
  id: string;
  stepNum: number;
  title: string;
  badge: string;
  tone: 'neutral' | 'good' | 'warn';
  caption: string;
  svg: ReactNode;
}

export interface VisualComparisonSpec {
  goodLabel: string;
  goodRule: string;
  badLabel: string;
  badRule: string;
  actionCue: string;
}

export function buildExtraVisualContent(
  stageType: StageType,
  p: { r: number; comp: 'G41' | 'G42'; opp: 'G41' | 'G42'; tip: number; isSwiss: boolean }
): { cards: VisualCardSpec[]; compare: VisualComparisonSpec } | null {
  const { r, comp, opp, tip, isSwiss } = p;

  if (stageType === 'axes-mirror') {
    return {
      cards: [
        {
          id: 'k1-axes',
          stepNum: 1,
          title: 'Оси +X (Ø) и +Z (длина)',
          badge: isSwiss ? '← +Z' : '+Z →',
          tone: 'neutral',
          caption: isSwiss
            ? 'На продольнике +Z смотрит влево, на патронном — вправо'
            : 'Ось +X задаёт диаметр вверх, +Z идёт вправо от патрона',
          svg: (
            <>
              <rect x="20" y="54" width="120" height="34" fill="url(#vr-k1-axes-steel)" stroke="#23221d" strokeWidth="1.15" />
              <line x1="168" y1="68" x2="168" y2="24" stroke="#1f211d" strokeWidth="1.8" />
              <polygon points="168,18 164,27 172,27" fill="#1f211d" />
              <text x="176" y="28" fontSize="10" fontWeight="900" fill="#1f211d" fontFamily="IBM Plex Mono, monospace">+X</text>
              <line x1="168" y1="68" x2={isSwiss ? '122' : '212'} y2="68" stroke="#0284c7" strokeWidth="2.2" />
              <text x={isSwiss ? '118' : '206'} y="84" textAnchor="middle" fontSize="10" fontWeight="900" fill="#0284c7" fontFamily="IBM Plex Mono, monospace">+Z</text>
            </>
          ),
        },
        {
          id: 'k1-mirror',
          stepNum: 2,
          title: 'Зеркало G42 ↔ G41',
          badge: `${comp} · T=${tip}`,
          tone: 'good',
          caption: 'Сторона зависит от того, где металл по ходу движения резца',
          svg: (
            <>
              <rect x="24" y="56" width="182" height="32" fill="url(#vr-k1-mirror-steel)" stroke="#23221d" strokeWidth="1.15" />
              <line x1="186" y1="56" x2="48" y2="56" stroke="#16a34a" strokeWidth="2.6" />
              <polygon points="40,56 52,51 52,61" fill="#16a34a" />
              <CadInsertSvg cx={116} cy={40} r={12} dirX={isSwiss ? -1 : 1} dirY={-1} compact showCenter />
              <text x="172" y="34" fontSize="10.5" fontWeight="900" fill="#146c32" fontFamily="IBM Plex Mono, monospace">{comp}</text>
            </>
          ),
        },
        {
          id: 'k1-flips',
          stepNum: 3,
          title: 'Скрытые перевороты',
          badge: '−R / X<0',
          tone: 'warn',
          caption: 'Минус в R корректора и проход через центр X<0 меняют G41↔G42',
          svg: (
            <>
              <rect x="22" y="58" width="186" height="32" fill="url(#vr-k1-flips-steel)" stroke="#23221d" strokeWidth="1.15" />
              <line x1="16" y1="74" x2="214" y2="74" stroke="#096c80" strokeDasharray="6 3" />
              <CadInsertSvg cx={115} cy={72} r={9.5} dirX={1} dirY={-1} danger compact showCenter />
              <text x="115" y="18" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">−R или X&lt;0 → {opp}!</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: `Норма (${comp})`,
        goodRule: `Наружное точение с положительным R и X > 0 → ${comp}, T=${tip}`,
        badLabel: 'Переворот стороны',
        badRule: 'Минус в R или проход через центр X < 0 тайно меняет G41 ↔ G42',
        actionCue: 'Переключай ось +Z, «−R» и «X < 0» на чертеже ниже — проверяй итоговую сторону',
      },
    };
  }

  if (stageType === 'offset-table') {
    return {
      cards: [
        {
          id: 'k2-three',
          stepNum: 1,
          title: '3 входа для стойки',
          badge: 'R · T · G41/42',
          tone: 'neutral',
          caption: 'Стойке нужны радиус R, номер вершины T (1–8) и сторона G41/G42',
          svg: (
            <>
              <rect x="16" y="16" width="198" height="22" rx="4" fill="#e6f8fc" stroke="#0284c7" />
              <text x="115" y="31" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#094754" fontFamily="IBM Plex Mono, monospace">1. R = {r} мм (GEOM + WEAR)</text>
              <rect x="16" y="43" width="198" height="22" rx="4" fill="#dcfce7" stroke="#16a34a" />
              <text x="115" y="58" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#14532d" fontFamily="IBM Plex Mono, monospace">2. T = {tip} (коды 1–8)</text>
              <rect x="16" y="70" width="198" height="22" rx="4" fill="#f4efe4" stroke="#8f8778" />
              <text x="115" y="85" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#1f211d" fontFamily="IBM Plex Mono, monospace">3. Сторона: {comp} в коде</text>
            </>
          ),
        },
        {
          id: 'k2-sum',
          stepNum: 2,
          title: 'Сумма OFR = OFGR + OFWR',
          badge: 'GEOM + WEAR',
          tone: 'good',
          caption: 'Геометрия и износ складываются; следи, чтобы сумма не ушла в минус',
          svg: (
            <>
              <rect x="14" y="28" width="60" height="44" rx="5" fill="#e6f8fc" stroke="#0284c7" />
              <text x="44" y="48" textAnchor="middle" fontSize="9" fontWeight="800" fill="#094754" fontFamily="IBM Plex Mono, monospace">OFGR</text>
              <text x="44" y="63" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#1c1e1a" fontFamily="IBM Plex Mono, monospace">+{r}</text>
              <text x="84" y="54" textAnchor="middle" fontSize="13" fontWeight="900" fill="#1c1e1a">+</text>
              <rect x="94" y="28" width="56" height="44" rx="5" fill="#fef3c7" stroke="#d97706" />
              <text x="122" y="48" textAnchor="middle" fontSize="9" fontWeight="800" fill="#78350f" fontFamily="IBM Plex Mono, monospace">OFWR</text>
              <text x="122" y="63" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#1c1e1a" fontFamily="IBM Plex Mono, monospace">0.00</text>
              <text x="160" y="54" textAnchor="middle" fontSize="13" fontWeight="900" fill="#1c1e1a">=</text>
              <rect x="170" y="28" width="46" height="44" rx="5" fill="#dcfce7" stroke="#16a34a" />
              <text x="193" y="48" textAnchor="middle" fontSize="9" fontWeight="800" fill="#14532d" fontFamily="IBM Plex Mono, monospace">OFR</text>
              <text x="193" y="63" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#14532d" fontFamily="IBM Plex Mono, monospace">+{r}</text>
            </>
          ),
        },
        {
          id: 'k2-tip',
          stepNum: 3,
          title: 'Ловушка TIP=0 и WNP',
          badge: '5009#5',
          tone: 'warn',
          caption: 'При TIP=0 или T=0/9 стойка игнорирует вершину без аварии — размер уйдёт на R',
          svg: (
            <>
              <rect x="20" y="64" width="190" height="28" fill="url(#vr-k2-tip-steel)" stroke="#23221d" strokeWidth="1.15" />
              <CadInsertSvg cx={115} cy={64} r={9.5} dirX={1} dirY={-1} danger compact showCenter />
              <text x="115" y="16" textAnchor="middle" fontSize="9.2" fontWeight="900" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">TIP=0 → центр O на контуре!</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: 'OFR > 0 · TIP = 1',
        goodRule: 'Поля R и T работают при активной G41/G42 и включённом 5009#5 TIP=1',
        badLabel: 'TIP = 0 или OFR < 0',
        badRule: 'Аварии нет, но размер уходит на R либо переворачивается сторона',
        actionCue: 'Покрути OFGR/OFWR и переключи 5009#5 TIP и 5002#7 WNP на симуляторе ниже',
      },
    };
  }

  if (stageType === 'eight-tips') {
    return {
      cards: [
        {
          id: 'k3-diag',
          stepNum: 1,
          title: 'Угловые коды 1–4',
          badge: 'Наруж. / Внутр.',
          tone: 'good',
          caption: '3 и 4 — наружное точение (−X); 1 и 2 — внутренняя расточка (+X)',
          svg: (
            <>
              <circle cx="115" cy="52" r="24" fill="#f4efe4" stroke="#1f211d" strokeWidth="1.3" />
              <line x1="78" y1="22" x2="152" y2="82" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="3 2" />
              <line x1="152" y1="22" x2="78" y2="82" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="3 2" />
              <text x="68" y="24" fontSize="10.5" fontWeight="900" fill="#096c80" fontFamily="IBM Plex Mono, monospace">1</text>
              <text x="158" y="24" fontSize="10.5" fontWeight="900" fill="#096c80" fontFamily="IBM Plex Mono, monospace">2</text>
              <text x="158" y="88" fontSize="10.5" fontWeight="900" fill="#146c32" fontFamily="IBM Plex Mono, monospace">3</text>
              <text x="68" y="88" fontSize="10.5" fontWeight="900" fill="#146c32" fontFamily="IBM Plex Mono, monospace">4</text>
            </>
          ),
        },
        {
          id: 'k3-axial',
          stepNum: 2,
          title: 'Осевые коды 5–8',
          badge: '+Z +X −Z −X',
          tone: 'neutral',
          caption: 'Вектор идёт строго по одной полуоси — для торцевых и канавочных пластин',
          svg: (
            <>
              <circle cx="115" cy="52" r="22" fill="#f4efe4" stroke="#1f211d" strokeWidth="1.3" />
              <line x1="115" y1="16" x2="115" y2="88" stroke="#1f211d" strokeWidth="1.4" />
              <line x1="65" y1="52" x2="165" y2="52" stroke="#0284c7" strokeWidth="1.4" />
              <text x="115" y="13" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1f211d" fontFamily="IBM Plex Mono, monospace">6</text>
              <text x="115" y="98" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1f211d" fontFamily="IBM Plex Mono, monospace">8</text>
              <text x="54" y="55" fontSize="10" fontWeight="900" fill="#0284c7" fontFamily="IBM Plex Mono, monospace">5</text>
              <text x="172" y="55" fontSize="10" fontWeight="900" fill="#0284c7" fontFamily="IBM Plex Mono, monospace">7</text>
            </>
          ),
        },
        {
          id: 'k3-zero',
          stepNum: 3,
          title: 'Нулевые коды 0 и 9',
          badge: 'Точка (O = P)',
          tone: 'warn',
          caption: 'Центр дуги совпадает с начальной точкой — кромка не направлена',
          svg: (
            <>
              <circle cx="115" cy="52" r="24" fill="#fee2e2" stroke="#dc2626" strokeWidth="1.5" />
              <circle cx="115" cy="52" r="4.5" fill="#dc2626" />
              <text x="115" y="92" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#991b1b" fontFamily="IBM Plex Mono, monospace">T=0 / T=9 → O в точке P</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: `Ваш наружный: T=${tip}`,
        goodRule: 'Вектор O → P показывает точное направление острой воображаемой вершины',
        badLabel: 'T = 0 / 9 или чужой T',
        badRule: 'Перепутанный код сдвигает дугу на R или 2R мимо чертежа',
        actionCue: 'Кликай по номерам 1–8 и 0/9 на розетке рис. 5.2.2 (a) ниже',
      },
    };
  }

  if (stageType === 'two-edges') {
    return {
      cards: [
        {
          id: 'k4-two',
          stepNum: 1,
          title: 'Два корректора на 1 пластину',
          badge: 'T0111 / T0112',
          tone: 'neutral',
          caption: 'R одинаковый, X общий, Z сдвинут на ширину пластины, вершины 4 и 3',
          svg: (
            <>
              <rect x="82" y="18" width="66" height="58" rx="6" fill="#f7e6a3" stroke="#23221d" strokeWidth="1.3" />
              <circle cx="82" cy="76" r="4" fill="#0284c7" />
              <circle cx="148" cy="76" r="4" fill="#16a34a" />
              <text x="58" y="88" fontSize="9.5" fontWeight="900" fill="#0369a1" fontFamily="IBM Plex Mono, monospace">11 (T=4)</text>
              <text x="148" y="88" fontSize="9.5" fontWeight="900" fill="#146c32" fontFamily="IBM Plex Mono, monospace">12 (T=3)</text>
            </>
          ),
        },
        {
          id: 'k4-move',
          stepNum: 2,
          title: 'Смена в кадре хода',
          badge: 'рис. 5.2.4(g)',
          tone: 'good',
          caption: 'Z3.5 T0112 ; пересчитывает вектор в конце кадра по новой кромке',
          svg: (
            <>
              <rect x="16" y="24" width="198" height="24" rx="5" fill="#dcfce7" stroke="#16a34a" />
              <text x="115" y="40" textAnchor="middle" fontSize="10" fontWeight="900" fill="#14532d" fontFamily="IBM Plex Mono, monospace">Z3.5 T0112 ;  ✓</text>
              <text x="115" y="74" textAnchor="middle" fontSize="9" fontWeight="700" fill="#3f3e38">С конца блока работает T0112</text>
            </>
          ),
        },
        {
          id: 'k4-ban',
          stepNum: 3,
          title: 'Где приём не работает',
          badge: '✕ G71 / пустой',
          tone: 'warn',
          caption: 'Отдельная строка T0112 ; срывает буфер, а G71 игнорирует T внутри P…Q',
          svg: (
            <>
              <rect x="16" y="18" width="198" height="26" rx="5" fill="#fee2e2" stroke="#dc2626" />
              <text x="115" y="35" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#991b1b" fontFamily="IBM Plex Mono, monospace">T0112 ; (без хода) → срыв</text>
              <rect x="16" y="54" width="198" height="26" rx="5" fill="#fee2e2" stroke="#dc2626" />
              <text x="115" y="71" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#991b1b" fontFamily="IBM Plex Mono, monospace">G71 P10 Q20 → T игнор!</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: 'В кадре перемещения',
        goodRule: 'Z3.5 T0112 ; — переключение кромки в конечной точке (проверить на воздухе!)',
        badLabel: 'Отдельно или в G71',
        badRule: 'Пустой кадр T срывает предчтение, а G71 молча игнорирует T',
        actionCue: 'Переключай режимы смены корректора и ширину пластины на чертеже ниже',
      },
    };
  }

  if (stageType === 'direct-two-funcs') {
    return {
      cards: [
        {
          id: 'dp1-f1',
          stepNum: 1,
          title: 'Функция 1: Фаска (4.7)',
          badge: 'MDI ✓',
          tone: 'neutral',
          caption: 'Вставляет фаску C / радиус R между двумя прямыми. Работает в MDI',
          svg: (
            <>
              <rect x="20" y="18" width="190" height="66" rx="6" fill="#faf6ec" stroke="#8f8778" />
              <text x="115" y="42" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#1f211d" fontFamily="IBM Plex Mono, monospace">X2.25 C0.05 ;</text>
              <text x="115" y="64" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#146c32">CRD=0 · CCR=1 · MDI: Да</text>
            </>
          ),
        },
        {
          id: 'dp1-f2',
          stepNum: 2,
          title: 'Функция 2: Прямое (4.9)',
          badge: 'Только MEM',
          tone: 'good',
          caption: 'Принимает углы ,A и сама ищет излом. В MDI кадр с запятой даёт ошибку!',
          svg: (
            <>
              <rect x="20" y="18" width="190" height="66" rx="6" fill="#dcfce7" stroke="#16a34a" />
              <text x="115" y="42" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#14532d" fontFamily="IBM Plex Mono, monospace">X2.98 Z4.35 ,A22.5 ;</text>
              <text x="115" y="64" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#991b1b">CRD=1 · CCR=0 · MDI: Нет!</text>
            </>
          ),
        },
        {
          id: 'dp1-set',
          stepNum: 3,
          title: 'CRD прямо в SETTING',
          badge: 'Без PWE!',
          tone: 'neutral',
          caption: 'Параметр 3453#0 CRD переключается с экрана SETTING без снятия защиты',
          svg: (
            <>
              <rect x="20" y="22" width="190" height="58" rx="6" fill="#e6f8fc" stroke="#0284c7" />
              <text x="115" y="46" textAnchor="middle" fontSize="10" fontWeight="900" fill="#094754" fontFamily="IBM Plex Mono, monospace">SETTING → 3453#0 CRD</text>
              <text x="115" y="66" textAnchor="middle" fontSize="9" fontWeight="700" fill="#3f3e38">Запасной ход: 2 кадра G01</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: 'Вариант A (CRD=1, CCR=0)',
        goodRule: 'Запятые ,A ,C ,R работают из памяти — углы и пересечения считаются сами',
        badLabel: 'Запятая в MDI',
        badRule: 'В MDI кадр с запятой даст ошибку — используй Вариант B или 2 кадра G01',
        actionCue: 'Переключай готовые наборы битов A / B и отдельные биты ниже',
      },
    };
  }

  if (stageType === 'direct-formats') {
    return {
      cards: [
        {
          id: 'dp2-ang',
          stepNum: 1,
          title: 'Половина угла ,A',
          badge: '45° → ,A22.5',
          tone: 'good',
          caption: 'Угол A отсчитывается от оси Z по образующей, а не на полный диаметр',
          svg: (
            <>
              <polygon points="24,84 24,36 106,36 168,62 206,62 206,84" fill="url(#vr-dp2-ang-steel)" stroke="#23221d" strokeWidth="1.1" />
              <line x1="168" y1="62" x2="106" y2="36" stroke="#16a34a" strokeWidth="2.6" />
              <text x="148" y="28" fontSize="10" fontWeight="900" fill="#146c32" fontFamily="IBM Plex Mono, monospace">,A22.5 (не 45!)</text>
            </>
          ),
        },
        {
          id: 'dp2-z2',
          stepNum: 2,
          title: 'Стойка ищет Z2 сама',
          badge: 'Формат 2',
          tone: 'neutral',
          caption: 'Излом между цилиндром ,A0 и конусом ,A22.5 вычисляется аналитически',
          svg: (
            <>
              <line x1="204" y1="68" x2="132" y2="68" stroke="#0284c7" strokeWidth="2.5" />
              <line x1="132" y1="68" x2="54" y2="34" stroke="#16a34a" strokeWidth="2.5" />
              <circle cx="132" cy="68" r="4.5" fill="#0284c7" stroke="#fff" strokeWidth="1.2" />
              <text x="132" y="24" textAnchor="middle" fontSize="10" fontWeight="900" fill="#0369a1" fontFamily="IBM Plex Mono, monospace">Z2 = 3.4688 мм</text>
            </>
          ),
        },
        {
          id: 'dp2-no',
          stepNum: 3,
          title: 'Нет отдельного ,R / ,C',
          badge: '✕ ,R0.03 ;',
          tone: 'warn',
          caption: 'Отдельно в кадре бывает только ,A; фаска/радиус идут строго с ,A или X/Z',
          svg: (
            <>
              <rect x="18" y="16" width="194" height="28" rx="5" fill="#fee2e2" stroke="#dc2626" />
              <text x="115" y="34" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#991b1b" fontFamily="IBM Plex Mono, monospace">✕ ,R0.03 ; (нет формата)</text>
              <rect x="18" y="54" width="194" height="28" rx="5" fill="#dcfce7" stroke="#16a34a" />
              <text x="115" y="72" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#14532d" fontFamily="IBM Plex Mono, monospace">✓ ,A0 ,R0.03 ; (вместе)</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: 'Табл. 4.9 (a): 8 форматов',
        goodRule: 'Объединяй ,C / ,R с углом ,A или координатами — излом посчитает стойка',
        badLabel: 'Отдельный ,C / ,R или ,A45',
        badRule: 'Отдельный кадр ,R0.03 ; даст ошибку, а ,A45 проточит конус 90°',
        actionCue: 'Выбирай форматы Ф1–Ф8 и меняй угол ,A на чертеже ниже',
      },
    };
  }

  if (stageType === 'direct-burr') {
    return {
      cards: [
        {
          id: 'dp3-why',
          stepNum: 1,
          title: 'Физика заусенца',
          badge: 'Вне FANUC',
          tone: 'warn',
          caption: 'У свободного торца нет опоры — последний слой отгибается наружу',
          svg: (
            <>
              <rect x="24" y="48" width="128" height="40" fill="url(#vr-dp3-why-steel)" stroke="#23221d" strokeWidth="1.15" />
              <path d="M 152 48 Q 172 45 174 62 Q 160 66 152 56 Z" fill="#fecaca" stroke="#dc2626" strokeWidth="1.5" />
              <text x="178" y="38" fontSize="9.5" fontWeight="900" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">Заусенец</text>
            </>
          ),
        },
        {
          id: 'dp3-seq',
          stepNum: 2,
          title: 'Торец → Фаска → Цилиндр',
          badge: 'Мера №1 ✓',
          tone: 'good',
          caption: 'Сначала сними фаску — тогда цилиндр выходит на фаску без выдавливания',
          svg: (
            <>
              <polygon points="24,88 24,44 134,44 156,66 156,88" fill="url(#vr-dp3-seq-steel)" stroke="#23221d" strokeWidth="1.15" />
              <line x1="134" y1="44" x2="156" y2="66" stroke="#16a34a" strokeWidth="3" />
              <text x="166" y="42" fontSize="9.5" fontWeight="900" fill="#146c32" fontFamily="IBM Plex Mono, monospace">Чисто ✓</text>
            </>
          ),
        },
        {
          id: 'dp3-ccc',
          stepNum: 3,
          title: 'Обход угла по дуге',
          badge: '19607#2 CCC',
          tone: 'neutral',
          caption: 'Единственный параметр FANUC здесь: CCC=1 обходит внешний угол плавно',
          svg: (
            <>
              <polygon points="24,88 24,52 132,52 156,76 156,88" fill="url(#vr-dp3-ccc-steel)" stroke="#23221d" strokeWidth="1.1" />
              <path d="M 52 38 L 132 38 A 14 14 0 0 1 142 42 L 166 66" fill="none" stroke="#0284c7" strokeWidth="2.4" strokeDasharray="4 2" />
              <text x="115" y="24" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#094754" fontFamily="IBM Plex Mono, monospace">19607#2 CCC = 1</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: 'Торец → Фаска → Цилиндр',
        goodRule: 'Плюс острая пластина, меньший R, снижение подачи у края и CCC=1',
        badLabel: 'Цилиндр в острый торец',
        badRule: 'Большой R0.20 и высокая подача на выходе гонят заусенец на торец',
        actionCue: 'Сравни оба порядка обработки и бит 19607#2 CCC на схеме ниже',
      },
    };
  }

  if (stageType === 'direct-alarms') {
    return {
      cards: [
        {
          id: 'dp4-1031',
          stepNum: 1,
          title: 'Разрядность (пар. 1031)',
          badge: 'Ставь точку!',
          tone: 'neutral',
          caption: 'У адреса A без точки максимум 3 разряда; C/R берут дискретность оси 1031',
          svg: (
            <>
              <rect x="18" y="22" width="194" height="58" rx="6" fill="#faf6ec" stroke="#8f8778" />
              <text x="115" y="45" textAnchor="middle" fontSize="10" fontWeight="900" fill="#094754" fontFamily="IBM Plex Mono, monospace">,A22.5  ,C0.05  ,R0.03</text>
              <text x="115" y="65" textAnchor="middle" fontSize="9" fontWeight="700" fill="#3f3e38">Точка исключает путаницу 1031</text>
            </>
          ),
        },
        {
          id: 'dp4-ps55',
          stepNum: 2,
          title: 'PS0055: ход < фаски',
          badge: '✕ Z0.02 ,C0.05',
          tone: 'warn',
          caption: 'Если длина участка меньше фаски, стойка останавливается с PS0055',
          svg: (
            <>
              <rect x="20" y="24" width="190" height="54" rx="6" fill="#fee2e2" stroke="#dc2626" />
              <text x="115" y="46" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#991b1b" fontFamily="IBM Plex Mono, monospace">G1 Z0.02 ,C0.05 ;</text>
              <text x="115" y="65" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#7f1d1d">0.02 &lt; 0.05 → PS0055</text>
            </>
          ),
        },
        {
          id: 'dp4-ps41',
          stepNum: 3,
          title: 'PS0041 на внутр. фаске',
          badge: 'Угол < R',
          tone: 'warn',
          caption: 'Не ложный стоп: внутренний радиус меньше R пластины физически не сделать',
          svg: (
            <>
              <polygon points="36,88 36,24 94,24 94,66 194,66 194,88" fill="url(#vr-dp4-ps41-steel)" stroke="#23221d" strokeWidth="1.15" />
              <circle cx="116" cy="44" r="22" fill="#fecaca" fillOpacity="0.65" stroke="#dc2626" strokeWidth="1.8" />
              <text x="160" y="46" fontSize="9.5" fontWeight="900" fill="#991b1b" fontFamily="IBM Plex Mono, monospace">PS0041</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: 'Без аварий фасок',
        goodRule: 'Длина хода > фаски, один адрес фаски, следующий кадр G01, угол ≥ R',
        badLabel: 'PS0050–PS0055 / PS0041',
        badRule: 'Резьба, нет G01, 2 адреса, 2 оси в 4.7, короткий ход или внутр. угол < R',
        actionCue: 'Покрути длину хода Z и размер фаски ,C ниже — поймай точный порог PS0055 и PS0041',
      },
    };
  }

  return null;
}
