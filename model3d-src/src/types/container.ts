export const CONTAINER_DIMENSIONS = {
  length: 7.0, // 7000 мм (ось X)
  width: 3.0, // 3000 мм (ось Z)
  height: 2.567, // 2567 мм (ось Y)
  lengthMm: 7000,
  widthMm: 3000,
  heightMm: 2567,
  blockHeight: 0.22, // Высота опорных блоков (для доступа к осмотру нижнего узла, как на фото)
} as const;

export type ViewPresetId = 'hero' | 'front' | 'side' | 'roof' | 'joint' | 'cutaway';

export interface ProjectedLabel {
  id: string;
  text: string;
  subtext?: string;
  x: number;
  y: number;
  visible: boolean;
  anchorX?: number;
  anchorY?: number;
  kneeX?: number;
  kneeY?: number;
  side?: 'left' | 'right';
}

export interface JointCalloutDef {
  id: string;
  index: string;
  title: string;
  note: string;
  side: 'left' | 'right';
}

export const JOINT_CALLOUTS: JointCalloutDef[] = [
  {
    id: 'bottomBeam',
    index: '1',
    title: 'Podélný spodní nosník',
    note: 'Dle fotky, profil schematicky',
    side: 'left',
  },
  {
    id: 'diagonalBrace',
    index: '5',
    title: 'Diagonální výztuha',
    note: 'Uvnitř rámu (náčrt)',
    side: 'left',
  },
  {
    id: 'bottomSheet',
    index: '6',
    title: 'Spodní pozinkovaný plech',
    note: 'Výřez 45° jako na fotce',
    side: 'left',
  },
  {
    id: 'cornerPost',
    index: '2',
    title: 'Rohový sloupek rámu',
    note: 'S technologickým otvorem',
    side: 'right',
  },
  {
    id: 'hexBolts',
    index: '3',
    title: 'Šrouby rohového sloupku',
    note: 'Třída a rozměr bez specifikace',
    side: 'right',
  },
  {
    id: 'screws',
    index: '4',
    title: 'Samořezné šrouby podlahy',
    note: 'Upevnění plechu (náčrt)',
    side: 'right',
  },
];

export const CUTAWAY_CALLOUTS: JointCalloutDef[] = [
  {
    id: 'wallPanel',
    index: '1',
    title: 'Stěna: sendvičový panel PU 50 mm (42 kg/m³)',
    note: 'plech 0,3 mm · U = 0,71 W/m²·K',
    side: 'left',
  },
  {
    id: 'floorSub',
    index: '2',
    title: 'Podlaha: cetrisová deska 14 mm + PVC 2 mm',
    note: 'U/C profil · zatížení 200 kg/m²',
    side: 'left',
  },
  {
    id: 'floorFrame',
    index: '3',
    title: 'Rám podlahy (U/C profil)',
    note: 'pozink. ocel · šroubovaný bez svarů',
    side: 'left',
  },
  {
    id: 'roofPanel',
    index: '4',
    title: 'Střecha: 3-žebrový panel PU 50 mm (42 kg/m³)',
    note: 'zatížení sněhem 80 kg/m² · U = 0,37 W/m²·K',
    side: 'right',
  },
  {
    id: 'electrical',
    index: '5',
    title: 'Elektroinstalace: kabeláž NYM',
    note: 'zásuvky a vypínač · LED osvětlení',
    side: 'right',
  },
  {
    id: 'insulation',
    index: '6',
    title: 'Izolace stěn PU (42 kg/m³)',
    note: 'jádro 50 mm · TS EN 13501-1',
    side: 'right',
  },
];

export interface ViewPresetCamera {
  position: [number, number, number];
  target: [number, number, number];
}

// Všechny souřadnice počítají se zvýšením kontejneru na podpěrných blocích (+0,22 m)
export const VIEW_PRESETS: Record<ViewPresetId, ViewPresetCamera> = {
  // Celkový 3/4 pohled (levé čelo a přední fasáda dle fotky 2)
  hero: {
    position: [-7.2, 2.35, 6.4],
    target: [0.0, 1.35, 0.0],
  },
  // Přímý pohled na fasádu (dle fotky 1)
  front: {
    position: [0.0, 1.55, 9.8],
    target: [0.0, 1.42, 0.0],
  },
  // Boční pohled na plné čelo ze 3 panelů (dle fotky 3)
  side: {
    position: [-8.1, 1.55, 0.0],
    target: [0.0, 1.42, 0.0],
  },
  // Pohled shora na střechu a zvedací oka
  roof: {
    position: [4.6, 8.2, 5.6],
    target: [0.0, 1.65, 0.0],
  },
  // Detail spodního rohového spoje (dle fotky 4)
  joint: {
    position: [4.26, 0.06, 2.48],
    target: [3.22, 0.27, 1.24],
  },
  // Výchozí půl-řez kontejnerem („bochník chleba“) s pohledem do interiéru a na všechny vrstvy
  cutaway: {
    position: [5.45, 2.18, 4.35],
    target: [-0.25, 1.36, 0.0],
  },
};
