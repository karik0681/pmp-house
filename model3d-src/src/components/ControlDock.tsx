import {
  Box,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Layers,
  Lightbulb,
  RotateCcw,
  Ruler,
  ScanSearch,
  Tag,
} from 'lucide-react';
import {
  CONTAINER_DIMENSIONS,
  type ViewPresetId,
} from '../types/container';

interface ControlDockProps {
  legend: string[];
  activeView: ViewPresetId;
  onSelectView: (view: ViewPresetId) => void;
  onResetView: () => void;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  doorOpen: boolean;
  onToggleDoor: () => void;
  interiorLight: boolean;
  onToggleInteriorLight: () => void;
  jointExplode: number;
  onChangeJointExplode: (value: number) => void;
  showJointLabels: boolean;
  onToggleJointLabels: () => void;
  cutawayPosition: number;
  roofMm: number;
  onChangeRoofMm: (mm: number) => void;
  onChangeCutawayPosition: (value: number) => void;
  showCutawayLabels: boolean;
  onToggleCutawayLabels: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

const EXTERIOR_VIEWS: Array<{ id: ViewPresetId; label: string }> = [
  { id: 'front', label: 'Čelo' },
  { id: 'side', label: 'Bok' },
  { id: 'roof', label: 'Střecha' },
];

export function ControlDock({
  legend,
  activeView,
  onSelectView,
  onResetView,
  showDimensions,
  onToggleDimensions,
  doorOpen,
  onToggleDoor,
  interiorLight,
  onToggleInteriorLight,
  jointExplode,
  onChangeJointExplode,
  showJointLabels,
  onToggleJointLabels,
  cutawayPosition,
  roofMm,
  onChangeRoofMm,
  onChangeCutawayPosition,
  showCutawayLabels,
  onToggleCutawayLabels,
  collapsed,
  onToggleCollapsed,
}: ControlDockProps) {
  const isJoint = activeView === 'joint';
  const isCutaway = activeView === 'cutaway';
  const isExterior = !isJoint && !isCutaway;
  const cutawayMm = Math.round(cutawayPosition * CONTAINER_DIMENSIONS.lengthMm);
  const labelsOn = isJoint ? showJointLabels : showCutawayLabels;

  return (
    <div
      data-dock
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 pb-[max(12px,env(safe-area-inset-bottom))] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] transition-motion ${
        collapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
      }`}
    >

      {/* Hlavní spodní ovládací lišta (bez backdrop-filter nad WebGL) */}
      <div className="pointer-events-auto w-full max-w-[1040px] rounded-lg border border-[#17392c]/12 bg-[#ffffff]/95 shadow-[0_8px_30px_rgba(20,25,31,0.12)]">
        {/* Telefon: očíslovaný seznam místo plovoucích popisků */}
        {legend.length > 0 && (
          <ol className={`grid gap-x-3 gap-y-0.5 border-b border-[#17392c]/10 px-3 py-2 text-[11px] leading-snug text-[#17392c] sm:hidden ${isJoint ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {legend.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        )}

        {/* Kontextová lišta pro režim Detail spoje */}
        {isJoint && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#17392c]/10 px-3.5 py-2 max-sm:hidden">
            <div className="hidden min-w-0 sm:block">
              <div className="text-xs font-semibold text-[#17392c] leading-tight">
                Spodní rohový spoj · Dle fotky (náčrt)
              </div>
              <div className="text-[11px] text-[#4c6257] leading-tight truncate">
                Pohled zespodu na výřez 45° a styk profilů; rozměry spojovacího materiálu bez specifikace
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <label className="flex items-center gap-2 text-xs text-[#2c4a3e] whitespace-nowrap">
                <span>Rozložení</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(jointExplode * 100)}
                  onChange={(e) => onChangeJointExplode(Number(e.target.value) / 100)}
                  className="architectural-slider w-24 sm:w-28"
                  aria-label="Rozložení dílů rohového spoje"
                />
                <span className="w-8 text-right font-mono text-[11px] tabular-nums text-[#17392c]">
                  {Math.round(jointExplode * 100)}%
                </span>
              </label>

              <button
                type="button"
                onClick={onToggleJointLabels}
                className={`flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showJointLabels
                    ? 'border-[#c8742a]/50 bg-[#c8742a]/10 text-[#8f4c13]'
                    : 'border-[#17392c]/12 bg-white text-[#2c4a3e] hover:bg-[#dce9e1]'
                }`}
                aria-pressed={showJointLabels}
              >
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Popisky</span>
              </button>
            </div>
          </div>
        )}

        {/* Kontextová lišta pro výchozí režim Řez */}
        {isCutaway && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#17392c]/10 px-3.5 py-2">
            <div className="hidden min-w-0 sm:block">
              <div className="text-xs font-semibold text-[#17392c] leading-tight">
                Řez kontejnerem · Skladba stěn, střechy a podlahy
              </div>
              <div className="text-[11px] text-[#4c6257] leading-tight truncate">
                Stěny PU 50 mm · 3-žebrová střecha 50 / 120 mm · cetrisová deska 14 mm + PVC 2 mm · elektroinstalace NYM
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 max-sm:w-full">
              <div className="flex items-center gap-1.5 text-xs text-[#2c4a3e] whitespace-nowrap" role="group" aria-label="Tloušťka střechy">
                <span>Střecha</span>
                {[50, 120].map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    onClick={() => onChangeRoofMm(mm)}
                    aria-pressed={roofMm === mm}
                    className={`h-7 rounded-md border px-2.5 text-xs font-semibold cursor-pointer ${
                      roofMm === mm ? 'border-[#17392c] bg-[#17392c] text-white' : 'border-[#17392c]/20 bg-white text-[#17392c]'
                    }`}
                  >
                    {mm} mm
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs text-[#2c4a3e] whitespace-nowrap">
                <span>Poloha řezu</span>
                <input
                  type="range"
                  min={15}
                  max={85}
                  step={1}
                  value={Math.round(cutawayPosition * 100)}
                  onChange={(e) => onChangeCutawayPosition(Number(e.target.value) / 100)}
                  className="architectural-slider w-24 sm:w-32"
                  aria-label="Poloha řezu po délce kontejneru 7000 milimetrů"
                />
                <span className="w-[60px] text-right font-mono text-[11px] tabular-nums text-[#17392c]">
                  {cutawayMm.toLocaleString('cs-CZ')} mm
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Kontextová lišta s pohledy pro celý kontejner */}
        {isExterior && (
          <div className="flex items-center justify-between gap-2 border-b border-[#17392c]/10 px-3.5 py-1.5">
            <span className="hidden text-[11px] font-medium text-[#4c6257] whitespace-nowrap sm:inline">
              Rychlé pohledy
            </span>
            <div className="flex items-center gap-1" role="group" aria-label="Úhly kamery">
              <button
                type="button"
                onClick={() => onSelectView('hero')}
                className={`flex h-7 items-center rounded px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'hero'
                    ? 'bg-[#17392c] text-white'
                    : 'text-[#2c4a3e] hover:bg-[#17392c]/8 hover:text-[#17392c]'
                }`}
                aria-pressed={activeView === 'hero'}
              >
                3/4 pohled
              </button>
              {EXTERIOR_VIEWS.map((btn) => {
                const active = activeView === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => onSelectView(btn.id)}
                    className={`flex h-7 items-center rounded px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#17392c] text-white'
                        : 'text-[#2c4a3e] hover:bg-[#17392c]/8 hover:text-[#17392c]'
                    }`}
                    aria-pressed={active}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Hlavní řada ovládacích prvků */}
        <div className="flex flex-wrap items-center justify-center gap-2 px-2.5 py-2 lg:justify-between">
          {/* Hlavní režimy */}
          <div className="grid w-full grid-cols-3 gap-1 sm:flex sm:w-auto [&>button]:justify-center" role="group" aria-label="Režimy zobrazení">
            <button
              type="button"
              onClick={() => onSelectView('cutaway')}
              className={`flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isCutaway
                  ? 'border-[#17392c] bg-[#17392c] text-[#ffffff]'
                  : 'border-[#17392c]/20 bg-white text-[#17392c] hover:bg-[#dce9e1]'
              }`}
              aria-pressed={isCutaway}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Řez</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('hero')}
              className={`flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isExterior
                  ? 'border-[#17392c] bg-[#17392c] text-[#ffffff]'
                  : 'border-[#17392c]/16 bg-white text-[#2c4a3e] hover:bg-[#dce9e1] hover:text-[#17392c]'
              }`}
              aria-pressed={isExterior}
            >
              <Box className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Celý kontejner</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('joint')}
              className={`flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isJoint
                  ? 'border-[#c8742a] bg-[#c8742a] text-white'
                  : 'border-[#c8742a]/45 bg-[#c8742a]/8 text-[#8f4c13] hover:bg-[#c8742a]/16'
              }`}
              aria-pressed={isJoint}
            >
              <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Detail spoje</span>
            </button>
          </div>

          <div className="hidden h-5 w-px bg-[#17392c]/12 shrink-0 lg:block" aria-hidden="true" />

          {/* Přepínače funkcí */}
          <div className={`${isJoint ? 'hidden' : 'flex'} items-center justify-center gap-1 max-sm:[&>button]:px-2 max-sm:[&>button>svg]:hidden`} role="group" aria-label="Funkce modelu">
            <button
              type="button"
              onClick={onToggleInteriorLight}
              disabled={isJoint}
              className={`flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isJoint
                  ? 'border-[#17392c]/10 bg-[#17392c]/5 text-[#9AA3AE] opacity-55 pointer-events-none'
                  : interiorLight
                  ? 'border-[#D18B2E]/50 bg-[#FFF3DB] text-[#8A540E] cursor-pointer'
                  : 'border-[#17392c]/12 bg-white text-[#4c6257] hover:bg-[#dce9e1] hover:text-[#17392c] cursor-pointer'
              }`}
              aria-pressed={interiorLight}
              title="Zapnout nebo vypnout vnitřní LED osvětlení"
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{interiorLight ? 'Světlo: Zap' : 'Světlo: Vyp'}</span>
            </button>

            {(isCutaway || isJoint) && (
              <button
                type="button"
                onClick={isJoint ? onToggleJointLabels : onToggleCutawayLabels}
                disabled={isJoint}
                className={`flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isJoint
                    ? 'bg-[#17392c]/5 text-[#9AA3AE] opacity-55 pointer-events-none'
                    : labelsOn
                    ? 'bg-[#17392c]/10 text-[#17392c] cursor-pointer'
                    : 'text-[#4c6257] hover:bg-[#17392c]/8 hover:text-[#17392c] cursor-pointer'
                }`}
                aria-pressed={labelsOn}
                title="Zobrazit nebo skrýt popisky vrstev"
              >
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Popisky</span>
              </button>
            )}

            {isExterior && (
              <button
                type="button"
                onClick={onToggleDimensions}
                className={`flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showDimensions
                    ? 'bg-[#17392c]/10 text-[#17392c]'
                    : 'text-[#4c6257] hover:bg-[#17392c]/8 hover:text-[#17392c]'
                }`}
                aria-pressed={showDimensions}
                title="Zobrazit vnější rozměry"
              >
                <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rozměry</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDoor}
              disabled={isJoint}
              className={`flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isJoint
                  ? 'bg-[#17392c]/5 text-[#9AA3AE] opacity-55 pointer-events-none'
                  : doorOpen
                  ? 'bg-[#17392c]/10 text-[#17392c] cursor-pointer'
                  : 'text-[#4c6257] hover:bg-[#17392c]/8 hover:text-[#17392c] cursor-pointer'
              }`}
              aria-pressed={doorOpen}
              title="Otevřít nebo zavřít dveře"
            >
              <DoorOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dveře</span>
            </button>

            <button
              type="button"
              onClick={onResetView}
              disabled={isJoint}
              className={`flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isJoint
                  ? 'bg-[#17392c]/5 text-[#9AA3AE] opacity-55 pointer-events-none'
                  : 'text-[#4c6257] hover:bg-[#17392c]/8 hover:text-[#17392c] cursor-pointer'
              }`}
              title="Obnovit výchozí úhel kamery"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Resetovat pohled</span><span className="sm:hidden">Reset</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
