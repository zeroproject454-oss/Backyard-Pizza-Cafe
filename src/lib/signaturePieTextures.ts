import * as THREE from 'three';
import {
  SIGNATURE_PHOTO_ASSETS,
  SIGNATURE_PIES,
  type PhotoRectificationSpec,
  type SignaturePieConfig,
  type SignaturePieId,
} from '../config/signaturePies';

export const FOOD_TEXTURE_SIZE = 1536;
export const HEIGHT_GRID_SIZE = 512;
export const FOOD_DISC_RADIUS = 1.42;

export interface PieTextureBundle {
  id: SignaturePieId;
  regularMap: THREE.CanvasTexture;
  wholeWheatMap: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  /** Normalized 0..1 height field at HEIGHT_GRID_SIZE x HEIGHT_GRID_SIZE */
  heightField: Float32Array;
  heightGridSize: number;
  /** Peak physical world height in Three.js units */
  maxDisplacement: number;
  /** Round 256x256 PNG data URL cut directly from the rectified food texture */
  thumbnailUrl: string;
  /** Whether real uploaded photo was used */
  usedRealPhoto: boolean;
  /** Sample physical world surface Y at local (x, z) on the disc */
  sampleWorldY: (x: number, z: number) => number;
}

export interface SharedSignatureAssets {
  pies: Record<SignaturePieId, PieTextureBundle>;
  pepperoniMap: THREE.CanvasTexture;
  garlicMap: THREE.CanvasTexture;
  hotHoneyMap: THREE.CanvasTexture;
  basilMap: THREE.CanvasTexture;
  sausageMap: THREE.CanvasTexture;
  lemonMap: THREE.CanvasTexture;
  woodColorMap: THREE.CanvasTexture;
  woodRoughnessMap: THREE.CanvasTexture;
  metalColorMap: THREE.CanvasTexture;
  metalRoughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Loads an image from /public/photos cleanly. Returns null if the user hasn't uploaded it yet.
 */
function loadOptionalImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (img.naturalWidth > 16 && img.naturalHeight > 16) {
        resolve(img);
      } else {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeat = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeat = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(4, anisotropy);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rectifies an angled ellipse photo of a pizza or lahmacun into a 1536x1536 top-down circle.
 * Where the pie is cut off by the photo border, seamlessly fills from the opposite side (-dx, -dy).
 */
function rectifyPhotoToCircleCanvas(
  img: HTMLImageElement,
  spec: PhotoRectificationSpec,
  outSize = FOOD_TEXTURE_SIZE
): HTMLCanvasElement {
  const [rx0, ry0, rw, rh] = spec.region;
  const cropX = Math.floor(rx0 * img.naturalWidth);
  const cropY = Math.floor(ry0 * img.naturalHeight);
  const cropW = Math.max(16, Math.floor(rw * img.naturalWidth));
  const cropH = Math.max(16, Math.floor(rh * img.naturalHeight));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = cropW;
  srcCanvas.height = cropH;
  const sctx = srcCanvas.getContext('2d')!;
  sctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  const srcData = sctx.getImageData(0, 0, cropW, cropH).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outSize;
  outCanvas.height = outSize;
  const octx = outCanvas.getContext('2d')!;
  const outImg = octx.createImageData(outSize, outSize);
  const dst = outImg.data;

  const cx = spec.ellipseCenter[0] * cropW;
  const cy = spec.ellipseCenter[1] * cropH;
  const radX = spec.ellipseRadii[0] * cropW * (spec.rimScale ?? 1.0);
  const radY = spec.ellipseRadii[1] * cropH * (spec.rimScale ?? 1.0);
  const cosA = Math.cos(spec.rotationRad);
  const sinA = Math.sin(spec.rotationRad);
  const borderGuard = Math.max(4, Math.min(cropW, cropH) * 0.025);

  const sampleBilinear = (px: number, py: number, outRgb: [number, number, number]) => {
    const x = Math.max(0, Math.min(cropW - 1.001, px));
    const y = Math.max(0, Math.min(cropH - 1.001, py));
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;

    const i00 = (y0 * cropW + x0) * 4;
    const i10 = (y0 * cropW + x0 + 1) * 4;
    const i01 = ((y0 + 1) * cropW + x0) * 4;
    const i11 = ((y0 + 1) * cropW + x0 + 1) * 4;

    const w00 = (1 - fx) * (1 - fy);
    const w10 = fx * (1 - fy);
    const w01 = (1 - fx) * fy;
    const w11 = fx * fy;

    outRgb[0] =
      srcData[i00] * w00 +
      srcData[i10] * w10 +
      srcData[i01] * w01 +
      srcData[i11] * w11;
    outRgb[1] =
      srcData[i00 + 1] * w00 +
      srcData[i10 + 1] * w10 +
      srcData[i01 + 1] * w01 +
      srcData[i11 + 1] * w11;
    outRgb[2] =
      srcData[i00 + 2] * w00 +
      srcData[i10 + 2] * w10 +
      srcData[i01 + 2] * w01 +
      srcData[i11 + 2] * w11;
  };

  const marginValidity = (px: number, py: number): number => {
    const dLeft = px;
    const dRight = cropW - 1 - px;
    const dTop = py;
    const dBottom = cropH - 1 - py;
    const minDist = Math.min(dLeft, dRight, dTop, dBottom);
    return smoothstep(0, borderGuard, minDist);
  };

  const rgbMain: [number, number, number] = [0, 0, 0];
  const rgbOpp: [number, number, number] = [0, 0, 0];
  const half = outSize * 0.5;
  const invHalf = 1 / half;

  for (let y = 0; y < outSize; y++) {
    const ny = (y + 0.5 - half) * invHalf;
    for (let x = 0; x < outSize; x++) {
      const nx = (x + 0.5 - half) * invHalf;
      const r = Math.hypot(nx, ny);
      const clampedScale = r > 1.0 ? 1.0 / r : 1.0;
      const dx = nx * clampedScale;
      const dy = ny * clampedScale;

      // Forward map unit circle (dx, dy) onto rotated source ellipse
      const ex = dx * radX;
      const ey = dy * radY;
      const sx = cx + ex * cosA - ey * sinA;
      const sy = cy + ex * sinA + ey * cosA;

      const valid = marginValidity(sx, sy);
      sampleBilinear(sx, sy, rgbMain);

      let rr = rgbMain[0];
      let gg = rgbMain[1];
      let bb = rgbMain[2];

      if (valid < 0.999) {
        // Fill cut-off frame area smoothly from opposite side (-dx, -dy) of same pie
        const oppX = cx - (ex * cosA - ey * sinA);
        const oppY = cy - (ex * sinA + ey * cosA);
        sampleBilinear(oppX, oppY, rgbOpp);
        const oppValid = marginValidity(oppX, oppY);
        const blend = valid / Math.max(0.001, valid + (1 - valid) * Math.max(0.35, oppValid));
        rr = rgbMain[0] * blend + rgbOpp[0] * (1 - blend);
        gg = rgbMain[1] * blend + rgbOpp[1] * (1 - blend);
        bb = rgbMain[2] * blend + rgbOpp[2] * (1 - blend);
      }

      const idx = (y * outSize + x) * 4;
      dst[idx] = clampByte(rr);
      dst[idx + 1] = clampByte(gg);
      dst[idx + 2] = clampByte(bb);
      dst[idx + 3] = 255;
    }
  }

  octx.putImageData(outImg, 0, 0);
  return outCanvas;
}

/**
 * Generates high-detail 1536x1536 food-photography-grade fallback top-down canvases
 * when the user hasn't uploaded /public/photos/*.png yet.
 */
function generateFallbackFoodCanvas(
  id: SignaturePieId,
  size = FOOD_TEXTURE_SIZE
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.495;
  const rand = mulberry32(id === 'margherita' ? 4011 : id === 'lahmacun' ? 7717 : 9133);

  ctx.fillStyle = '#2d1c11';
  ctx.fillRect(0, 0, size, size);

  if (id === 'lahmacun') {
    // Thin crisp Anatolian flatbread base
    const doughGrad = ctx.createRadialGradient(cx, cy, R * 0.15, cx, cy, R);
    doughGrad.addColorStop(0, '#c89558');
    doughGrad.addColorStop(0.84, '#d8aa6e');
    doughGrad.addColorStop(0.93, '#c48d4e');
    doughGrad.addColorStop(0.98, '#8a5528');
    doughGrad.addColorStop(1.0, '#4b2a14');
    ctx.fillStyle = doughGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // Organic toasted edge char freckles on flatbread rim
    for (let i = 0; i < 240; i++) {
      const a = rand() * Math.PI * 2;
      const dist = R * (0.87 + rand() * 0.125);
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      const rx = 5 + rand() * 20;
      const ry = 3 + rand() * 11;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a + Math.PI / 2);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
      g.addColorStop(0, `rgba(54, 26, 11, ${0.35 + rand() * 0.4})`);
      g.addColorStop(1, 'rgba(54, 26, 11, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Spiced terracotta minced meat & tomato-pepper paste bed
    const meatGrad = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R * 0.91);
    meatGrad.addColorStop(0, '#96391c');
    meatGrad.addColorStop(0.6, '#873117');
    meatGrad.addColorStop(0.88, '#a6421f');
    meatGrad.addColorStop(0.96, 'rgba(145, 58, 28, 0.35)');
    meatGrad.addColorStop(1, 'rgba(145, 58, 28, 0)');
    ctx.fillStyle = meatGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.91, 0, Math.PI * 2);
    ctx.fill();

    // Rich minced lamb/beef texture + roasted paprika oil mottling
    for (let i = 0; i < 3200; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * R * 0.87;
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      const sz = 4 + rand() * 15;
      const tone = rand();
      if (tone < 0.45) {
        ctx.fillStyle = `rgba(92, 41, 24, ${0.42 + rand() * 0.38})`;
      } else if (tone < 0.72) {
        ctx.fillStyle = `rgba(148, 52, 24, ${0.38 + rand() * 0.35})`;
      } else if (tone < 0.86) {
        ctx.fillStyle = `rgba(186, 72, 32, ${0.32 + rand() * 0.35})`;
      } else if (tone < 0.94) {
        // Finely chopped green pepper & parsley baked into the meat
        ctx.fillStyle = `rgba(56, 102, 40, ${0.55 + rand() * 0.3})`;
      } else {
        // Fine pale minced onion & glossy fat glisten
        ctx.fillStyle = `rgba(225, 168, 114, ${0.28 + rand() * 0.28})`;
      }
      ctx.beginPath();
      ctx.ellipse(x, y, sz, sz * (0.45 + rand() * 0.55), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glossy paprika-infused oil sheen pockets
    for (let i = 0; i < 160; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * R * 0.82;
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      const rad = 10 + rand() * 28;
      const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
      g.addColorStop(0, 'rgba(224, 104, 34, 0.32)');
      g.addColorStop(1, 'rgba(224, 104, 34, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    return canvas;
  }

  // Artisanal Stone-Fired Pizza (Margherita or Classic Cheese)
  const isMargherita = id === 'margherita';

  // Blistered golden crust ring
  const crustGrad = ctx.createRadialGradient(cx, cy, R * 0.74, cx, cy, R);
  crustGrad.addColorStop(0, '#c78c49');
  crustGrad.addColorStop(0.55, '#dfa862');
  crustGrad.addColorStop(0.84, '#c4833e');
  crustGrad.addColorStop(0.95, '#8e5120');
  crustGrad.addColorStop(1.0, '#4f2910');
  ctx.fillStyle = crustGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  // Subtle flour dusting & oven leopard-spot blisters around the cornicione
  for (let i = 0; i < 340; i++) {
    const a = rand() * Math.PI * 2;
    const dist = R * (0.835 + rand() * 0.155);
    const x = cx + Math.cos(a) * dist;
    const y = cy + Math.sin(a) * dist;
    const rx = 8 + rand() * 28;
    const ry = 5 + rand() * 17;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI * 0.5 + (rand() - 0.5) * 0.4);
    const isChar = rand() < (isMargherita ? 0.48 : 0.32);
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
    if (isChar) {
      g.addColorStop(0, `rgba(38, 18, 9, ${0.55 + rand() * 0.35})`);
      g.addColorStop(0.55, `rgba(98, 48, 18, ${0.35 + rand() * 0.25})`);
      g.addColorStop(1, 'rgba(98, 48, 18, 0)');
    } else {
      g.addColorStop(0, `rgba(245, 219, 174, ${0.26 + rand() * 0.22})`);
      g.addColorStop(1, 'rgba(245, 219, 174, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Crushed bright San Marzano tomato sauce bed
  const sauceR = R * 0.855;
  const sauceGrad = ctx.createRadialGradient(cx, cy, sauceR * 0.05, cx, cy, sauceR);
  sauceGrad.addColorStop(0, isMargherita ? '#be2a1c' : '#a82619');
  sauceGrad.addColorStop(0.75, isMargherita ? '#b22417' : '#9c2015');
  sauceGrad.addColorStop(0.95, '#861910');
  sauceGrad.addColorStop(1, 'rgba(134, 25, 16, 0.25)');
  ctx.fillStyle = sauceGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, sauceR, 0, Math.PI * 2);
  ctx.fill();

  // Crushed tomato pulp texture
  for (let i = 0; i < 650; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * sauceR * 0.96;
    const x = cx + Math.cos(a) * dist;
    const y = cy + Math.sin(a) * dist;
    const rad = 8 + rand() * 24;
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(155, 25, 15, ${0.28 + rand() * 0.24})`
        : `rgba(218, 56, 32, ${0.2 + rand() * 0.2})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isMargherita) {
    // Organic melted fior di latte mozzarella islands showing vibrant red tomato sauce between
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const dist = Math.sqrt((i + 0.5) / 42) * sauceR * 0.84;
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      const rx = 56 + rand() * 68;
      const ry = 42 + rand() * 58;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI);
      const g = ctx.createRadialGradient(-rx * 0.12, -ry * 0.12, 4, 0, 0, rx);
      g.addColorStop(0, 'rgba(255, 246, 224, 0.97)');
      g.addColorStop(0.62, 'rgba(247, 226, 179, 0.92)');
      g.addColorStop(0.86, 'rgba(229, 179, 98, 0.65)');
      g.addColorStop(1, 'rgba(214, 134, 48, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle roasted cheese blisters & olive oil shine on Margherita
    for (let i = 0; i < 190; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * sauceR * 0.88;
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      const rad = 6 + rand() * 20;
      const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
      if (rand() < 0.55) {
        g.addColorStop(0, `rgba(176, 88, 22, ${0.42 + rand() * 0.3})`);
        g.addColorStop(1, 'rgba(176, 88, 22, 0)');
      } else {
        g.addColorStop(0, `rgba(244, 170, 44, ${0.28 + rand() * 0.2})`);
        g.addColorStop(1, 'rgba(244, 170, 44, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Baked fresh basil leaves embedded onto the Margherita
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2 + (rand() - 0.5) * 0.4;
      const dist = sauceR * (0.18 + rand() * 0.64);
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI * 2);
      const len = 46 + rand() * 28;
      const wid = 24 + rand() * 14;
      // Soft contact shadow under leaf
      ctx.fillStyle = 'rgba(24, 10, 6, 0.35)';
      ctx.beginPath();
      ctx.ellipse(4, 5, len * 0.52, wid * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      // Leaf body
      const lg = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
      lg.addColorStop(0, '#1f4f1c');
      lg.addColorStop(0.5, '#2f6e28');
      lg.addColorStop(1, '#3d8031');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(-len * 0.55, 0);
      ctx.quadraticCurveTo(0, -wid * 0.72, len * 0.55, 0);
      ctx.quadraticCurveTo(0, wid * 0.72, -len * 0.55, 0);
      ctx.closePath();
      ctx.fill();
      // Midrib vein
      ctx.strokeStyle = 'rgba(135, 186, 108, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-len * 0.48, 0);
      ctx.lineTo(len * 0.42, 0);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Classic Cheese: Full bubbling edge-to-edge melted golden mozzarella blanket
    const cheeseR = sauceR * 0.96;
    const cheeseBase = ctx.createRadialGradient(cx, cy, cheeseR * 0.08, cx, cy, cheeseR);
    cheeseBase.addColorStop(0, '#fae2a8');
    cheeseBase.addColorStop(0.65, '#f2cf84');
    cheeseBase.addColorStop(0.92, '#e2ac56');
    cheeseBase.addColorStop(1.0, 'rgba(204, 118, 38, 0.3)');
    ctx.fillStyle = cheeseBase;
    ctx.beginPath();
    ctx.arc(cx, cy, cheeseR, 0, Math.PI * 2);
    ctx.fill();

    // Rich molten cheese swirls & golden orange oil pockets
    for (let i = 0; i < 420; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * cheeseR * 0.94;
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      const rx = 14 + rand() * 44;
      const ry = 10 + rand() * 34;
      const mode = rand();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
      if (mode < 0.42) {
        g.addColorStop(0, `rgba(255, 245, 214, ${0.45 + rand() * 0.3})`);
        g.addColorStop(1, 'rgba(255, 245, 214, 0)');
      } else if (mode < 0.72) {
        g.addColorStop(0, `rgba(228, 134, 34, ${0.36 + rand() * 0.28})`);
        g.addColorStop(1, 'rgba(228, 134, 34, 0)');
      } else {
        // Golden-brown toasted mozzarella bubbles
        g.addColorStop(0, `rgba(128, 56, 15, ${0.58 + rand() * 0.32})`);
        g.addColorStop(0.6, `rgba(182, 92, 24, ${0.3 + rand() * 0.2})`);
        g.addColorStop(1, 'rgba(182, 92, 24, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle dried oregano flecks on classic cheese
    for (let i = 0; i < 360; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * cheeseR * 0.9;
      ctx.fillStyle = `rgba(54, 68, 30, ${0.38 + rand() * 0.35})`;
      ctx.fillRect(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, 3, 2);
    }
  }

  // Thin crisp New York slice cut lines (8 slices)
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 18, 8, 0.32)';
  ctx.lineWidth = 3.2;
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 4 + 0.14;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(a) * R * 0.96, cy - Math.sin(a) * R * 0.96);
    ctx.lineTo(cx + Math.cos(a) * R * 0.96, cy + Math.sin(a) * R * 0.96);
    ctx.stroke();
  }
  ctx.restore();

  return canvas;
}

/**
 * Creates a second 1536x1536 color texture with the outer crust ring tinted deep toasted Whole Wheat brown.
 */
function createWholeWheatCanvas(regularCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const size = regularCanvas.width;
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(regularCanvas, 0, 0);

  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  const half = size * 0.5;
  const invHalf = 1 / half;

  for (let y = 0; y < size; y++) {
    const dy = (y + 0.5 - half) * invHalf;
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5 - half) * invHalf;
      const r = Math.hypot(dx, dy);
      // Smoothly tint crust ring (outer ~20% feathered from r=0.77 to r=0.87)
      const mask = smoothstep(0.77, 0.87, r);
      if (mask > 0.001) {
        const idx = (y * size + x) * 4;
        const sr = d[idx];
        const sg = d[idx + 1];
        const sb = d[idx + 2];

        // Rich toasted whole-wheat crust shift preserving blisters & darker char spots
        const wr = sr * 0.68 + 14;
        const wg = sg * 0.52 + 6;
        const wb = sb * 0.36 + 2;

        d[idx] = clampByte(sr * (1 - mask) + wr * mask);
        d[idx + 1] = clampByte(sg * (1 - mask) + wg * mask);
        d[idx + 2] = clampByte(sb * (1 - mask) + wb * mask);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Generates height field (Float32Array), bump map canvas, and roughness map canvas
 * directly from the rectified 1536x1536 food texture.
 */
function deriveHeightAndRoughnessMaps(
  colorCanvas: HTMLCanvasElement,
  isFlatbread: boolean
): {
  heightField: Float32Array;
  bumpCanvas: HTMLCanvasElement;
  roughnessCanvas: HTMLCanvasElement;
  maxDisplacement: number;
} {
  const N = HEIGHT_GRID_SIZE;
  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = N;
  smallCanvas.height = N;
  const sctx = smallCanvas.getContext('2d')!;
  sctx.drawImage(colorCanvas, 0, 0, N, N);
  const px = sctx.getImageData(0, 0, N, N).data;

  // Luminance buffer for high-frequency detail extraction
  const luma = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const o = i * 4;
    luma[i] = (0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]) / 255;
  }

  // Fast separable 7-tap box blur to isolate fine high-frequency detail (bubbles, crumbs, basil)
  const tmp = new Float32Array(N * N);
  const blurred = new Float32Array(N * N);
  const rad = 3;
  for (let y = 0; y < N; y++) {
    const row = y * N;
    for (let x = 0; x < N; x++) {
      let sum = 0;
      let cnt = 0;
      for (let k = -rad; k <= rad; k++) {
        const xx = x + k;
        if (xx >= 0 && xx < N) {
          sum += luma[row + xx];
          cnt++;
        }
      }
      tmp[row + x] = sum / cnt;
    }
  }
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let sum = 0;
      let cnt = 0;
      for (let k = -rad; k <= rad; k++) {
        const yy = y + k;
        if (yy >= 0 && yy < N) {
          sum += tmp[yy * N + x];
          cnt++;
        }
      }
      blurred[y * N + x] = sum / cnt;
    }
  }

  const heightField = new Float32Array(N * N);
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = N;
  bumpCanvas.height = N;
  const bctx = bumpCanvas.getContext('2d')!;
  const bumpImg = bctx.createImageData(N, N);
  const bdst = bumpImg.data;

  const roughnessCanvas = document.createElement('canvas');
  roughnessCanvas.width = N;
  roughnessCanvas.height = N;
  const rctx = roughnessCanvas.getContext('2d')!;
  const roughImg = rctx.createImageData(N, N);
  const rdst = roughImg.data;

  const half = N * 0.5;
  const invHalf = 1 / half;

  for (let y = 0; y < N; y++) {
    const dy = (y + 0.5 - half) * invHalf;
    for (let x = 0; x < N; x++) {
      const dx = (x + 0.5 - half) * invHalf;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const i = y * N + x;
      const o = i * 4;

      const rr = px[o] / 255;
      const gg = px[o + 1] / 255;
      const bb = px[o + 2] / 255;
      const L = luma[i];
      const hiFreq = L - blurred[i];

      let h = 0;
      let rough = 0.5;

      if (isFlatbread) {
        // Lahmacun: thin crisp flatbread with subtle raised crisp rim & minced-meat relief
        const body = r <= 1.0 ? 0.24 : 0;
        const rimT = Math.max(0, Math.min(1, (r - 0.86) / 0.14));
        const crispEdge =
          r > 0.86 && r <= 1.0
            ? Math.sin(rimT * Math.PI) *
              (0.42 + 0.08 * Math.sin(ang * 7) + 0.06 * Math.cos(ang * 13))
            : 0;
        const edgeRoll = 1 - smoothstep(0.95, 1.0, r);
        const detail = hiFreq * 1.45 + (L - 0.4) * 0.12;
        h = Math.max(0, Math.min(1, (body + crispEdge + detail) * edgeRoll));

        // Roughness: crisp dry rim is matte (~0.88), spiced oil & meat center has soft satin sheen (~0.42..0.58)
        const rimMask = smoothstep(0.84, 0.94, r);
        const oilyRed = Math.max(0, rr - bb) * 0.5;
        const baseRough = 0.56 - oilyRed * 0.24 - Math.max(0, hiFreq) * 0.45;
        rough = Math.max(0.28, Math.min(0.94, baseRough * (1 - rimMask) + 0.88 * rimMask));
      } else {
        // Pizza: raised, puffy dome crust ring over outer ~15% of radius + fine surface relief
        const innerBase = 0.2;
        const crustStart = 0.82;
        let crustDome = 0;
        if (r > crustStart && r <= 1.0) {
          const t = (r - crustStart) / (1.0 - crustStart);
          const puffVar =
            1.0 +
            0.1 * Math.sin(ang * 5 + 0.4) +
            0.07 * Math.cos(ang * 11 - 0.9) +
            0.05 * Math.sin(ang * 17);
          crustDome = Math.pow(Math.sin(t * Math.PI), 0.78) * 0.72 * puffVar;
        }
        const edgeFalloff = 1 - smoothstep(0.965, 1.0, r);
        // Bright cheese bubbles rise slightly; darker sauce crevices dip subtly
        const microRelief = hiFreq * 1.15 + (L - 0.48) * 0.14 * (1 - smoothstep(0.78, 0.86, r));
        h = Math.max(0, Math.min(1, (innerBase + crustDome + microRelief) * edgeFalloff));

        // Roughness: glossy cheese oil & moist sauce (0.20..0.38), matte artisanal crust (0.82..0.93)
        const crustMask = smoothstep(0.81, 0.89, r);
        const cheeseWarmth = smoothstep(0.45, 0.82, (rr + gg) * 0.5);
        const sauceGloss = smoothstep(0.18, 0.45, rr - gg);
        const centerRough = 0.42 - cheeseWarmth * 0.19 - sauceGloss * 0.12 - Math.max(0, hiFreq) * 0.3;
        rough = Math.max(0.18, Math.min(0.94, centerRough * (1 - crustMask) + 0.87 * crustMask));
      }

      heightField[i] = h;
      const bByte = clampByte(h * 255);
      bdst[o] = bByte;
      bdst[o + 1] = bByte;
      bdst[o + 2] = bByte;
      bdst[o + 3] = 255;

      const rByte = clampByte(rough * 255);
      rdst[o] = rByte;
      rdst[o + 1] = rByte;
      rdst[o + 2] = rByte;
      rdst[o + 3] = 255;
    }
  }

  bctx.putImageData(bumpImg, 0, 0);
  rctx.putImageData(roughImg, 0, 0);

  return {
    heightField,
    bumpCanvas,
    roughnessCanvas,
    maxDisplacement: isFlatbread ? 0.055 : 0.175,
  };
}

/**
 * Cuts a crisp circular 256x256 PNG thumbnail directly from the rectified 1536x1536 food texture.
 */
function createRoundThumbnailUrl(sourceCanvas: HTMLCanvasElement, size = 256): string {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.save();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.49, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(sourceCanvas, 0, 0, size, size);
  ctx.restore();
  return c.toDataURL('image/png');
}

/**
 * Crops a real cup & char pepperoni slice from pepperoni.png (centered on fat dots + charred rim),
 * or builds a photorealistic fallback pepperoni texture.
 */
function createPepperoniCanvas(photo: HTMLImageElement | null, size = 256): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;

  if (photo) {
    // Crop center slice from the pepperoni bowl photo
    const cropSize = Math.min(photo.naturalWidth, photo.naturalHeight) * 0.36;
    const sx = photo.naturalWidth * 0.5 - cropSize * 0.5;
    const sy = photo.naturalHeight * 0.52 - cropSize * 0.5;
    ctx.drawImage(photo, sx, sy, cropSize, cropSize, 0, 0, size, size);

    // Darken outer cup & char rim softly
    const rimGrad = ctx.createRadialGradient(half, half, half * 0.66, half, half, half);
    rimGrad.addColorStop(0, 'rgba(26, 7, 4, 0)');
    rimGrad.addColorStop(0.75, 'rgba(34, 9, 5, 0.38)');
    rimGrad.addColorStop(1, 'rgba(20, 5, 3, 0.82)');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, size, size);
    return c;
  }

  // Fallback marbled cup & char pepperoni
  const rand = mulberry32(8123);
  const base = ctx.createRadialGradient(half, half, 4, half, half, half);
  base.addColorStop(0, '#a82918');
  base.addColorStop(0.68, '#8d1e12');
  base.addColorStop(0.86, '#4f1009');
  base.addColorStop(1.0, '#1e0604');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Characteristic white-pink cured fat marbling dots
  for (let i = 0; i < 65; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * half * 0.78;
    const x = half + Math.cos(a) * dist;
    const y = half + Math.sin(a) * dist;
    const rx = 2.5 + rand() * 7.5;
    const ry = 2 + rand() * 5.5;
    ctx.fillStyle = `rgba(244, 184, 152, ${0.42 + rand() * 0.38})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp charred rim mottling
  for (let i = 0; i < 42; i++) {
    const a = rand() * Math.PI * 2;
    const dist = half * (0.82 + rand() * 0.16);
    ctx.fillStyle = `rgba(18, 4, 2, ${0.45 + rand() * 0.4})`;
    ctx.beginPath();
    ctx.arc(half + Math.cos(a) * dist, half + Math.sin(a) * dist, 6 + rand() * 11, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

/**
 * Crops a loose roasted clove from garlic.png, or creates a caramelized roasted garlic texture.
 */
function createGarlicCanvas(photo: HTMLImageElement | null, size = 256): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  if (photo) {
    // Loose roasted clove region near lower-right of garlic.png
    const sw = photo.naturalWidth * 0.24;
    const sh = photo.naturalHeight * 0.24;
    const sx = photo.naturalWidth * 0.62;
    const sy = photo.naturalHeight * 0.62;
    ctx.drawImage(photo, sx, sy, sw, sh, 0, 0, size, size);
    return c;
  }

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#f1d496');
  grad.addColorStop(0.5, '#d59e50');
  grad.addColorStop(0.84, '#9e5d24');
  grad.addColorStop(1, '#5e2e10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(3391);
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = `rgba(110, 52, 16, ${0.18 + rand() * 0.24})`;
    ctx.lineWidth = 2 + rand() * 4;
    const y = rand() * size;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(size * 0.5, y + (rand() - 0.5) * 28, size, y + (rand() - 0.5) * 18);
    ctx.stroke();
  }
  return c;
}

/**
 * Crops amber honey & suspended chili flakes from the interior of the cup in hot-honey.png
 * (strictly avoiding the falling stream and metal cup rim), or builds a rich amber-chili fallback.
 */
function createHotHoneyCanvas(photo: HTMLImageElement | null, size = 256): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  if (photo) {
    // Sample lower-interior honey pool inside the metal cup, avoiding rim & pour stream
    const sw = photo.naturalWidth * 0.26;
    const sh = photo.naturalHeight * 0.22;
    const sx = photo.naturalWidth * 0.37;
    const sy = photo.naturalHeight * 0.6;
    ctx.drawImage(photo, sx, sy, sw, sh, 0, 0, size, size);
    return c;
  }

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#e89019');
  grad.addColorStop(0.5, '#cf6a0e');
  grad.addColorStop(1, '#a9480b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(5521);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = rand() > 0.3 ? 'rgba(176, 44, 14, 0.72)' : 'rgba(248, 206, 114, 0.55)';
    ctx.beginPath();
    ctx.ellipse(
      rand() * size,
      rand() * size,
      3 + rand() * 7,
      1.5 + rand() * 4,
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  return c;
}

function createBasilCanvas(size = 256): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#1d531a');
  g.addColorStop(0.5, '#2f7c27');
  g.addColorStop(1, '#449936');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Midrib and lateral veins
  ctx.strokeStyle = 'rgba(164, 214, 126, 0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.96);
  ctx.lineTo(size * 0.5, size * 0.08);
  ctx.stroke();

  ctx.lineWidth = 2;
  for (let i = 1; i <= 5; i++) {
    const y = size * (0.85 - i * 0.13);
    ctx.beginPath();
    ctx.moveTo(size * 0.5, y);
    ctx.quadraticCurveTo(size * 0.72, y - 16, size * 0.88, y - 34);
    ctx.moveTo(size * 0.5, y);
    ctx.quadraticCurveTo(size * 0.28, y - 16, size * 0.12, y - 34);
    ctx.stroke();
  }
  return c;
}

function createSausageCanvas(size = 256): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6f4228';
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(6143);
  for (let i = 0; i < 240; i++) {
    const t = rand();
    ctx.fillStyle =
      t < 0.45
        ? `rgba(82, 42, 22, ${0.5 + rand() * 0.35})`
        : t < 0.78
          ? `rgba(138, 86, 52, ${0.4 + rand() * 0.35})`
          : t < 0.92
            ? `rgba(42, 19, 10, ${0.5 + rand() * 0.35})`
            : `rgba(196, 152, 92, ${0.55})`; // fennel seeds & fat
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 3 + rand() * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

function createLemonSliceCanvas(size = 256): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;

  // Bright yellow peel outer ring
  ctx.fillStyle = '#e8be2c';
  ctx.fillRect(0, 0, size, size);

  // White pith ring
  ctx.fillStyle = '#faf4db';
  ctx.beginPath();
  ctx.arc(half, half, half * 0.91, 0, Math.PI * 2);
  ctx.fill();

  // Translucent juicy citrus segments
  const segCount = 9;
  for (let i = 0; i < segCount; i++) {
    const a0 = (i / segCount) * Math.PI * 2 + 0.06;
    const a1 = ((i + 1) / segCount) * Math.PI * 2 - 0.06;
    const g = ctx.createRadialGradient(half, half, 4, half, half, half * 0.82);
    g.addColorStop(0, '#f9eb8e');
    g.addColorStop(0.7, '#f2d34c');
    g.addColorStop(1, '#e6bc2c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(half, half);
    ctx.arc(half, half, half * 0.83, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // Center white core
  ctx.fillStyle = '#faf3d4';
  ctx.beginPath();
  ctx.arc(half, half, half * 0.09, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

function createWoodenBoardCanvases(size = 1024): {
  color: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
} {
  const color = document.createElement('canvas');
  color.width = size;
  color.height = size;
  const cctx = color.getContext('2d')!;

  const roughness = document.createElement('canvas');
  roughness.width = size;
  roughness.height = size;
  const rctx = roughness.getContext('2d')!;

  // Warm seasoned oak/walnut wood base
  cctx.fillStyle = '#6b472a';
  cctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#c4c4c4';
  rctx.fillRect(0, 0, size, size);

  const rand = mulberry32(2026);
  // Subtle butcher-block plank seams + longitudinal organic grain
  const plankCount = 5;
  const plankW = size / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const shade = (rand() - 0.5) * 24;
    cctx.fillStyle = `rgb(${clampByte(108 + shade)}, ${clampByte(71 + shade * 0.7)}, ${clampByte(42 + shade * 0.45)})`;
    cctx.fillRect(p * plankW, 0, plankW, size);

    // Subtle dark join line
    cctx.fillStyle = 'rgba(32, 18, 9, 0.35)';
    cctx.fillRect(p * plankW, 0, 2, size);
  }

  // Fine wavy wood grain lines
  for (let i = 0; i < 480; i++) {
    const x = rand() * size;
    const isDark = rand() < 0.62;
    cctx.strokeStyle = isDark
      ? `rgba(46, 26, 12, ${0.14 + rand() * 0.24})`
      : `rgba(156, 108, 66, ${0.12 + rand() * 0.18})`;
    cctx.lineWidth = 1 + rand() * 3.5;
    cctx.beginPath();
    cctx.moveTo(x, 0);
    const wave = (rand() - 0.5) * 26;
    cctx.bezierCurveTo(x + wave, size * 0.33, x - wave, size * 0.66, x + wave * 0.5, size);
    cctx.stroke();

    rctx.strokeStyle = isDark ? 'rgba(218, 218, 218, 0.35)' : 'rgba(155, 155, 155, 0.25)';
    rctx.lineWidth = cctx.lineWidth;
    rctx.beginPath();
    rctx.moveTo(x, 0);
    rctx.bezierCurveTo(x + wave, size * 0.33, x - wave, size * 0.66, x + wave * 0.5, size);
    rctx.stroke();
  }

  // Warm vignette around the board perimeter
  const half = size / 2;
  const vig = cctx.createRadialGradient(half, half, half * 0.5, half, half, half);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(0.85, 'rgba(24, 12, 5, 0.18)');
  vig.addColorStop(1, 'rgba(18, 9, 4, 0.5)');
  cctx.fillStyle = vig;
  cctx.fillRect(0, 0, size, size);

  return { color, roughness };
}

function createBrushedMetalCanvases(size = 1024): {
  color: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
} {
  const color = document.createElement('canvas');
  color.width = size;
  color.height = size;
  const cctx = color.getContext('2d')!;

  const roughness = document.createElement('canvas');
  roughness.width = size;
  roughness.height = size;
  const rctx = roughness.getContext('2d')!;

  const half = size / 2;
  const baseGrad = cctx.createRadialGradient(half, half, 20, half, half, half);
  baseGrad.addColorStop(0, '#9ea3a8');
  baseGrad.addColorStop(0.7, '#898e94');
  baseGrad.addColorStop(0.95, '#72777d');
  baseGrad.addColorStop(1, '#585d63');
  cctx.fillStyle = baseGrad;
  cctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#6c6c6c';
  rctx.fillRect(0, 0, size, size);

  // Concentric spun brushed aluminum micro-scratches
  const rand = mulberry32(9919);
  for (let i = 0; i < 420; i++) {
    const r = 12 + rand() * (half - 14);
    const bright = rand() > 0.5;
    cctx.strokeStyle = bright
      ? `rgba(232, 236, 240, ${0.06 + rand() * 0.12})`
      : `rgba(48, 52, 56, ${0.08 + rand() * 0.14})`;
    cctx.lineWidth = 0.8 + rand() * 1.6;
    cctx.beginPath();
    cctx.arc(half, half, r, rand() * Math.PI * 2, rand() * Math.PI * 2 + 2.2);
    cctx.stroke();

    rctx.strokeStyle = bright ? 'rgba(84, 84, 84, 0.3)' : 'rgba(148, 148, 148, 0.25)';
    rctx.lineWidth = cctx.lineWidth;
    rctx.beginPath();
    rctx.arc(half, half, r, 0, Math.PI * 2);
    rctx.stroke();
  }

  return { color, roughness };
}

/**
 * Builds and caches all Signature Pie rectified textures, height/roughness maps,
 * round thumbnails, topping photo crops, and serving surfaces with progress reporting.
 */
export async function buildSignaturePieAssets(
  anisotropy: number,
  onProgress?: (percent: number) => void
): Promise<SharedSignatureAssets> {
  onProgress?.(6);

  // Attempt to load all 5 user-uploaded photos in parallel (zero crashes if absent)
  const photoEntries = [
    SIGNATURE_PHOTO_ASSETS.triptych,
    SIGNATURE_PHOTO_ASSETS.lahmacun,
    SIGNATURE_PHOTO_ASSETS.pepperoni,
    SIGNATURE_PHOTO_ASSETS.garlic,
    SIGNATURE_PHOTO_ASSETS.hotHoney,
  ];
  let loadedCount = 0;
  const loadedImages = await Promise.all(
    photoEntries.map(async (url) => {
      const img = await loadOptionalImage(url);
      loadedCount += 1;
      onProgress?.(8 + Math.round((loadedCount / photoEntries.length) * 32));
      return img;
    })
  );

  const [triptychImg, lahmacunImg, pepperoniImg, garlicImg, hotHoneyImg] = loadedImages;

  const pies = {} as Record<SignaturePieId, PieTextureBundle>;
  const disposableTextures: THREE.Texture[] = [];

  for (let idx = 0; idx < SIGNATURE_PIES.length; idx++) {
    const cfg: SignaturePieConfig = SIGNATURE_PIES[idx];
    // Yield to browser paint loop between heavy 1536x1536 canvas operations so loading progress bar animates smoothly
    await new Promise((r) => window.setTimeout(r, 12));

    let sourceImg: HTMLImageElement | null = null;
    let activeSpec = cfg.rectification;
    if (cfg.id === 'lahmacun') {
      if (lahmacunImg) {
        sourceImg = lahmacunImg;
      } else if (triptychImg) {
        // Middle panel of triptych.png fallback for Lahmacun
        sourceImg = triptychImg;
        activeSpec = {
          src: SIGNATURE_PHOTO_ASSETS.triptych,
          region: [1 / 3, 0, 1 / 3, 1],
          ellipseCenter: [0.5, 0.54],
          ellipseRadii: [0.43, 0.33],
          rotationRad: -0.08,
          rimScale: 1.01,
        };
      }
    } else if (triptychImg) {
      sourceImg = triptychImg;
    }

    const regularCanvas = sourceImg
      ? rectifyPhotoToCircleCanvas(sourceImg, activeSpec, FOOD_TEXTURE_SIZE)
      : generateFallbackFoodCanvas(cfg.id, FOOD_TEXTURE_SIZE);

    const wholeWheatCanvas = cfg.hasCrustOption ? createWholeWheatCanvas(regularCanvas) : null;
    const { heightField, bumpCanvas, roughnessCanvas, maxDisplacement } =
      deriveHeightAndRoughnessMaps(regularCanvas, cfg.isFlatbread);

    const regularMap = configureColorTexture(regularCanvas, anisotropy);
    const wholeWheatMap = wholeWheatCanvas
      ? configureColorTexture(wholeWheatCanvas, anisotropy)
      : null;
    const bumpMap = configureDataTexture(bumpCanvas, anisotropy);
    const roughnessMap = configureDataTexture(roughnessCanvas, anisotropy);

    disposableTextures.push(regularMap, bumpMap, roughnessMap);
    if (wholeWheatMap) disposableTextures.push(wholeWheatMap);

    const thumbnailUrl = createRoundThumbnailUrl(regularCanvas, 256);

    const sampleWorldY = (x: number, z: number): number => {
      // Disc UV mapping: u = 0.5 + x/(2R), v = 0.5 + z/(2R) matching canvas top-down orientation
      const u = 0.5 + x / (FOOD_DISC_RADIUS * 2);
      const v = 0.5 + z / (FOOD_DISC_RADIUS * 2);
      const gx = Math.max(0, Math.min(HEIGHT_GRID_SIZE - 1.001, u * (HEIGHT_GRID_SIZE - 1)));
      const gy = Math.max(0, Math.min(HEIGHT_GRID_SIZE - 1.001, v * (HEIGHT_GRID_SIZE - 1)));
      const x0 = Math.floor(gx);
      const y0 = Math.floor(gy);
      const fx = gx - x0;
      const fy = gy - y0;

      const h00 = heightField[y0 * HEIGHT_GRID_SIZE + x0];
      const h10 = heightField[y0 * HEIGHT_GRID_SIZE + x0 + 1];
      const h01 = heightField[(y0 + 1) * HEIGHT_GRID_SIZE + x0];
      const h11 = heightField[(y0 + 1) * HEIGHT_GRID_SIZE + x0 + 1];

      const h =
        h00 * (1 - fx) * (1 - fy) +
        h10 * fx * (1 - fy) +
        h01 * (1 - fx) * fy +
        h11 * fx * fy;
      return h * maxDisplacement;
    };

    pies[cfg.id] = {
      id: cfg.id,
      regularMap,
      wholeWheatMap,
      bumpMap,
      roughnessMap,
      heightField,
      heightGridSize: HEIGHT_GRID_SIZE,
      maxDisplacement,
      thumbnailUrl,
      usedRealPhoto: Boolean(sourceImg),
      sampleWorldY,
    };

    onProgress?.(44 + Math.round(((idx + 1) / SIGNATURE_PIES.length) * 40));
  }

  // Topping & serving-surface textures
  const pepperoniMap = configureColorTexture(createPepperoniCanvas(pepperoniImg), anisotropy);
  const garlicMap = configureColorTexture(createGarlicCanvas(garlicImg), anisotropy);
  const hotHoneyMap = configureColorTexture(createHotHoneyCanvas(hotHoneyImg), anisotropy, true);
  hotHoneyMap.repeat.set(6, 1);
  const basilMap = configureColorTexture(createBasilCanvas(), anisotropy);
  const sausageMap = configureColorTexture(createSausageCanvas(), anisotropy);
  const lemonMap = configureColorTexture(createLemonSliceCanvas(), anisotropy);

  const wood = createWoodenBoardCanvases(1024);
  const woodColorMap = configureColorTexture(wood.color, anisotropy);
  const woodRoughnessMap = configureDataTexture(wood.roughness, anisotropy);

  const metal = createBrushedMetalCanvases(1024);
  const metalColorMap = configureColorTexture(metal.color, anisotropy);
  const metalRoughnessMap = configureDataTexture(metal.roughness, anisotropy);

  disposableTextures.push(
    pepperoniMap,
    garlicMap,
    hotHoneyMap,
    basilMap,
    sausageMap,
    lemonMap,
    woodColorMap,
    woodRoughnessMap,
    metalColorMap,
    metalRoughnessMap
  );

  onProgress?.(100);

  return {
    pies,
    pepperoniMap,
    garlicMap,
    hotHoneyMap,
    basilMap,
    sausageMap,
    lemonMap,
    woodColorMap,
    woodRoughnessMap,
    metalColorMap,
    metalRoughnessMap,
    dispose: () => {
      disposableTextures.forEach((t) => t.dispose());
    },
  };
}
