import * as THREE from 'three';
import {
  FOOD_DISC_RADIUS,
  type PieTextureBundle,
} from './signaturePieTextures';

export interface ToppingSpot {
  x: number;
  y: number;
  z: number;
  rotY: number;
  tiltX: number;
  tiltZ: number;
  scale: number;
  delay: number;
}

export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates deterministic non-overlapping topping positions strictly inside the sauce/cheese zone,
 * placing every piece cleanly at the displaced surface height from the item's height map.
 */
export function generateNonOverlappingSpots(params: {
  seed: number;
  count: number;
  maxRadius: number;
  minRadius?: number;
  minSpacing: number;
  sampleWorldY: (x: number, z: number) => number;
  yLift?: number;
  scaleRange?: [number, number];
  staggerStep?: number;
}): ToppingSpot[] {
  const {
    seed,
    count,
    maxRadius,
    minRadius = 0.04,
    minSpacing,
    sampleWorldY,
    yLift = 0.004,
    scaleRange = [0.88, 1.14],
    staggerStep = 0.026,
  } = params;

  const rand = seededRandom(seed);
  const spots: ToppingSpot[] = [];
  const minDistSq = minSpacing * minSpacing;
  let attempts = 0;
  const maxAttempts = count * 90;

  while (spots.length < count && attempts < maxAttempts) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const radius = Math.sqrt(rand()) * (maxRadius - minRadius) + minRadius;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    let overlaps = false;
    for (let i = 0; i < spots.length; i++) {
      const dx = spots[i].x - x;
      const dz = spots[i].z - z;
      if (dx * dx + dz * dz < minDistSq) {
        overlaps = true;
        break;
      }
    }
    if (overlaps) continue;

    // Estimate local surface slope so pieces nestle naturally into cheese & crust curvature
    const eps = 0.04;
    const yC = sampleWorldY(x, z);
    const yPx = sampleWorldY(x + eps, z);
    const yMx = sampleWorldY(x - eps, z);
    const yPz = sampleWorldY(x, z + eps);
    const yMz = sampleWorldY(x, z - eps);
    const slopeX = Math.max(-0.28, Math.min(0.28, (yPx - yMx) / (2 * eps)));
    const slopeZ = Math.max(-0.28, Math.min(0.28, (yPz - yMz) / (2 * eps)));

    spots.push({
      x,
      y: yC + yLift,
      z,
      rotY: rand() * Math.PI * 2,
      tiltX: slopeZ,
      tiltZ: -slopeX,
      scale: scaleRange[0] + rand() * (scaleRange[1] - scaleRange[0]),
      delay: spots.length * staggerStep,
    });
  }

  return spots;
}

/**
 * Builds a high-resolution polar disc mesh (~400 x 170 segments) displaced on the CPU
 * from the item's height map, with recomputed vertex normals for crisp physical crust silhouettes.
 */
export function buildDisplacedFoodDiscGeometry(
  pie: PieTextureBundle,
  radialSegments = 400,
  ringSegments = 170
): THREE.BufferGeometry {
  const R = FOOD_DISC_RADIUS;
  const ringStride = radialSegments + 1;
  // +1 extra skirt ring at the perimeter so the underside rim has solid physical volume
  const totalRings = ringSegments + 2;
  const vertexCount = totalRings * ringStride;

  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  for (let ri = 0; ri <= ringSegments; ri++) {
    // Concentrate slightly higher ring resolution near the puffy outer crust (0.75..1.0)
    const tLin = ri / ringSegments;
    const t = tLin * 0.72 + Math.pow(tLin, 0.75) * 0.28;
    const radius = t * R;

    for (let si = 0; si <= radialSegments; si++) {
      const theta = (si / radialSegments) * Math.PI * 2;
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;
      const y = pie.sampleWorldY(x, z);

      const vIdx = ri * ringStride + si;
      positions[vIdx * 3] = x;
      positions[vIdx * 3 + 1] = y;
      positions[vIdx * 3 + 2] = z;

      // Exact top-down planar UV matching CanvasTexture (flipY = true)
      uvs[vIdx * 2] = 0.5 + x / (2 * R);
      uvs[vIdx * 2 + 1] = 0.5 - z / (2 * R);
    }
  }

  // Bottom tuck-under skirt ring resting gently on the serving board/tray
  const skirtRingIdx = ringSegments + 1;
  for (let si = 0; si <= radialSegments; si++) {
    const theta = (si / radialSegments) * Math.PI * 2;
    const x = Math.cos(theta) * R * 0.985;
    const z = Math.sin(theta) * R * 0.985;
    const vIdx = skirtRingIdx * ringStride + si;
    positions[vIdx * 3] = x;
    positions[vIdx * 3 + 1] = -0.012;
    positions[vIdx * 3 + 2] = z;
    uvs[vIdx * 2] = 0.5 + x / (2 * R);
    uvs[vIdx * 2 + 1] = 0.5 - z / (2 * R);
  }

  for (let ri = 0; ri < totalRings - 1; ri++) {
    for (let si = 0; si < radialSegments; si++) {
      const a = ri * ringStride + si;
      const b = a + 1;
      const c = (ri + 1) * ringStride + si;
      const d = c + 1;

      // Counter-clockwise winding when viewed from +Y (normals point UP)
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Round wooden serving board with soft beveled edge for Margherita & Lahmacun.
 */
export function buildWoodenBoardGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, -0.095),
    new THREE.Vector2(1.56, -0.095),
    new THREE.Vector2(1.62, -0.072),
    new THREE.Vector2(1.64, -0.032),
    new THREE.Vector2(1.63, -0.004),
    new THREE.Vector2(1.59, 0.002),
    new THREE.Vector2(1.54, 0.002),
    new THREE.Vector2(1.515, -0.01), // subtle carved artisanal rim groove
    new THREE.Vector2(1.49, 0.001),
    new THREE.Vector2(0.0, 0.001),
  ];
  const geo = new THREE.LatheGeometry(pts, 128);
  // Assign top-down planar UVs so procedural wood grain runs cleanly across the board
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uvs[i * 2] = 0.5 + x / 3.35;
    uvs[i * 2 + 1] = 0.5 - z / 3.35;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Round brushed-metal pizza tray with a small raised lip for Classic Cheese.
 */
export function buildMetalTrayGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, -0.045),
    new THREE.Vector2(1.44, -0.045),
    new THREE.Vector2(1.52, -0.025),
    new THREE.Vector2(1.62, 0.048),
    new THREE.Vector2(1.645, 0.068),
    new THREE.Vector2(1.63, 0.082),
    new THREE.Vector2(1.595, 0.072),
    new THREE.Vector2(1.50, 0.006),
    new THREE.Vector2(1.43, 0.001),
    new THREE.Vector2(0.0, 0.001),
  ];
  const geo = new THREE.LatheGeometry(pts, 128);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uvs[i * 2] = 0.5 + x / 3.35;
    uvs[i * 2 + 1] = 0.5 - z / 3.35;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Cup & Char Pepperoni: disc mesh with planar UVs, flat center, rim curling upward & slightly wavy.
 */
export function createCupPepperoniGeometry(): THREE.BufferGeometry {
  const radius = 0.145;
  const radialSegs = 36;
  const ringSegs = 12;
  const stride = radialSegs + 1;
  const count = (ringSegs + 1) * stride;
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices: number[] = [];

  for (let ri = 0; ri <= ringSegs; ri++) {
    const t = ri / ringSegs;
    // Slight inward pinch as the crisp rim curls upward
    const r = radius * (t - Math.pow(t, 4) * 0.09);
    for (let si = 0; si <= radialSegs; si++) {
      const a = (si / radialSegs) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      // Flat center, curling rim with organic waviness
      const cupCurve = Math.pow(Math.max(0, (t - 0.32) / 0.68), 2.15) * 0.044;
      const wave =
        Math.pow(t, 2.2) * (0.007 * Math.sin(a * 3 + 0.6) + 0.0045 * Math.cos(a * 5 - 0.8));
      const y = 0.004 + cupCurve + wave;

      const idx = ri * stride + si;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = 0.5 + (Math.cos(a) * t) * 0.49;
      uvs[idx * 2 + 1] = 0.5 - (Math.sin(a) * t) * 0.49;
    }
  }

  for (let ri = 0; ri < ringSegs; ri++) {
    for (let si = 0; si < radialSegs; si++) {
      const a = ri * stride + si;
      const b = a + 1;
      const c = (ri + 1) * stride + si;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Roasted Garlic Clove: curved teardrop lying on its side (flat underside, plump base, narrow curved tip).
 */
export function createRoastedGarlicCloveGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.055, 20, 14);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ox = pos.getX(i);
    const oy = pos.getY(i);
    const oz = pos.getZ(i);

    // Normalize along X (-1..1): plump base at -1, narrower tapered tip at +1
    const t = ox / 0.055; // -1..1
    const u = (t + 1) * 0.5; // 0..1
    const taper = 1.0 - Math.pow(u, 1.45) * 0.66;
    const x = ox * 1.65;
    let y = oy * 0.68 * taper;
    // Flat underside so clove rests naturally on the pizza
    if (y < 0) y *= 0.25;
    y += 0.012;
    // Gentle banana-like clove curve along Z
    const curveZ = Math.pow(u, 1.8) * 0.036;
    const z = oz * 0.92 * taper + curveZ;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Sweet Italian Sausage: irregular browned organic crumble.
 */
export function createSausageCrumbleGeometry(seed: number): THREE.BufferGeometry {
  const rand = seededRandom(seed);
  const geo = new THREE.IcosahedronGeometry(0.052, 2);
  const pos = geo.attributes.position;

  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;
  const p3 = rand() * Math.PI * 2;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      1 +
      0.22 * Math.sin(x * 38 + p1) * Math.cos(z * 34 + p2) +
      0.16 * Math.cos(y * 42 + p3);
    let ny = y * 0.72 * n;
    if (ny < 0) ny *= 0.35;
    pos.setXYZ(i, x * 1.15 * n, ny + 0.016, z * 0.95 * n);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Extra Fresh Basil: organic curved 3D basil leaf with natural midrib crease.
 */
export function createBasilLeafGeometry(): THREE.BufferGeometry {
  const segW = 8;
  const segL = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let il = 0; il <= segL; il++) {
    const v = il / segL; // 0 = stem base, 1 = tip
    // Teardrop basil leaf silhouette
    const widthProfile = Math.sin(Math.pow(v, 0.72) * Math.PI) * 0.115;
    const length = (v - 0.5) * 0.31;
    // Gentle arch along length
    const archY = Math.sin(v * Math.PI) * 0.036 - Math.pow(v, 2.4) * 0.015;

    for (let iw = 0; iw <= segW; iw++) {
      const u = iw / segW; // 0..1 across width
      const s = (u - 0.5) * 2; // -1..1
      const x = s * widthProfile;
      // Characteristic basil cupping (edges curl slightly up from center midrib)
      const cupY = Math.abs(s) * Math.abs(s) * 0.018 * Math.sin(v * Math.PI);
      const y = 0.008 + archY + cupY;
      const z = length;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = segW + 1;
  for (let il = 0; il < segL; il++) {
    for (let iw = 0; iw < segW; iw++) {
      const a = il * stride + iw;
      const b = a + 1;
      const c = (il + 1) * stride + iw;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Hot Honey: 4 smooth wavy drizzle lines (TubeGeometry) that hug the displaced food surface height.
 */
export function createHotHoneyDrizzleGeometries(
  seed: number,
  sampleWorldY: (x: number, z: number) => number,
  maxRadius = 1.05
): THREE.BufferGeometry[] {
  const rand = seededRandom(seed);
  const tubes: THREE.BufferGeometry[] = [];

  for (let lineIdx = 0; lineIdx < 4; lineIdx++) {
    const pts: THREE.Vector3[] = [];
    const baseAngle = (lineIdx / 4) * Math.PI + (rand() - 0.5) * 0.25;
    const cosA = Math.cos(baseAngle);
    const sinA = Math.sin(baseAngle);
    const lateralOffset = (lineIdx - 1.5) * 0.26 + (rand() - 0.5) * 0.08;
    const waveFreq = 3.2 + rand() * 1.4;
    const waveAmp = 0.14 + rand() * 0.08;
    const phase = rand() * Math.PI * 2;

    const samples = 26;
    for (let i = 0; i <= samples; i++) {
      const t = (i / samples) * 2 - 1; // -1..1
      const along = t * maxRadius * 0.92;
      const across = lateralOffset + Math.sin(t * waveFreq + phase) * waveAmp;
      let x = along * cosA - across * sinA;
      let z = along * sinA + across * cosA;
      const r = Math.hypot(x, z);
      if (r > maxRadius) {
        const s = maxRadius / r;
        x *= s;
        z *= s;
      }
      const y = sampleWorldY(x, z) + 0.011;
      pts.push(new THREE.Vector3(x, y, z));
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, 64, 0.0135, 8, false);
    tubes.push(tube);
  }

  return tubes;
}

/**
 * Red Onion (Lahmacun): thin curved pinkish-purple crescent arc.
 */
export function createRedOnionArcGeometry(): THREE.BufferGeometry {
  const outerR = 0.125;
  const innerR = 0.102;
  const shape = new THREE.Shape();
  const arcSpan = Math.PI * 0.72;
  shape.absarc(0, 0, outerR, -arcSpan / 2, arcSpan / 2, false);
  shape.absarc(0, 0, innerR, arcSpan / 2, -arcSpan / 2, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    curveSegments: 16,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(-0.04, 0.005, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Diced Tomato (Lahmacun): glossy rounded red cube.
 */
export function createDicedTomatoGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(0.072, 0.052, 0.068, 3, 2, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x / 0.038, y / 0.028, z / 0.036);
    const round = len > 1 ? 1 / (0.65 + 0.35 * len) : 1;
    pos.setXYZ(i, x * round, y * round + 0.024, z * round);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Fresh Parsley Sprig (Lahmacun): small clustered vibrant green herb leaf.
 */
export function createParsleySprigGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-0.045, 0.015, -0.06, 0.06, -0.024, 0.078);
  shape.bezierCurveTo(-0.035, 0.115, 0.035, 0.115, 0.024, 0.078);
  shape.bezierCurveTo(0.06, 0.06, 0.045, 0.015, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 5);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const curl = Math.abs(x) * 0.25 + Math.abs(z) * 0.14;
    pos.setY(i, 0.01 + curl);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lemon Slice (Lahmacun): thin circular citrus disc with top/bottom cross-section UVs and yellow peel edge.
 */
export function createLemonSliceGeometry(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.185, 0.185, 0.024, 36, 1, false);
  geo.translate(0, 0.014, 0);
  return geo;
}

/**
 * Chili Flake: tiny crisp irregular crushed red pepper flake.
 */
export function createChiliFlakeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.022, -0.012);
  shape.lineTo(0.018, -0.016);
  shape.lineTo(0.025, 0.008);
  shape.lineTo(-0.008, 0.019);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.009, 0);
  return geo;
}
