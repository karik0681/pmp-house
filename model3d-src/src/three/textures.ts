import * as THREE from 'three';

export interface ProceduralTextureSet {
  panelAlbedo: THREE.CanvasTexture;
  panelNormal: THREE.CanvasTexture;
  panelRoughness: THREE.CanvasTexture;
  roofAlbedo: THREE.CanvasTexture;
  roofNormal: THREE.CanvasTexture;
  galvAlbedo: THREE.CanvasTexture;
  galvRoughness: THREE.CanvasTexture;
  steelRoughness: THREE.CanvasTexture;
  steelNormal: THREE.CanvasTexture;
  concreteAlbedo: THREE.CanvasTexture;
  concreteRoughness: THREE.CanvasTexture;
  blockAlbedo: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodRoughness: THREE.CanvasTexture;
  insulationAlbedo: THREE.CanvasTexture;
  insulationNormal: THREE.CanvasTexture;
  epsAlbedo: THREE.CanvasTexture;
  epsNormal: THREE.CanvasTexture;
  cementAlbedo: THREE.CanvasTexture;
  osbAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Не удалось создать 2D-контекст для процедурной текстуры');
  }
  return [canvas, ctx];
}

function buildNormalFromHeight(
  heightData: Float32Array,
  size: number,
  strength: number
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heightData[y * size + xp] - heightData[y * size + xm]) * strength;
      const dy = (heightData[yp * size + x] - heightData[ym * size + x]) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function configureTexture(
  tex: THREE.Texture,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): void {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const anisotropy = Math.max(1, Math.min(maxAnisotropy, 16));
  const disposable: THREE.Texture[] = [];

  // 1. Subtle vertical micro-ribbed sandwich panels matching Photos 1-3
  const pSize = 512;
  const [panelCanvas, pCtx] = createCanvas(pSize);
  const [panelRoughCanvas, prCtx] = createCanvas(pSize);
  const pHeight = new Float32Array(pSize * pSize);

  const ribCount = 14;
  for (let x = 0; x < pSize; x++) {
    const ribPhase = ((x / pSize) * ribCount) % 1;
    // Crisp flat-band micro-groove matching real sandwich panels
    let h = 1.0;
    if (ribPhase < 0.08) h = 1.0 - ribPhase / 0.08;
    else if (ribPhase < 0.16) h = 0.0;
    else if (ribPhase < 0.24) h = (ribPhase - 0.16) / 0.08;
    else h = 1.0;

    const shade = Math.round(234 + h * 16);
    pCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    pCtx.fillRect(x, 0, 1, pSize);

    const rough = Math.round(166 - h * 18);
    prCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
    prCtx.fillRect(x, 0, 1, pSize);

    for (let y = 0; y < pSize; y++) {
      const micro = (hash2D(x * 0.5, y * 0.5) - 0.5) * 0.03;
      pHeight[y * pSize + x] = h * 0.72 + micro;
    }
  }
  const panelAlbedo = new THREE.CanvasTexture(panelCanvas);
  const panelRoughness = new THREE.CanvasTexture(panelRoughCanvas);
  const panelNormal = buildNormalFromHeight(pHeight, pSize, 1.35) as unknown as THREE.CanvasTexture;
  configureTexture(panelAlbedo, true, anisotropy, 1, 1);
  configureTexture(panelRoughness, false, anisotropy, 1, 1);
  configureTexture(panelNormal, false, anisotropy, 1, 1);
  disposable.push(panelAlbedo, panelRoughness, panelNormal);

  // 2. Trapezoidal roof deck texture
  const rSize = 512;
  const [roofCanvas, rCtx] = createCanvas(rSize);
  const rHeight = new Float32Array(rSize * rSize);
  const roofRibs = 10;
  for (let x = 0; x < rSize; x++) {
    const phase = ((x / rSize) * roofRibs) % 1;
    let h = 0;
    if (phase < 0.12) h = phase / 0.12;
    else if (phase < 0.42) h = 1;
    else if (phase < 0.54) h = 1 - (phase - 0.42) / 0.12;
    else h = 0;

    const shade = Math.round(212 + h * 30);
    rCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    rCtx.fillRect(x, 0, 1, rSize);

    for (let y = 0; y < rSize; y++) {
      rHeight[y * rSize + x] = h + (hash2D(x * 0.4, y * 0.4) - 0.5) * 0.04;
    }
  }
  const roofAlbedo = new THREE.CanvasTexture(roofCanvas);
  const roofNormal = buildNormalFromHeight(rHeight, rSize, 2.5) as unknown as THREE.CanvasTexture;
  configureTexture(roofAlbedo, true, anisotropy, 2, 1);
  configureTexture(roofNormal, false, anisotropy, 2, 1);
  disposable.push(roofAlbedo, roofNormal);

  // 3. Raw galvanized zinc sheet texture (spangled matte steel for underside floor cladding as in Photo 4!)
  const gSize = 256;
  const [gCanvas, gCtx] = createCanvas(gSize);
  const [grCanvas, grCtx] = createCanvas(gSize);
  gCtx.fillStyle = '#9AA3A6';
  gCtx.fillRect(0, 0, gSize, gSize);
  grCtx.fillStyle = '#969696';
  grCtx.fillRect(0, 0, gSize, gSize);

  for (let i = 0; i < 650; i++) {
    const cx = hash2D(i, 1.9) * gSize;
    const cy = hash2D(i, 8.7) * gSize;
    const r = 4 + hash2D(i, 3.4) * 14;
    const v = 135 + Math.floor(hash2D(i, 5.2) * 52);
    gCtx.fillStyle = `rgba(${v},${v + 3},${v},0.34)`;
    gCtx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + hash2D(i, k) * 0.5;
      const rad = r * (0.6 + hash2D(i + k, 4.1) * 0.6);
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (k === 0) gCtx.moveTo(px, py);
      else gCtx.lineTo(px, py);
    }
    gCtx.closePath();
    gCtx.fill();

    const rv = 112 + Math.floor(hash2D(i, 9.9) * 86);
    grCtx.fillStyle = `rgba(${rv},${rv},${rv},0.4)`;
    grCtx.beginPath();
    grCtx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
    grCtx.fill();
  }
  const galvAlbedo = new THREE.CanvasTexture(gCanvas);
  const galvRoughness = new THREE.CanvasTexture(grCanvas);
  configureTexture(galvAlbedo, true, anisotropy, 3, 2);
  configureTexture(galvRoughness, false, anisotropy, 3, 2);
  disposable.push(galvAlbedo, galvRoughness);

  // 4. Subtle powder-coated anthracite steel frame grain
  const sSize = 256;
  const [srCanvas, srCtx] = createCanvas(sSize);
  const sHeight = new Float32Array(sSize * sSize);
  srCtx.fillStyle = '#969696';
  srCtx.fillRect(0, 0, sSize, sSize);
  for (let y = 0; y < sSize; y++) {
    for (let x = 0; x < sSize; x++) {
      const n = hash2D(x * 1.7, y * 1.7);
      const n2 = hash2D(Math.floor(x / 3), Math.floor(y / 3));
      sHeight[y * sSize + x] = n * 0.35 + n2 * 0.65;
    }
  }
  for (let i = 0; i < 6000; i++) {
    const x = Math.floor(hash2D(i, 2.7) * sSize);
    const y = Math.floor(hash2D(i, 5.1) * sSize);
    const v = 132 + Math.floor((hash2D(i, 8.3) - 0.5) * 40);
    srCtx.fillStyle = `rgb(${v},${v},${v})`;
    srCtx.fillRect(x, y, 2, 2);
  }
  const steelRoughness = new THREE.CanvasTexture(srCanvas);
  const steelNormal = buildNormalFromHeight(sHeight, sSize, 0.28) as unknown as THREE.CanvasTexture;
  configureTexture(steelRoughness, false, anisotropy, 2, 2);
  configureTexture(steelNormal, false, anisotropy, 2, 2);
  disposable.push(steelRoughness, steelNormal);

  // 5. Light concrete showroom slab
  const cSize = 512;
  const [cCanvas, cCtx] = createCanvas(cSize);
  const [crCanvas, crCtx] = createCanvas(cSize);
  cCtx.fillStyle = '#D8DDE2';
  cCtx.fillRect(0, 0, cSize, cSize);
  crCtx.fillStyle = '#DFDFDF';
  crCtx.fillRect(0, 0, cSize, cSize);
  for (let i = 0; i < 1600; i++) {
    const x = hash2D(i, 11.4) * cSize;
    const y = hash2D(i, 17.8) * cSize;
    const r = 6 + hash2D(i, 23.1) * 28;
    const light = hash2D(i, 31.2) > 0.5;
    cCtx.fillStyle = light ? 'rgba(236,240,244,0.08)' : 'rgba(166,175,184,0.07)';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
    crCtx.fillStyle = light ? 'rgba(235,235,235,0.1)' : 'rgba(182,182,182,0.09)';
    crCtx.beginPath();
    crCtx.arc(x, y, r, 0, Math.PI * 2);
    crCtx.fill();
  }
  cCtx.strokeStyle = 'rgba(120, 130, 140, 0.18)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(0, 0, cSize, cSize);
  const concreteAlbedo = new THREE.CanvasTexture(cCanvas);
  const concreteRoughness = new THREE.CanvasTexture(crCanvas);
  configureTexture(concreteAlbedo, true, anisotropy, 18, 18);
  configureTexture(concreteRoughness, false, anisotropy, 18, 18);
  disposable.push(concreteAlbedo, concreteRoughness);

  // 6. Concrete support block texture (matte sandy grey as in Photos 1-3)
  const bSize = 256;
  const [bCanvas, bCtx] = createCanvas(bSize);
  bCtx.fillStyle = '#C9C4BA';
  bCtx.fillRect(0, 0, bSize, bSize);
  for (let i = 0; i < 4200; i++) {
    const x = hash2D(i, 1.1) * bSize;
    const y = hash2D(i, 6.7) * bSize;
    const v = 165 + Math.floor(hash2D(i, 4.9) * 55);
    bCtx.fillStyle = `rgba(${v},${v - 5},${v - 14},0.28)`;
    bCtx.fillRect(x, y, 2, 2);
  }
  const blockAlbedo = new THREE.CanvasTexture(bCanvas);
  configureTexture(blockAlbedo, true, anisotropy, 1, 1);
  disposable.push(blockAlbedo);

  // 7. Interior oak plank floor
  const wSize = 512;
  const [wCanvas, wCtx] = createCanvas(wSize);
  const [wrCanvas, wrCtx] = createCanvas(wSize);
  const plankRows = 8;
  const plankH = wSize / plankRows;
  for (let row = 0; row < plankRows; row++) {
    const toneShift = (hash2D(row, 4.4) - 0.5) * 18;
    wCtx.fillStyle = `rgb(${Math.round(186 + toneShift)},${Math.round(160 + toneShift * 0.85)},${Math.round(126 + toneShift * 0.65)})`;
    wCtx.fillRect(0, row * plankH, wSize, plankH);
    for (let s = 0; s < 28; s++) {
      const sy = row * plankH + (s / 28) * plankH;
      const alpha = 0.05;
      wCtx.fillStyle = hash2D(row * 30 + s, 9.1) > 0.5 ? `rgba(110,82,52,${alpha})` : `rgba(225,205,175,${alpha})`;
      wCtx.fillRect(0, sy, wSize, 1.5);
    }
    wCtx.fillStyle = 'rgba(92, 70, 48, 0.35)';
    wCtx.fillRect(0, row * plankH, wSize, 1.5);
    const rv = Math.round(165 + (hash2D(row, 12.1) - 0.5) * 26);
    wrCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    wrCtx.fillRect(0, row * plankH, wSize, plankH);
  }
  const woodAlbedo = new THREE.CanvasTexture(wCanvas);
  const woodRoughness = new THREE.CanvasTexture(wrCanvas);
  configureTexture(woodAlbedo, true, anisotropy, 2.5, 1.4);
  configureTexture(woodRoughness, false, anisotropy, 2.5, 1.4);
  disposable.push(woodAlbedo, woodRoughness);

  // 8. Soft radial contact shadow under elevated container footprint
  const csW = 512;
  const csH = 256;
  const csCanvas = document.createElement('canvas');
  csCanvas.width = csW;
  csCanvas.height = csH;
  const csCtx = csCanvas.getContext('2d')!;
  csCtx.clearRect(0, 0, csW, csH);
  const drawSoft = (insetX: number, insetY: number, alpha: number, blurPx: number) => {
    csCtx.save();
    csCtx.filter = `blur(${blurPx}px)`;
    csCtx.fillStyle = `rgba(18, 24, 32, ${alpha})`;
    csCtx.fillRect(insetX, insetY, csW - insetX * 2, csH - insetY * 2);
    csCtx.restore();
  };
  drawSoft(26, 22, 0.34, 24);
  drawSoft(44, 34, 0.42, 12);
  drawSoft(56, 44, 0.32, 5);
  const contactShadow = new THREE.CanvasTexture(csCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;
  disposable.push(contactShadow);

  // 9. Dense amber/yellow closed-cell Polyurethane (PU) foam texture (42 kg/m³)
  const iSize = 256;
  const [iCanvas, iCtx] = createCanvas(iSize);
  const iHeight = new Float32Array(iSize * iSize);
  iCtx.fillStyle = '#E5B035';
  iCtx.fillRect(0, 0, iSize, iSize);
  for (let i = 0; i < 4800; i++) {
    const x = hash2D(i, 12.7) * iSize;
    const y = hash2D(i, 3.1) * iSize;
    const r = 1.0 + hash2D(i, 9.3) * 2.6;
    const shade = hash2D(i, 7.9);
    if (shade > 0.58) {
      iCtx.fillStyle = 'rgba(252, 224, 122, 0.52)';
    } else if (shade > 0.25) {
      iCtx.fillStyle = 'rgba(202, 138, 22, 0.44)';
    } else {
      iCtx.fillStyle = 'rgba(162, 102, 14, 0.34)';
    }
    iCtx.beginPath();
    iCtx.arc(x, y, r, 0, Math.PI * 2);
    iCtx.fill();
  }
  for (let y = 0; y < iSize; y++) {
    for (let x = 0; x < iSize; x++) {
      const f1 = hash2D(x * 1.1, y * 1.1);
      const f2 = hash2D(Math.floor(x / 3), Math.floor(y / 3));
      iHeight[y * iSize + x] = f1 * 0.45 + f2 * 0.55;
    }
  }
  const insulationAlbedo = new THREE.CanvasTexture(iCanvas);
  const insulationNormal = buildNormalFromHeight(iHeight, iSize, 1.0) as unknown as THREE.CanvasTexture;
  configureTexture(insulationAlbedo, true, anisotropy, 2, 2);
  configureTexture(insulationNormal, false, anisotropy, 2, 2);
  disposable.push(insulationAlbedo, insulationNormal);

  // 10. White beaded Expanded Polystyrene (EPS) core texture for entrance door (20 kg/m³)
  const eSize = 256;
  const [eCanvas, eCtx] = createCanvas(eSize);
  const eHeight = new Float32Array(eSize * eSize);
  eCtx.fillStyle = '#EFEFEF';
  eCtx.fillRect(0, 0, eSize, eSize);
  for (let i = 0; i < 1200; i++) {
    const cx = hash2D(i, 5.1) * eSize;
    const cy = hash2D(i, 9.7) * eSize;
    const r = 3.2 + hash2D(i, 2.9) * 3.8;
    const tone = 228 + Math.floor(hash2D(i, 4.4) * 26);
    eCtx.fillStyle = `rgb(${tone},${tone},${tone + 2 > 255 ? 255 : tone + 2})`;
    eCtx.strokeStyle = 'rgba(170, 176, 184, 0.55)';
    eCtx.lineWidth = 0.8;
    eCtx.beginPath();
    eCtx.arc(cx, cy, r, 0, Math.PI * 2);
    eCtx.fill();
    eCtx.stroke();
  }
  for (let y = 0; y < eSize; y++) {
    for (let x = 0; x < eSize; x++) {
      eHeight[y * eSize + x] = hash2D(Math.floor(x / 4), Math.floor(y / 4));
    }
  }
  const epsAlbedo = new THREE.CanvasTexture(eCanvas);
  const epsNormal = buildNormalFromHeight(eHeight, eSize, 0.8) as unknown as THREE.CanvasTexture;
  configureTexture(epsAlbedo, true, anisotropy, 2, 6);
  configureTexture(epsNormal, false, anisotropy, 2, 6);
  disposable.push(epsAlbedo, epsNormal);

  // 11. Grey fibrous 14 mm cement-bonded particle board (ЦСП) texture
  const cbSize = 256;
  const [cbCanvas, cbCtx] = createCanvas(cbSize);
  cbCtx.fillStyle = '#8A9096';
  cbCtx.fillRect(0, 0, cbSize, cbSize);
  for (let i = 0; i < 3400; i++) {
    const x = hash2D(i, 7.2) * cbSize;
    const y = hash2D(i, 2.8) * cbSize;
    const w = 1.5 + hash2D(i, 6.1) * 5.0;
    const h = 0.8 + hash2D(i, 1.9) * 1.8;
    const pick = hash2D(i, 8.8);
    cbCtx.fillStyle =
      pick > 0.62
        ? 'rgba(182, 188, 192, 0.62)'
        : pick > 0.28
        ? 'rgba(98, 104, 110, 0.56)'
        : 'rgba(138, 134, 126, 0.52)';
    cbCtx.fillRect(x, y, w, h);
  }
  const cementAlbedo = new THREE.CanvasTexture(cbCanvas);
  configureTexture(cementAlbedo, true, anisotropy, 5, 1);
  disposable.push(cementAlbedo);

  // 12. Retained fallback OSB texture reference
  const oSize = 256;
  const [oCanvas, oCtx] = createCanvas(oSize);
  oCtx.fillStyle = '#B88D56';
  oCtx.fillRect(0, 0, oSize, oSize);
  for (let i = 0; i < 1400; i++) {
    const x = hash2D(i, 4.3) * oSize;
    const y = hash2D(i, 8.1) * oSize;
    const w = 5 + hash2D(i, 1.8) * 15;
    const h = 2 + hash2D(i, 6.4) * 5;
    const ang = hash2D(i, 3.7) * Math.PI;
    const pick = hash2D(i, 9.6);
    oCtx.save();
    oCtx.translate(x, y);
    oCtx.rotate(ang);
    oCtx.fillStyle =
      pick > 0.62
        ? 'rgba(214, 178, 122, 0.68)'
        : pick > 0.3
        ? 'rgba(146, 102, 54, 0.62)'
        : 'rgba(176, 132, 74, 0.58)';
    oCtx.fillRect(-w / 2, -h / 2, w, h);
    oCtx.restore();
  }
  const osbAlbedo = new THREE.CanvasTexture(oCanvas);
  configureTexture(osbAlbedo, true, anisotropy, 4, 1);
  disposable.push(osbAlbedo);

  return {
    panelAlbedo,
    panelNormal,
    panelRoughness,
    roofAlbedo,
    roofNormal,
    galvAlbedo,
    galvRoughness,
    steelRoughness,
    steelNormal,
    concreteAlbedo,
    concreteRoughness,
    blockAlbedo,
    woodAlbedo,
    woodRoughness,
    insulationAlbedo,
    insulationNormal,
    epsAlbedo,
    epsNormal,
    cementAlbedo,
    osbAlbedo,
    contactShadow,
    dispose: () => {
      disposable.forEach((t) => t.dispose());
    },
  };
}
