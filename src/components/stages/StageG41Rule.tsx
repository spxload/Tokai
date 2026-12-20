import { lazy, Suspense, useEffect, useState } from 'react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import type { ViewportTheme3D } from '../../App';
import { resolveCompensationPolarity } from '../../math/kinematics';
import { BlueprintViewport } from './BlueprintViewport';
import { CadInsertSvg } from './CadInsertSvg';
import { DraftingSvgDefs } from './DraftingPatterns';

const LatheUnit3D = lazy(() =>
  import('../three/LatheUnit3D').then((mod) => ({ default: mod.LatheUnit3D }))
);

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
  theme3D: ViewportTheme3D;
  onChangeTheme3D: (theme: ViewportTheme3D) => void;
}

export function StageG41Rule({ ctx, preset, theme3D, onChangeTheme3D }: Props) {
  const m = ctx.machine;
  const [viewTab, setViewTab] = useState<'cad' | '3d'>('cad');
  const [isInternal, setIsInternal] = useState(false);
  const [frontTurret, setFrontTurret] = useState(false);
  const [negativeR, setNegativeR] = useState(false);

  useEffect(() => {
    if (!preset) return;
    if (preset.isInner !== undefined) setIsInternal(preset.isInner);
    if (preset.isFrontTurret !== undefined) setFrontTurret(preset.isFrontTurret);
    if (preset.negativeR !== undefined) setNegativeR(preset.negativeR);
  }, [preset]);

  const basePolarity = resolveCompensationPolarity({
    zAxisDirection: m.zAxisDirection,
    negativeRadiusOffset: negativeR,
    crossedCenter: frontTurret,
  });
  const effectiveCode: 'G41' | 'G42' = isInternal
    ? basePolarity.effectiveCode === 'G41'
      ? 'G42'
      : 'G41'
    : basePolarity.effectiveCode;

  const isLeft = effectiveCode === 'G41';

  // Vertical layout: mirror steel & insert across y=154 when switching rear <-> front turret!
  // Rear turret (+X up):   OD -> metal below (y=160..226), insert above; ID -> metal above (y=72..138), insert below.
  // Front turret (+X down): OD -> metal above (y=72..138), insert below; ID -> metal below (y=160..226), insert above.
  const metalOnTop = isInternal !== frontTurret;
  const steelY = metalOnTop ? 74 : 162;
  const steelH = 64;
  const edgeY = metalOnTop ? steelY + steelH : steelY;
  const stockY = metalOnTop ? edgeY : edgeY - 16;
  const insertDirY: 1 | -1 = metalOnTop ? 1 : -1;
  const insertCy = negativeR
    ? metalOnTop
      ? edgeY - 18
      : edgeY + 18
    : metalOnTop
    ? edgeY + 19
    : edgeY - 19;

  // Under negativeR, the nose gouges 18px INTO the metal behind the cutter (x=280..496)
  const gougeDepth = 18;
  const carvedSteelPoints = negativeR
    ? metalOnTop
      ? `64,${steelY} 496,${steelY} 496,${edgeY - gougeDepth} 280,${edgeY - gougeDepth} 280,${edgeY} 64,${edgeY}`
      : `64,${edgeY} 280,${edgeY} 280,${edgeY + gougeDepth} 496,${edgeY + gougeDepth} 496,${steelY + steelH} 64,${steelY + steelH}`
    : `64,${steelY} 496,${steelY} 496,${steelY + steelH} 64,${steelY + steelH}`;

  return (
    <div className="space-y-2.5 min-w-0">
      {/* Main Viewport: Unified BlueprintViewport (2D lockable zoom/pan) OR 3D along feed */}
      {viewTab === '3d' ? (
        <Suspense
          fallback={
            <div className="drafting-paper rounded-xl border border-[#8f8778] h-[310px] flex items-center justify-center text-xs font-mono text-[#5b584f]">
              Загрузка 3D-вида…
            </div>
          }
        >
          <LatheUnit3D
            ctx={ctx}
            sceneMode="g41-rule"
            theme3D={theme3D}
            onChangeTheme3D={onChangeTheme3D}
            onSwitchTo2D={() => setViewTab('cad')}
            isInner={isInternal}
            isFrontTurret={frontTurret}
            negativeR={negativeR}
          />
        </Suspense>
      ) : (
        <BlueprintViewport
          viewTab={viewTab}
          onChangeViewTab={setViewTab}
          topExtra={
            <span
              className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-bold border ${
                negativeR
                  ? 'bg-[#fee2e2] text-[#991b1b] border-[#dc2626]'
                  : 'bg-[#dcfce7] text-[#14532d] border-[#16a34a]'
              }`}
            >
              {negativeR
                ? `ОПАСНО (−R) → ${effectiveCode}`
                : `${effectiveCode} · ${isLeft ? 'СЛЕВА' : 'СПРАВА'}`}
            </span>
          }
        >
          <svg
            viewBox="0 0 560 272"
            className="w-full h-auto block"
            role="img"
            aria-label="Инженерный чертёж правила выбора G41 и G42 по ходу движения резца"
          >
            <DraftingSvgDefs prefix="s3" />
            <defs>
              <marker
                id="moveArrowDraftS3"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto"
              >
                <path d="M0 1 L8 5 L0 9 Z" fill="#0c5f78" />
              </marker>
            </defs>

            {/* Clean status banner */}
            <rect
              x="24"
              y="8"
              width="512"
              height="40"
              rx="8"
              fill={negativeR ? '#fee2e2' : '#dcfce7'}
              stroke={negativeR ? '#dc2626' : '#16a34a'}
              strokeWidth="1.2"
            />
            <text
              x="280"
              y="25"
              textAnchor="middle"
              fontSize="11.2"
              fontWeight="800"
              fill={negativeR ? '#991b1b' : '#14532d'}
            >
              {negativeR
                ? `Минус у R перевернул сторону на ${effectiveCode} — при T=${m.primaryTipNumber} резец врезается в металл!`
                : `Команда: ${effectiveCode} (лодочка ${isLeft ? 'СЛЕВА' : 'СПРАВА'} по ходу движения)`}
            </text>
            <text x="280" y="40" textAnchor="middle" fontSize="9.3" fill="#46453e" fontFamily="IBM Plex Mono, monospace">
              {negativeR
                ? 'B-64694RU-1/01 (стр. 156): −R допустим ТОЛЬКО при T=0/9'
                : `${frontTurret ? 'Передняя резцедержка (зеркало X)' : 'Задняя резцедержка'} · ход ${m.demo.cutDirectionSign} · R+${m.defaultNoseRadiusMm}`}
            </text>

            {/* Axis +X indicator showing rear (+X up) vs front (+X down) turret flip */}
            <g transform={`translate(28, ${frontTurret ? 114 : 186})`}>
              <line
                x1="0"
                y1="0"
                x2="0"
                y2={frontTurret ? 44 : -44}
                stroke="#096c80"
                strokeWidth="1.8"
              />
              <polygon
                points={frontTurret ? '0,50 -4,40 4,40' : '0,-50 -4,-40 4,-40'}
                fill="#096c80"
              />
              <text
                x="0"
                y={frontTurret ? 62 : -54}
                textAnchor="middle"
                fontSize="9.2"
                fontWeight="900"
                fill="#096c80"
                fontFamily="IBM Plex Mono, monospace"
              >
                +X
              </text>
            </g>

            {/* Steel workpiece (physically carved behind cutter when negativeR is ON!) */}
            <polygon
              points={carvedSteelPoints}
              fill="url(#s3-steel)"
              stroke="#1c1e1a"
              strokeWidth="1.5"
            />
            <polygon points={carvedSteelPoints} fill="url(#s3-hatch)" />

            {/* Under negativeR: show red hatched gouged metal zone + original dashed nominal contour */}
            {negativeR && (
              <>
                <rect
                  x="280"
                  y={metalOnTop ? edgeY - gougeDepth : edgeY}
                  width="216"
                  height={gougeDepth}
                  fill="url(#s3-error-hatch)"
                  stroke="#dc2626"
                  strokeWidth="1.2"
                />
                <line
                  x1="280"
                  y1={edgeY}
                  x2="496"
                  y2={edgeY}
                  stroke="#dc2626"
                  strokeWidth="1.5"
                  strokeDasharray="5 3"
                />
                <text
                  x="388"
                  y={metalOnTop ? edgeY - 6 : edgeY + 12}
                  textAnchor="middle"
                  fontSize="8.8"
                  fontWeight="800"
                  fill="#991b1b"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Срезанный брак (−R)
                </text>
              </>
            )}

            {/* DARK high-contrast unremoved stock strip ahead of the 35° VBMT insert */}
            <rect
              x="64"
              y={stockY}
              width="216"
              height="16"
              fill="url(#s3-stock)"
              stroke="#083344"
              strokeWidth="1.2"
            />
            <text
              x="166"
              y={stockY + 11.5}
              textAnchor="middle"
              fontSize="8.8"
              fontWeight="800"
              fill="#052c35"
              fontFamily="IBM Plex Mono, monospace"
            >
              Припуск (снимается)
            </text>

            {/* Machined contour behind cutter */}
            {!negativeR && (
              <line
                x1="280"
                y1={edgeY}
                x2="496"
                y2={edgeY}
                stroke="#16a34a"
                strokeWidth="3.2"
              />
            )}

            <text
              x="280"
              y={metalOnTop ? steelY + 28 : steelY + 42}
              textAnchor="middle"
              fontSize="11.2"
              fontWeight="800"
              fill="#1c1e1a"
            >
              {isInternal
                ? `МЕТАЛЛ ДЕТАЛИ (стенка отверстия ${metalOnTop ? 'сверху' : 'снизу'})`
                : `МЕТАЛЛ ДЕТАЛИ (наружный диаметр ${metalOnTop ? 'сверху' : 'снизу'})`}
            </text>

            {/* Feed direction arrow */}
            <line
              x1="468"
              y1={edgeY}
              x2="96"
              y2={edgeY}
              stroke="#0c5f78"
              strokeWidth="2.5"
              markerEnd="url(#moveArrowDraftS3)"
            />

            {/* Authentic 35° VBMT boat insert */}
            <g
              style={{ transition: 'transform 260ms ease' }}
              transform={`translate(280, ${insertCy})`}
            >
              <CadInsertSvg
                cx={0}
                cy={0}
                r={19}
                dirX={1}
                dirY={insertDirY}
                danger={negativeR}
                showCenter
              />
            </g>

            {/* Bottom dimension note */}
            <text x="280" y="256" textAnchor="middle" fontSize="9.4" fontWeight="700" fill="#5b584f" fontFamily="IBM Plex Mono, monospace">
              Взгляд вдоль подачи {m.demo.cutDirectionSign}: деталь {metalOnTop ? 'сверху' : 'снизу'} → инструмент {isLeft ? 'СЛЕВА (G41)' : 'СПРАВА (G42)'}
            </text>
          </svg>
        </BlueprintViewport>
      )}

      {/* 3 Tactile Flip Switches in 826 Drafting Card Style */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setIsInternal((v) => !v)}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            isInternal
              ? 'bg-[#baf3fc] border-[#0ea5c6] text-[#094754]'
              : 'bg-[#f8f4ea] border-[#aba290] hover:border-[#5f5b51] text-[#1c1e1a]'
          }`}
        >
          <div className="text-[10.5px] font-mono font-semibold opacity-75">1. Поверхность</div>
          <div className="text-xs font-extrabold mt-0.5">
            {isInternal ? 'Внутренняя расточка' : 'Наружное точение'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFrontTurret((v) => !v)}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            frontTurret
              ? 'bg-[#baf3fc] border-[#0ea5c6] text-[#094754]'
              : 'bg-[#f8f4ea] border-[#aba290] hover:border-[#5f5b51] text-[#1c1e1a]'
          }`}
        >
          <div className="text-[10.5px] font-mono font-semibold opacity-75">2. Резцедержка</div>
          <div className="text-xs font-extrabold mt-0.5">
            {frontTurret ? 'Передняя (зеркало X)' : 'Задняя (базовая)'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setNegativeR((v) => !v)}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            negativeR
              ? 'bg-[#fee2e2] border-[#dc2626] text-[#991b1b]'
              : 'bg-[#f8f4ea] border-[#aba290] hover:border-[#5f5b51] text-[#1c1e1a]'
          }`}
        >
          <div className="text-[10.5px] font-mono font-semibold opacity-75">3. Знак радиуса R</div>
          <div className="text-xs font-extrabold mt-0.5">
            {negativeR ? `Отрицательный (−${m.defaultNoseRadiusMm})` : `Положительный (+${m.defaultNoseRadiusMm})`}
          </div>
        </button>
      </div>
    </div>
  );
}
