import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Info, X } from 'lucide-react';
import { ControlDock } from './components/ControlDock';
import {
  ContainerViewport,
  type SceneProjectionSnapshot,
} from './three/ContainerViewport';
import type { ViewPresetId } from './types/container';

export default function App() {
  // Výchozí zobrazení: řez kontejnerem („bochník chleba“) s viditelnými vrstvami a interiérem
  const [activeView, setActiveView] = useState<ViewPresetId>('cutaway');
  const [viewRequestNonce, setViewRequestNonce] = useState(0);
  const [showDimensions, setShowDimensions] = useState(true);
  const [doorOpen, setDoorOpen] = useState(false);
  const [interiorLight, setInteriorLight] = useState(true);
  const [showJointLabels, setShowJointLabels] = useState(true);
  const cutawayPosition = 0.59; // těsně za dveřmi, ~4 130 mm podél délky 7 000 mm
  const [showCutawayLabels, setShowCutawayLabels] = useState(() => window.innerWidth >= 700);
  const [roofMm, setRoofMm] = useState(50);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const [projections, setProjections] = useState<SceneProjectionSnapshot>({
    dimensions: [],
    jointHotspot: null,
    jointCallouts: [],
    cutawayCallouts: [],
    viewportWidth: 1,
    viewportHeight: 1,
  });

  const handleSelectView = useCallback((view: ViewPresetId) => {
    setActiveView(view);
    setViewRequestNonce((n) => n + 1);
    if (view === 'joint') {
      setShowJointLabels(true);
    } else if (view === 'cutaway') {
      setShowCutawayLabels(window.innerWidth >= 700);
    }
  }, []);

  // Reset vrátí celý model do výchozího stavu, nejen kameru
  const handleResetView = useCallback(() => {
    setDoorOpen(false);
    setInteriorLight(true);
    setRoofMm(50);
    setShowDimensions(true);
    setShowJointLabels(true);
    setShowCutawayLabels(window.innerWidth >= 700);
    setViewRequestNonce((n) => n + 1);
  }, []);

  const handleToggleInteriorLight = useCallback(() => {
    setInteriorLight((v) => !v);
  }, []);

  const handleProjectionUpdate = useCallback((snapshot: SceneProjectionSnapshot) => {
    setProjections(snapshot);
  }, []);

  // Klávesová zkratka H pro skrytí / zobrazení spodní ovládací lišty
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape' && infoOpen) {
        setInfoOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [infoOpen]);

  const isJoint = activeView === 'joint';
  const isCutaway = activeView === 'cutaway';
  const compact = projections.viewportWidth < 640;
  const activeCallouts =
    isJoint && showJointLabels
      ? projections.jointCallouts
      : isCutaway && showCutawayLabels
      ? projections.cutawayCallouts.map((c) =>
          c.id === 'roofPanel' && roofMm === 120
            ? { ...c, text: c.text.replace('PU 50 mm (42 kg/m³)', 'PU 120 mm'), subtext: 'zatížení sněhem 80 kg/m²' }
            : c
        )
      : [];
  const num = (text: string) => Number(text.split('.')[0]);
  const legend = compact ? [...activeCallouts].sort((a, b) => num(a.text) - num(b.text)).map((c) => c.text) : [];

  // Číslice na telefonu se navzájem odsunou, když jsou příliš blízko
  const badges = compact
    ? activeCallouts.filter((c) => c.visible).map((c) => ({ id: c.id, n: num(c.text), x: c.anchorX ?? c.x, y: c.anchorY ?? c.y }))
    : [];
  for (let pass = 0; pass < 6; pass++) {
    badges.forEach((a, i) =>
      badges.slice(i + 1).forEach((b) => {
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        if (d >= 24) return;
        const ux = d ? (b.x - a.x) / d : 1;
        const uy = d ? (b.y - a.y) / d : 0;
        const push = (24 - d) / 2;
        a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      })
    );
  }

  // Na telefonu končí 3D scéna přesně nad ovládací lištou, ať je lišta jakkoli vysoká
  const [dockHeight, setDockHeight] = useState(180);
  useEffect(() => {
    const dock = document.querySelector<HTMLElement>('[data-dock]');
    if (!dock) return;
    const ro = new ResizeObserver(() => setDockHeight(dock.offsetHeight));
    ro.observe(dock);
    return () => ro.disconnect();
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#cddbd3] select-none">
      <div className="absolute inset-x-0 top-0 bottom-[var(--dock)] sm:bottom-0" style={{ '--dock': `${dockHeight}px` } as CSSProperties}>
      {/* 3D WebGL scéna přes celou obrazovku */}
      <div className="absolute inset-0">
        <ContainerViewport
          activeView={activeView}
          viewRequestNonce={viewRequestNonce}
          showDimensions={showDimensions}
          doorOpen={doorOpen}
          interiorLight={interiorLight}
          showJointLabels={showJointLabels}
          cutawayPosition={cutawayPosition}
          roofMm={roofMm}
          showCutawayLabels={showCutawayLabels}
          onProjectionUpdate={handleProjectionUpdate}
          onToggleInteriorLight={handleToggleInteriorLight}
          onUserInteract={() => setHasInteracted(true)}
        />
      </div>

      {/* SVG odkazové čáry pro popisky v režimech Řez a Detail spoje */}
      {!compact && activeCallouts.length > 0 && (
        <svg
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          viewBox={`0 0 ${projections.viewportWidth} ${projections.viewportHeight}`}
          aria-hidden="true"
        >
          {activeCallouts.map((c) => {
            if (!c.visible || c.anchorX === undefined || c.anchorY === undefined) return null;
            const kx = c.kneeX ?? c.x;
            const ky = c.kneeY ?? c.y;
            return (
              <g key={c.id}>
                <polyline
                  points={`${c.anchorX},${c.anchorY} ${kx},${ky} ${c.x},${c.y}`}
                  fill="none"
                  stroke="#17392c"
                  strokeOpacity="0.62"
                  strokeWidth="1.15"
                  strokeLinejoin="round"
                />
                <circle
                  cx={c.anchorX}
                  cy={c.anchorY}
                  r="3.2"
                  fill="#c8742a"
                  stroke="#ffffff"
                  strokeWidth="1.4"
                />
              </g>
            );
          })}
        </svg>
      )}

      {/* Kóty vnějších rozměrů (7 000 / 3 000 / 2 567 mm) */}
      {!isJoint && !isCutaway && showDimensions && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {projections.dimensions.map((d) =>
            d.visible ? (
              <div
                key={d.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 font-mono text-[11px] font-medium tabular-nums tracking-tight text-[#17392c] bg-[#F4F6F8]/90 px-1.5 py-0.5 border border-[#17392c]/16 shadow-xs whitespace-nowrap"
                style={{ left: `${Math.max(40, Math.min(projections.viewportWidth - 40, d.x))}px`, top: `${d.y}px` }}
              >
                {d.text}
              </div>
            ) : null
          )}
        </div>
      )}

      {/* Klikací značka rohového spoje na celkovém pohledu */}
      {!isJoint && !isCutaway && projections.jointHotspot?.visible && (
        <button
          type="button"
          onClick={() => handleSelectView('joint')}
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 border border-[#c8742a]/70 bg-[#ffffff]/92 px-2 py-1 text-[11px] font-medium text-[#8f4c13] shadow-sm transition-colors hover:bg-[#c8742a] hover:text-white whitespace-nowrap cursor-pointer"
          style={{
            left: `${projections.jointHotspot.x}px`,
            top: `${projections.jointHotspot.y}px`,
          }}
        >
          <span className="h-1.5 w-1.5 bg-current" aria-hidden="true" />
          <span>Detail spoje</span>
        </button>
      )}

      {/* Popisky vrstev a detailu spoje (nepřekrývající se levý a pravý sloupec) */}
      {badges.map((b) => (
        <span
          key={b.id}
          className="pointer-events-none absolute z-10 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white bg-[#c8742a] text-[11px] font-bold text-white shadow"
          style={{ left: `${b.x}px`, top: `${b.y}px` }}
        >
          {b.n}
        </span>
      ))}

      {!compact && activeCallouts.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {activeCallouts.map((c) => {
            if (!c.visible) return null;
            const alignRight = c.side === 'left';
            return (
              <div
                key={c.id}
                className={`absolute -translate-y-1/2 w-[148px] sm:w-[244px] border border-[#17392c]/18 bg-[#ffffff]/96 px-2.5 py-1.5 shadow-sm ${
                  alignRight ? '-translate-x-full text-right' : 'translate-x-0 text-left'
                }`}
                style={{ left: `${c.x}px`, top: `${c.y}px` }}
              >
                <div className="text-[11px] font-semibold leading-tight text-[#17392c]">
                  {c.text}
                </div>
                {c.subtext && (
                  <div className="mt-0.5 text-[10px] leading-tight text-[#4c6257]">{c.subtext}</div>
                )}
              </div>
            );
          })}
        </div>
      )}

      </div>

      {/* Minimální záhlaví vlevo nahoře */}
      <header className="pointer-events-none fixed left-4 top-4 z-20 max-w-[calc(100vw-32px)] sm:left-6 sm:top-5">
        <div className="pointer-events-auto inline-block">
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md bg-white/80 px-2 py-1 text-xs text-[#4c6257]">
            <span>
              {isJoint
                ? 'Detail spodního rohu'
                : isCutaway
                ? 'Řez kontejnerem a skladba vrstev'
                : '3D náhled exteriéru'}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setInfoOpen((v) => !v)}
              className="inline-flex items-center gap-1 font-medium text-[#8f4c13] underline-offset-2 hover:underline cursor-pointer"
              aria-expanded={infoOpen}
            >
              <Info className="h-3 w-3" aria-hidden="true" />
              <span>O modelu</span>
            </button>
          </div>

          {infoOpen && (
            <div className="mt-2.5 max-w-sm border border-[#17392c]/14 bg-[#ffffff]/96 p-3.5 text-xs leading-relaxed text-[#343E49] shadow-md">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-[#17392c]">
                  Technické parametry a zobrazení
                </p>
                <button
                  type="button"
                  onClick={() => setInfoOpen(false)}
                  className="p-0.5 text-[#5C6673] hover:text-[#17392c] cursor-pointer"
                  aria-label="Zavřít informace"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-1.5">
                Vnější vzhled odpovídá reálným fotografiím (antracitový ocelový rám, dvě bílá plastová okna s dvojsklem ISICAM, dveře s izolací EPS 20 kg/m³). V režimu <strong>Řez</strong> vidíte reálnou skladbu stěn (PU 50 mm, plech 0,3 mm RAL 9002), 3-žebrové střechy (50 nebo 120 mm) i šroubované podlahy (cetrisová deska 14 mm + PVC 2 mm).
              </p>
              <p className="mt-1.5">
                V interiéru lze kliknout přímo na bílý nástěnný vypínač nebo použít tlačítko{' '}
                <strong>Světlo: Zap / Vyp</strong> pro ovládání LED osvětlení. Spodní rohový spoj je zobrazen schematicky jako{' '}
                <strong className="font-semibold text-[#8f4c13]">náčrt</strong> bez uvádění rozměrů spojovacího materiálu.
              </p>
            </div>
          )}
        </div>
      </header>

      {/* Jemná nápověda ovládání, která zmizí po první interakci */}
      {isCutaway && !hasInteracted && !dockCollapsed && (
        <div className="pointer-events-none fixed right-4 top-5 z-10 hidden lg:block text-[11px] text-[#4c6257] whitespace-nowrap">
          Otáčení — tažením myší · Přiblížení — Ctrl + kolečko nebo gesto · Klikněte na bílý vypínač uvnitř pro zapnutí světla
        </div>
      )}

      {/* Sjednocená spodní ovládací lišta */}
      <ControlDock
        legend={legend}
        activeView={activeView}
        onSelectView={handleSelectView}
        onResetView={handleResetView}
        showDimensions={showDimensions}
        onToggleDimensions={() => setShowDimensions((v) => !v)}
        doorOpen={doorOpen}
        onToggleDoor={() => setDoorOpen((v) => !v)}
        interiorLight={interiorLight}
        onToggleInteriorLight={handleToggleInteriorLight}
        showJointLabels={showJointLabels}
        onToggleJointLabels={() => setShowJointLabels((v) => !v)}
        roofMm={roofMm}
        onChangeRoofMm={setRoofMm}
        showCutawayLabels={showCutawayLabels}
        onToggleCutawayLabels={() => setShowCutawayLabels((v) => !v)}
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((v) => !v)}
      />
    </main>
  );
}
