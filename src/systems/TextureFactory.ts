import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 8
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface TextureBundle {
  terrazzoFloor: THREE.CanvasTexture;
  linoleumCorridor: THREE.CanvasTexture;
  linoleumCafeteria: THREE.CanvasTexture;
  woodFloor: THREE.CanvasTexture;
  woodDark: THREE.CanvasTexture;
  foamMat: THREE.CanvasTexture;
  sleepCarpet: THREE.CanvasTexture;
  concreteFloor: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  wallReception: THREE.CanvasTexture;
  wallCorridor: THREE.CanvasTexture;
  wallClassroom: THREE.CanvasTexture;
  wallPlayground: THREE.CanvasTexture;
  wallCafeteria: THREE.CanvasTexture;
  wallSleeping: THREE.CanvasTexture;
  wallOffice: THREE.CanvasTexture;
  exteriorBrick: THREE.CanvasTexture;
  exteriorBump: THREE.CanvasTexture;
  ceilingTile: THREE.CanvasTexture;
  chalkboard: THREE.CanvasTexture;
  noticeBoard: THREE.CanvasTexture;
  signKindergarten: THREE.CanvasTexture;
  signRestricted: THREE.CanvasTexture;
  clockDial: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  drawings: THREE.CanvasTexture[];
  alphabetBanner: THREE.CanvasTexture;
  carpetOffice: THREE.CanvasTexture;
  doorWood: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedBundle: TextureBundle | null = null;

function createTerrazzo(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seededRand(101);
  ctx.fillStyle = '#c8bfb0';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tile grid
  ctx.strokeStyle = 'rgba(55, 48, 42, 0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Terrazzo speckles in muted palette
  const chips = ['#7954A8', '#E7C75B', '#5799CB', '#78A96C', '#685f54', '#e8e0d2', '#9c8b78'];
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = chips[Math.floor(rand() * chips.length)];
    ctx.globalAlpha = 0.25 + rand() * 0.4;
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1.5 + rand() * 4.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + r, y + (rand() - 0.5) * r);
    ctx.lineTo(x + (rand() - 0.5) * r, y + r);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Dirt & scuff patina
  for (let i = 0; i < 18; i++) {
    const gx = rand() * 512;
    const gy = rand() * 512;
    const gr = 30 + rand() * 65;
    const grad = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    grad.addColorStop(0, 'rgba(38, 30, 28, 0.16)');
    grad.addColorStop(1, 'rgba(38, 30, 28, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  return finalizeColorTex(c, 3, 2.5);
}

function createCheckerLinoleum(colorA: string, colorB: string, repeatX: number, repeatY: number, seed: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seededRand(seed);
  const size = 64;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x * size, y * size, size, size);
      // Tile bevel/grout
      ctx.strokeStyle = 'rgba(23, 24, 32, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * size + 1, y * size + 1, size - 2, size - 2);
      // Slight sheen variation
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
      ctx.fillRect(x * size, y * size, size, size);
    }
  }
  // Scuff streaks
  ctx.strokeStyle = 'rgba(20, 18, 22, 0.13)';
  for (let i = 0; i < 65; i++) {
    ctx.lineWidth = 1 + rand() * 2.5;
    const sx = rand() * 512;
    const sy = rand() * 512;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + (rand() - 0.5) * 40, sy + (rand() - 0.5) * 40, sx + (rand() - 0.5) * 80, sy + (rand() - 0.5) * 40);
    ctx.stroke();
  }
  return finalizeColorTex(c, repeatX, repeatY);
}

function createWoodPlanks(base: string, dark: string, repeatX: number, repeatY: number, seed: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seededRand(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const shade = (rand() - 0.5) * 18;
    ctx.fillStyle = `rgba(${shade > 0 ? 255 : 0}, ${shade > 0 ? 235 : 0}, ${shade > 0 ? 200 : 0}, ${Math.abs(shade) / 140})`;
    ctx.fillRect(0, y, 512, plankH);

    // Grain lines
    ctx.strokeStyle = dark;
    ctx.globalAlpha = 0.22;
    for (let g = 0; g < 18; g++) {
      ctx.lineWidth = 1 + rand() * 1.5;
      const gy = y + rand() * plankH;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (rand() - 0.5) * 8, 340, gy + (rand() - 0.5) * 8, 512, gy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Horizontal & staggered vertical seams
    ctx.fillStyle = 'rgba(20, 14, 10, 0.45)';
    ctx.fillRect(0, y, 512, 2);
    const splitX = ((row * 173 + 90) % 440) + 36;
    ctx.fillRect(splitX, y, 2, plankH);
  }
  return finalizeColorTex(c, repeatX, repeatY);
}

function createFoamMat(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const colors = ['#7954A8', '#E7C75B', '#5799CB', '#78A96C'];
  const tile = 128;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = colors[(x + y * 2) % 4];
      ctx.fillRect(x * tile, y * tile, tile, tile);
      // Slight worn desaturation vignette inside each tile
      const grad = ctx.createRadialGradient(
        x * tile + tile / 2,
        y * tile + tile / 2,
        15,
        x * tile + tile / 2,
        y * tile + tile / 2,
        tile * 0.72
      );
      grad.addColorStop(0, 'rgba(255,255,255,0.06)');
      grad.addColorStop(1, 'rgba(23,24,32,0.28)');
      ctx.fillStyle = grad;
      ctx.fillRect(x * tile, y * tile, tile, tile);
      // Puzzle seam
      ctx.strokeStyle = 'rgba(23, 24, 32, 0.4)';
      ctx.lineWidth = 4;
      ctx.strokeRect(x * tile + 2, y * tile + 2, tile - 4, tile - 4);
    }
  }
  // Tiny foam stipple
  const rand = seededRand(404);
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 1200; i++) {
    ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
  }
  return finalizeColorTex(c, 2, 2);
}

function createPaintedWall(upperColor: string, lowerColor: string, stripeColor: string, seed: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seededRand(seed);

  // Upper plaster
  ctx.fillStyle = upperColor;
  ctx.fillRect(0, 0, 512, 310);

  // Decorative pastel border stripe
  ctx.fillStyle = stripeColor;
  ctx.fillRect(0, 294, 512, 18);

  // Lower wainscoting wood/paint
  ctx.fillStyle = lowerColor;
  ctx.fillRect(0, 312, 512, 200);

  // Wainscot vertical grooves
  ctx.strokeStyle = 'rgba(18, 16, 24, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 512; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, 312);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Chair rail molding
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 310, 512, 5);
  ctx.fillStyle = 'rgba(15, 14, 20, 0.35)';
  ctx.fillRect(0, 316, 512, 4);

  // Baseboard
  ctx.fillStyle = '#26202b';
  ctx.fillRect(0, 488, 512, 24);

  // Grime & water-stain patina near floor and ceiling
  const topGrad = ctx.createLinearGradient(0, 0, 0, 120);
  topGrad.addColorStop(0, 'rgba(16, 16, 22, 0.36)');
  topGrad.addColorStop(1, 'rgba(16, 16, 22, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 512, 120);

  const botGrad = ctx.createLinearGradient(0, 390, 0, 512);
  botGrad.addColorStop(0, 'rgba(16, 16, 22, 0)');
  botGrad.addColorStop(1, 'rgba(16, 16, 22, 0.38)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 390, 512, 122);

  for (let i = 0; i < 12; i++) {
    const x = rand() * 512;
    const y = rand() * 480;
    const r = 20 + rand() * 60;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(24, 20, 26, 0.1)');
    g.addColorStop(1, 'rgba(24, 20, 26, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }
  return finalizeColorTex(c, 1, 1);
}

function createCarpet(base: string, pattern: string, repeatX: number, repeatY: number, seed: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const rand = seededRand(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = pattern;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 2;
  for (let i = 0; i < 256; i += 32) {
    ctx.strokeRect(i + 4, 4, 24, 248);
  }
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rand() > 0.5 ? '#000' : '#fff';
    ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  ctx.globalAlpha = 1;
  return finalizeColorTex(c, repeatX, repeatY);
}

function createConcrete(): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const rand = seededRand(777);

  ctx.fillStyle = '#3b3d46';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1600; i++) {
    const v = 40 + Math.floor(rand() * 55);
    ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 8}, 0.28)`;
    const x = rand() * 512;
    const y = rand() * 512;
    const sz = 2 + rand() * 14;
    ctx.fillRect(x, y, sz, sz);
    const bv = Math.floor(rand() * 255);
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.2)`;
    bctx.fillRect(x, y, sz, sz);
  }

  // Expansion joints
  ctx.strokeStyle = 'rgba(12, 13, 18, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);

  return { color: finalizeColorTex(c, 3, 2), bump: finalizeDataTex(b, 3, 2) };
}

function createExteriorBrick(): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const rand = seededRand(909);

  ctx.fillStyle = '#3b343e';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, 512, 512);

  const brickH = 32;
  const brickW = 64;
  for (let row = 0; row < 16; row++) {
    const offset = row % 2 === 0 ? 0 : brickW / 2;
    for (let col = -1; col < 9; col++) {
      const x = col * brickW + offset;
      const y = row * brickH;
      const r = 98 + Math.floor(rand() * 26);
      const g = 74 + Math.floor(rand() * 20);
      const bl = 72 + Math.floor(rand() * 22);
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fillRect(x + 2, y + 2, brickW - 4, brickH - 4);
      const bv = 165 + Math.floor(rand() * 55);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 2, y + 2, brickW - 4, brickH - 4);
    }
  }
  return { color: finalizeColorTex(c, 4, 2), bump: finalizeDataTex(b, 4, 2) };
}

function createCeilingTile(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const rand = seededRand(303);
  ctx.fillStyle = '#bfb9ae';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#6c6862';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeRect(130, 2, 124, 124);
  ctx.strokeRect(2, 130, 124, 124);
  ctx.strokeRect(130, 130, 124, 124);
  ctx.fillStyle = 'rgba(40, 36, 32, 0.2)';
  for (let i = 0; i < 450; i++) {
    ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  return finalizeColorTex(c, 4, 4);
}

function createChalkboard(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = '#20332b';
  ctx.fillRect(0, 0, 1024, 512);

  // Dusty chalk smudges
  const rand = seededRand(515);
  for (let i = 0; i < 12; i++) {
    const g = ctx.createRadialGradient(rand() * 1024, rand() * 512, 10, rand() * 1024, rand() * 512, 190);
    g.addColorStop(0, 'rgba(235, 240, 232, 0.08)');
    g.addColorStop(1, 'rgba(235, 240, 232, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);
  }

  ctx.strokeStyle = 'rgba(242, 240, 230, 0.78)';
  ctx.fillStyle = 'rgba(242, 240, 230, 0.85)';
  ctx.font = 'bold 54px "Fraunces", Georgia, serif';
  ctx.fillText('Welcome Back, Class!', 70, 110);

  ctx.font = '32px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(231, 199, 91, 0.82)';
  ctx.fillText('A   B   C   D   E   F   G', 75, 195);

  ctx.fillStyle = 'rgba(242, 240, 230, 0.68)';
  ctx.font = '26px "IBM Plex Mono", monospace';
  ctx.fillText('2 + 2 = 4     3 + 1 = ?', 75, 275);
  ctx.fillStyle = 'rgba(217, 144, 84, 0.76)';
  ctx.fillText('NAP TIME: 13:30 SHARP', 75, 355);
  ctx.fillStyle = 'rgba(242, 240, 230, 0.45)';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('do not leave the circle', 540, 420);

  // Chalk sunflower doodle on right
  ctx.save();
  ctx.translate(820, 225);
  ctx.strokeStyle = 'rgba(231, 199, 91, 0.85)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 10; i++) {
    ctx.rotate((Math.PI * 2) / 10);
    ctx.beginPath();
    ctx.ellipse(0, -68, 16, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-14, -10, 5, 0, Math.PI * 2);
  ctx.arc(14, -10, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 8, 18, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();

  return finalizeColorTex(c, 1, 1);
}

function createNoticeBoard(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);
  const rand = seededRand(88);
  ctx.fillStyle = '#8b6441';
  ctx.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(55, 36, 20, 0.28)' : 'rgba(170, 128, 86, 0.22)';
    ctx.fillRect(rand() * 512, rand() * 320, 3, 3);
  }
  const papers = [
    { x: 24, y: 24, w: 120, h: 140, color: '#efe5c8', rot: -0.06, text: 'OCTOBER\nEVENTS' },
    { x: 170, y: 36, w: 145, h: 120, color: '#d7e5f0', rot: 0.04, text: 'FIRE\nDRILL' },
    { x: 350, y: 26, w: 130, h: 155, color: '#f3d9a4', rot: -0.03, text: 'CLOSED\nEARLY' },
    { x: 60, y: 185, w: 165, h: 105, color: '#e6d7ee', rot: 0.05, text: 'MASCOT\nCARE' },
    { x: 270, y: 195, w: 185, h: 98, color: '#dce8d3', rot: -0.04, text: 'NO ENTRY\nWEST DOOR' },
  ];
  for (const p of papers) {
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
    ctx.rotate(p.rot);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(-p.w / 2 + 4, -p.h / 2 + 5, p.w, p.h);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.fillStyle = '#a83e3e';
    ctx.beginPath();
    ctx.arc(0, -p.h / 2 + 12, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d282e';
    ctx.font = 'bold 16px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    const lines = p.text.split('\n');
    lines.forEach((ln, i) => ctx.fillText(ln, 0, -6 + i * 22));
    ctx.restore();
  }
  return finalizeColorTex(c, 1, 1);
}

function createKindergartenSign(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 256);
  ctx.fillStyle = '#30243D';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#E7C75B';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 228);

  // Small painted sunflower emblem left & right
  const drawFlower = (cx: number, cy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#E7C75B';
    for (let i = 0; i < 10; i++) {
      ctx.rotate((Math.PI * 2) / 10);
      ctx.beginPath();
      ctx.ellipse(0, -34, 10, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5d3e24';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawFlower(105, 128);
  drawFlower(919, 128);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#EFCB9A';
  ctx.font = 'bold 64px "Fraunces", Georgia, serif';
  ctx.fillText('SUNFLOWER', 512, 118);
  ctx.fillStyle = '#E7C75B';
  ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('KINDERGARTEN  ·  EST. 1984', 512, 180);

  return finalizeColorTex(c, 1, 1);
}

function createRestrictedSign(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#1b1b22';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#d99054';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.fillStyle = '#d99054';
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px "IBM Plex Mono", monospace';
  ctx.fillText('RESTRICTED', 256, 100);
  ctx.fillStyle = '#efcb9a';
  ctx.font = '500 24px "IBM Plex Mono", monospace';
  ctx.fillText('UNDERGROUND FACILITY', 256, 152);
  ctx.fillStyle = '#c45b4d';
  ctx.font = 'bold 20px "IBM Plex Mono", monospace';
  ctx.fillText('SEALED BY DIRECTOR ORDER', 256, 198);
  return finalizeColorTex(c, 1, 1);
}

function createClockDial(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#efe5cf';
  ctx.beginPath();
  ctx.arc(256, 256, 248, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#30243d';
  ctx.lineWidth = 18;
  ctx.stroke();

  for (let i = 0; i < 60; i++) {
    const ang = (i / 60) * Math.PI * 2;
    const isHour = i % 5 === 0;
    const r1 = isHour ? 194 : 212;
    const r2 = 228;
    ctx.strokeStyle = isHour ? '#231c2c' : '#6c6260';
    ctx.lineWidth = isHour ? 8 : 3;
    ctx.beginPath();
    ctx.moveTo(256 + Math.sin(ang) * r1, 256 - Math.cos(ang) * r1);
    ctx.lineTo(256 + Math.sin(ang) * r2, 256 - Math.cos(ang) * r2);
    ctx.stroke();
  }
  ctx.fillStyle = '#231c2c';
  ctx.font = 'bold 42px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let h = 1; h <= 12; h++) {
    const ang = (h / 12) * Math.PI * 2;
    ctx.fillText(String(h), 256 + Math.sin(ang) * 158, 256 - Math.cos(ang) * 158);
  }
  ctx.fillStyle = '#7954a8';
  ctx.font = 'bold 20px "IBM Plex Mono", monospace';
  ctx.fillText('SUNFLOWER', 256, 326);
  return finalizeColorTex(c, 1, 1);
}

function createHazardStripe(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1b1a20';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 4, 64);
    ctx.lineTo(x - 20, 64);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeColorTex(c, 2, 1);
}

function createAlphabetBanner(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 128);
  ctx.fillStyle = '#2d2638';
  ctx.fillRect(0, 0, 1024, 128);
  const letters = 'ABCDEFGHIJKL';
  const colors = ['#E7C75B', '#5799CB', '#78A96C', '#D99054', '#7954A8'];
  const w = 1024 / letters.length;
  for (let i = 0; i < letters.length; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(i * w + 6, 10, w - 12, 108);
    ctx.fillStyle = '#171820';
    ctx.font = 'bold 64px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letters[i], i * w + w / 2, 66);
  }
  return finalizeColorTex(c, 1, 1);
}

function createChildDrawing(variant: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 320);
  ctx.fillStyle = variant === 2 ? '#e9dfca' : '#f2ebd9';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 312);

  if (variant === 0) {
    // Sunny flower
    ctx.strokeStyle = '#78A96C';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 280);
    ctx.lineTo(128, 150);
    ctx.stroke();
    ctx.fillStyle = '#E7C75B';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a) * 42, 125 + Math.sin(a) * 42, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6c4928';
    ctx.beginPath();
    ctx.arc(128, 125, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4ede1';
    ctx.beginPath();
    ctx.arc(116, 118, 5, 0, Math.PI * 2);
    ctx.arc(140, 118, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 1) {
    // Purple bunny + house
    ctx.fillStyle = '#7954A8';
    ctx.beginPath();
    ctx.ellipse(96, 200, 32, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(96, 138, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(78, 72, 12, 48);
    ctx.fillRect(102, 72, 12, 48);
    ctx.fillStyle = '#D99054';
    ctx.fillRect(156, 175, 76, 86);
    ctx.fillStyle = '#5799CB';
    ctx.beginPath();
    ctx.moveTo(148, 175);
    ctx.lineTo(194, 125);
    ctx.lineTo(240, 175);
    ctx.closePath();
    ctx.fill();
  } else if (variant === 2) {
    // Uncanny black crayon hallway drawing
    ctx.strokeStyle = '#1b1b20';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 52, 160, 210);
    ctx.beginPath();
    ctx.moveTo(48, 52);
    ctx.lineTo(100, 120);
    ctx.moveTo(208, 52);
    ctx.lineTo(156, 120);
    ctx.stroke();
    ctx.fillStyle = '#171820';
    ctx.beginPath();
    ctx.ellipse(128, 175, 16, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e7c75b';
    ctx.beginPath();
    ctx.arc(122, 146, 3, 0, Math.PI * 2);
    ctx.arc(134, 146, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#30243d';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DON\'T LOOK', 128, 294);
  } else {
    // Blue elephant + rainbow
    ctx.strokeStyle = '#D99054';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 240, 95, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = '#E7C75B';
    ctx.beginPath();
    ctx.arc(128, 240, 82, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#5799CB';
    ctx.beginPath();
    ctx.arc(128, 195, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(82, 190, 24, 0, Math.PI * 2);
    ctx.arc(174, 190, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTex(c, 1, 1);
}

export function getTextures(): TextureBundle {
  if (cachedBundle) return cachedBundle;
  const concrete = createConcrete();
  const brick = createExteriorBrick();

  const bundle: TextureBundle = {
    terrazzoFloor: createTerrazzo(),
    linoleumCorridor: createCheckerLinoleum('#686370', '#3f3b48', 10, 1.5, 202),
    linoleumCafeteria: createCheckerLinoleum('#b8bcc2', '#4c545e', 4, 4, 205),
    woodFloor: createWoodPlanks('#8e6a46', '#4a331d', 3, 3, 309),
    woodDark: createWoodPlanks('#4c3424', '#24160e', 1, 1, 311),
    doorWood: createWoodPlanks('#6d4c37', '#352216', 1, 1, 318),
    foamMat: createFoamMat(),
    sleepCarpet: createCarpet('#463856', '#7954a8', 3, 3, 412),
    carpetOffice: createCarpet('#3d323e', '#d99054', 3, 3, 419),
    concreteFloor: concrete.color,
    concreteBump: concrete.bump,
    wallReception: createPaintedWall('#d8c6a6', '#5e4c68', '#E7C75B', 501),
    wallCorridor: createPaintedWall('#8e8599', '#3d334c', '#7954A8', 502),
    wallClassroom: createPaintedWall('#c5cfb8', '#688360', '#E7C75B', 503),
    wallPlayground: createPaintedWall('#b7cad9', '#4b6c8c', '#D99054', 504),
    wallCafeteria: createPaintedWall('#c2cac9', '#5a6b6e', '#78A96C', 505),
    wallSleeping: createPaintedWall('#8e829c', '#3c3048', '#EFCB9A', 506),
    wallOffice: createPaintedWall('#6e6157', '#3b2c25', '#9e7c50', 507),
    exteriorBrick: brick.color,
    exteriorBump: brick.bump,
    ceilingTile: createCeilingTile(),
    chalkboard: createChalkboard(),
    noticeBoard: createNoticeBoard(),
    signKindergarten: createKindergartenSign(),
    signRestricted: createRestrictedSign(),
    clockDial: createClockDial(),
    hazardStripe: createHazardStripe(),
    alphabetBanner: createAlphabetBanner(),
    drawings: [createChildDrawing(0), createChildDrawing(1), createChildDrawing(2), createChildDrawing(3)],
    dispose: () => {
      Object.values(bundle).forEach((v) => {
        if (v instanceof THREE.Texture) v.dispose();
        else if (Array.isArray(v)) v.forEach((t) => t.dispose());
      });
      cachedBundle = null;
    },
  };

  cachedBundle = bundle;
  return bundle;
}
