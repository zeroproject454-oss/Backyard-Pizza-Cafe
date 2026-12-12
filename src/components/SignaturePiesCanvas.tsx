import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import {
  getSignaturePieById,
  type CrustOption,
  type SignaturePieId,
  type ToppingId,
} from '../config/signaturePies';
import {
  FOOD_DISC_RADIUS,
  type PieTextureBundle,
  type SharedSignatureAssets,
} from '../lib/signaturePieTextures';
import {
  buildDisplacedFoodDiscGeometry,
  buildMetalTrayGeometry,
  buildWoodenBoardGeometry,
  createBasilLeafGeometry,
  createChiliFlakeGeometry,
  createCupPepperoniGeometry,
  createDicedTomatoGeometry,
  createHotHoneyDrizzleGeometries,
  createLemonSliceGeometry,
  createParsleySprigGeometry,
  createRedOnionArcGeometry,
  createRoastedGarlicCloveGeometry,
  createSausageCrumbleGeometry,
  generateNonOverlappingSpots,
  type ToppingSpot,
} from '../lib/signaturePieGeometry';

// Starting hero food-photography camera (~35° above food, slightly angled)
const HERO_CAM_POS = new THREE.Vector3(0.54, 2.24, 3.06);
const HERO_CAM_TARGET = new THREE.Vector3(0, 0.06, 0);
// 1 full turn per 40 seconds = 2*PI / 40 rad/s
const AUTO_SPIN_SPEED = (Math.PI * 2) / 40;

const _offset = new THREE.Vector3();
const _spherical = new THREE.Spherical();

export function detectWebGLCapability(): { available: boolean; isSoftwareGl: boolean } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { available: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const renderer = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
    return { available: true, isSoftwareGl };
  } catch {
    return { available: false, isSoftwareGl: true };
  }
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

interface ToppingLayerProps {
  pie: PieTextureBundle;
  assets: SharedSignatureAssets;
  activeToppings: ToppingId[];
  isFlatbread: boolean;
}

/**
 * Renders and animates all active toppings for the current food item.
 * Each piece drops in with a staggered eased fall & scale-in; turning off shrinks it smoothly away.
 * Disposes per-item geometries cleanly when switching items.
 */
function AnimatedToppingsLayer({
  pie,
  assets,
  activeToppings,
  isFlatbread,
}: ToppingLayerProps) {
  const activeSet = useMemo(() => new Set(activeToppings), [activeToppings]);
  const maxR = isFlatbread ? FOOD_DISC_RADIUS * 0.8 : FOOD_DISC_RADIUS * 0.74;

  // Shared per-item topping geometries & materials (disposed on item change / unmount)
  const resources = useMemo(() => {
    const pepGeo = createCupPepperoniGeometry();
    const oilGeo = new THREE.CircleGeometry(0.058, 18);
    oilGeo.rotateX(-Math.PI / 2);
    oilGeo.translate(0, 0.011, 0);

    const garlicGeo = createRoastedGarlicCloveGeometry();
    const basilGeo = createBasilLeafGeometry();
    const sausageGeos = [
      createSausageCrumbleGeometry(71),
      createSausageCrumbleGeometry(137),
      createSausageCrumbleGeometry(263),
    ];
    const honeyTubes = createHotHoneyDrizzleGeometries(419, pie.sampleWorldY, maxR * 0.96);
    const chiliGeo = createChiliFlakeGeometry();
    const parsleyGeo = createParsleySprigGeometry();
    const onionGeo = createRedOnionArcGeometry();
    const tomatoGeo = createDicedTomatoGeometry();
    const lemonGeo = createLemonSliceGeometry();

    const pepMat = new THREE.MeshPhysicalMaterial({
      map: assets.pepperoniMap,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.75,
      clearcoatRoughness: 0.2,
      side: THREE.DoubleSide,
    });
    const oilMat = new THREE.MeshPhysicalMaterial({
      color: '#e66e14',
      roughness: 0.08,
      metalness: 0.0,
      transparent: true,
      opacity: 0.34,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const garlicMat = new THREE.MeshPhysicalMaterial({
      map: assets.garlicMap,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
    });
    const sausageMat = new THREE.MeshStandardMaterial({
      map: assets.sausageMap,
      roughness: 0.54,
      metalness: 0.03,
    });
    const basilMat = new THREE.MeshPhysicalMaterial({
      map: assets.basilMap,
      roughness: 0.36,
      metalness: 0.0,
      clearcoat: 0.45,
      clearcoatRoughness: 0.28,
      side: THREE.DoubleSide,
    });
    const honeyMat = new THREE.MeshPhysicalMaterial({
      map: assets.hotHoneyMap,
      color: '#f2a124',
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.82,
    });
    const chiliMat = new THREE.MeshStandardMaterial({
      color: '#c0441c',
      roughness: 0.42,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const parsleyMat = new THREE.MeshPhysicalMaterial({
      color: '#347d2a',
      roughness: 0.44,
      clearcoat: 0.25,
      side: THREE.DoubleSide,
    });
    const onionMat = new THREE.MeshPhysicalMaterial({
      color: '#b74879',
      roughness: 0.28,
      clearcoat: 0.5,
      transparent: true,
      opacity: 0.88,
    });
    const tomatoMat = new THREE.MeshPhysicalMaterial({
      color: '#c92a1e',
      roughness: 0.18,
      clearcoat: 0.88,
      clearcoatRoughness: 0.14,
    });
    const lemonSideMat = new THREE.MeshStandardMaterial({
      color: '#ebd038',
      roughness: 0.58,
    });
    const lemonCapMat = new THREE.MeshPhysicalMaterial({
      map: assets.lemonMap,
      roughness: 0.22,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    });

    return {
      geos: {
        pepGeo,
        oilGeo,
        garlicGeo,
        basilGeo,
        sausageGeos,
        honeyTubes,
        chiliGeo,
        parsleyGeo,
        onionGeo,
        tomatoGeo,
        lemonGeo,
      },
      mats: {
        pepMat,
        oilMat,
        garlicMat,
        sausageMat,
        basilMat,
        honeyMat,
        chiliMat,
        parsleyMat,
        onionMat,
        tomatoMat,
        lemonMats: [lemonSideMat, lemonCapMat, lemonCapMat],
      },
      dispose: () => {
        pepGeo.dispose();
        oilGeo.dispose();
        garlicGeo.dispose();
        basilGeo.dispose();
        sausageGeos.forEach((g) => g.dispose());
        honeyTubes.forEach((g) => g.dispose());
        chiliGeo.dispose();
        parsleyGeo.dispose();
        onionGeo.dispose();
        tomatoGeo.dispose();
        lemonGeo.dispose();
        pepMat.dispose();
        oilMat.dispose();
        garlicMat.dispose();
        sausageMat.dispose();
        basilMat.dispose();
        honeyMat.dispose();
        chiliMat.dispose();
        parsleyMat.dispose();
        onionMat.dispose();
        tomatoMat.dispose();
        lemonSideMat.dispose();
        lemonCapMat.dispose();
      },
    };
  }, [pie, assets, maxR]);

  useEffect(() => {
    return () => {
      resources.dispose();
    };
  }, [resources]);

  // Deterministic seeded non-overlapping spots per topping type
  const spotsMap = useMemo(() => {
    const sample = pie.sampleWorldY;
    return {
      pepperoni: generateNonOverlappingSpots({
        seed: 107,
        count: 18,
        maxRadius: maxR,
        minSpacing: 0.32,
        sampleWorldY: sample,
        yLift: 0.004,
        scaleRange: [0.92, 1.08],
      }),
      sausage: generateNonOverlappingSpots({
        seed: 211,
        count: 28,
        maxRadius: maxR,
        minSpacing: 0.19,
        sampleWorldY: sample,
        yLift: 0.002,
        scaleRange: [0.8, 1.25],
        staggerStep: 0.018,
      }),
      garlic: generateNonOverlappingSpots({
        seed: 313,
        count: 14,
        maxRadius: maxR * 0.94,
        minSpacing: 0.25,
        sampleWorldY: sample,
        yLift: 0.002,
        scaleRange: [0.85, 1.15],
      }),
      basil: generateNonOverlappingSpots({
        seed: 523,
        count: 11,
        maxRadius: maxR * 0.92,
        minSpacing: 0.32,
        sampleWorldY: sample,
        yLift: 0.008,
        scaleRange: [0.85, 1.15],
      }),
      honeyChili: generateNonOverlappingSpots({
        seed: 443,
        count: 34,
        maxRadius: maxR * 0.95,
        minSpacing: 0.12,
        sampleWorldY: sample,
        yLift: 0.012,
        scaleRange: [0.75, 1.25],
        staggerStep: 0.012,
      }),
      parsley: generateNonOverlappingSpots({
        seed: 601,
        count: 28,
        maxRadius: maxR,
        minSpacing: 0.18,
        sampleWorldY: sample,
        yLift: 0.004,
        scaleRange: [0.85, 1.3],
        staggerStep: 0.016,
      }),
      redOnion: generateNonOverlappingSpots({
        seed: 709,
        count: 22,
        maxRadius: maxR * 0.96,
        minSpacing: 0.22,
        sampleWorldY: sample,
        yLift: 0.005,
        scaleRange: [0.82, 1.16],
        staggerStep: 0.018,
      }),
      dicedTomato: generateNonOverlappingSpots({
        seed: 811,
        count: 24,
        maxRadius: maxR * 0.95,
        minSpacing: 0.2,
        sampleWorldY: sample,
        yLift: 0.002,
        scaleRange: [0.82, 1.18],
        staggerStep: 0.016,
      }),
      lemon: generateNonOverlappingSpots({
        seed: 907,
        count: 3,
        maxRadius: maxR * 0.72,
        minRadius: 0.22,
        minSpacing: 0.45,
        sampleWorldY: sample,
        yLift: 0.008,
        scaleRange: [0.96, 1.05],
        staggerStep: 0.08,
      }),
      chiliFlakes: generateNonOverlappingSpots({
        seed: 1013,
        count: 42,
        maxRadius: maxR,
        minSpacing: 0.12,
        sampleWorldY: sample,
        yLift: 0.006,
        scaleRange: [0.8, 1.35],
        staggerStep: 0.01,
      }),
    };
  }, [pie, maxR]);

  // Animation progress state (0 = hidden, 1 = fully landed) per topping id
  const progressRef = useRef<Record<ToppingId, number>>({
    pepperoni: 0,
    sausage: 0,
    garlic: 0,
    'hot-honey': 0,
    basil: 0,
    parsley: 0,
    'red-onion': 0,
    'diced-tomato': 0,
    lemon: 0,
    'chili-flakes': 0,
  });

  // Group refs for animating every individual piece's staggered drop + scale-in / shrink-away
  const groupRefs = useRef<Partial<Record<ToppingId, THREE.Group | null>>>({});

  const applyStaggeredAnimation = (
    group: THREE.Group | null | undefined,
    spots: ToppingSpot[],
    prog: number,
    isActive: boolean,
    dropHeight = 0.56
  ) => {
    if (!group) return;
    group.visible = prog > 0.002;
    if (!group.visible) return;

    const children = group.children;
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const spot = spots[i];
      if (!spot) continue;
      if (isActive) {
        // Staggered fall-in with gentle bounce scale
        const localT = Math.max(0, Math.min(1, (prog * 1.45 - spot.delay) / 0.58));
        const easedPos = easeOutCubic(localT);
        const easedScale = localT <= 0 ? 0.0001 : Math.max(0.0001, easeOutBack(localT));
        child.position.set(spot.x, spot.y + (1 - easedPos) * dropHeight, spot.z);
        const s = spot.scale * easedScale;
        child.scale.set(s, s, s);
      } else {
        // Smooth shrink-away when turned off
        const eased = Math.max(0.0001, easeOutCubic(prog));
        child.position.set(spot.x, spot.y, spot.z);
        const s = spot.scale * eased;
        child.scale.set(s, s, s);
      }
    }
  };

  useFrame((_state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.06);
    const allIds: ToppingId[] = [
      'pepperoni',
      'sausage',
      'garlic',
      'hot-honey',
      'basil',
      'parsley',
      'red-onion',
      'diced-tomato',
      'lemon',
      'chili-flakes',
    ];

    for (const id of allIds) {
      const want = activeSet.has(id);
      const cur = progressRef.current[id];
      const speed = want ? 1.55 : 3.2;
      const next = want ? Math.min(1, cur + dt * speed) : Math.max(0, cur - dt * speed);
      progressRef.current[id] = next;
    }

    applyStaggeredAnimation(
      groupRefs.current.pepperoni,
      spotsMap.pepperoni,
      progressRef.current.pepperoni,
      activeSet.has('pepperoni')
    );
    applyStaggeredAnimation(
      groupRefs.current.sausage,
      spotsMap.sausage,
      progressRef.current.sausage,
      activeSet.has('sausage')
    );
    applyStaggeredAnimation(
      groupRefs.current.garlic,
      spotsMap.garlic,
      progressRef.current.garlic,
      activeSet.has('garlic')
    );
    applyStaggeredAnimation(
      groupRefs.current.basil,
      spotsMap.basil,
      progressRef.current.basil,
      activeSet.has('basil')
    );
    applyStaggeredAnimation(
      groupRefs.current.parsley,
      spotsMap.parsley,
      progressRef.current.parsley,
      activeSet.has('parsley')
    );
    applyStaggeredAnimation(
      groupRefs.current['red-onion'],
      spotsMap.redOnion,
      progressRef.current['red-onion'],
      activeSet.has('red-onion')
    );
    applyStaggeredAnimation(
      groupRefs.current['diced-tomato'],
      spotsMap.dicedTomato,
      progressRef.current['diced-tomato'],
      activeSet.has('diced-tomato')
    );
    applyStaggeredAnimation(
      groupRefs.current.lemon,
      spotsMap.lemon,
      progressRef.current.lemon,
      activeSet.has('lemon')
    );
    applyStaggeredAnimation(
      groupRefs.current['chili-flakes'],
      spotsMap.chiliFlakes,
      progressRef.current['chili-flakes'],
      activeSet.has('chili-flakes'),
      0.42
    );

    // Hot honey drizzle group (4 ribbons + chili flakes)
    const honeyGroup = groupRefs.current['hot-honey'];
    const hp = progressRef.current['hot-honey'];
    if (honeyGroup) {
      honeyGroup.visible = hp > 0.002;
      if (honeyGroup.visible) {
        const want = activeSet.has('hot-honey');
        const eased = want ? easeOutCubic(hp) : hp;
        honeyGroup.position.y = want ? (1 - eased) * 0.34 : 0;
        const s = Math.max(0.0001, want ? 0.85 + 0.15 * eased : eased);
        honeyGroup.scale.set(s, s, s);
      }
    }
  });

  return (
    <group>
      {/* Cup & Char Pepperoni + translucent orange oil pool in cup center */}
      <group
        ref={(el) => {
          groupRefs.current.pepperoni = el;
        }}
        visible={false}
      >
        {spotsMap.pepperoni.map((spot, i) => (
          <group
            key={i}
            position={[spot.x, spot.y, spot.z]}
            rotation={[spot.tiltX, spot.rotY, spot.tiltZ]}
          >
            <mesh
              geometry={resources.geos.pepGeo}
              material={resources.mats.pepMat}
              castShadow
              receiveShadow
            />
            <mesh geometry={resources.geos.oilGeo} material={resources.mats.oilMat} />
          </group>
        ))}
      </group>

      {/* Sweet Italian Sausage irregular browned crumbles */}
      <group
        ref={(el) => {
          groupRefs.current.sausage = el;
        }}
        visible={false}
      >
        {spotsMap.sausage.map((spot, i) => (
          <mesh
            key={i}
            position={[spot.x, spot.y, spot.z]}
            rotation={[spot.tiltX, spot.rotY, spot.tiltZ]}
            geometry={resources.geos.sausageGeos[i % resources.geos.sausageGeos.length]}
            material={resources.mats.sausageMat}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* Roasted Garlic cloves */}
      <group
        ref={(el) => {
          groupRefs.current.garlic = el;
        }}
        visible={false}
      >
        {spotsMap.garlic.map((spot, i) => (
          <mesh
            key={i}
            position={[spot.x, spot.y, spot.z]}
            rotation={[spot.tiltX, spot.rotY, spot.tiltZ]}
            geometry={resources.geos.garlicGeo}
            material={resources.mats.garlicMat}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* Extra Fresh Basil curved veined leaves */}
      <group
        ref={(el) => {
          groupRefs.current.basil = el;
        }}
        visible={false}
      >
        {spotsMap.basil.map((spot, i) => (
          <mesh
            key={i}
            position={[spot.x, spot.y, spot.z]}
            rotation={[spot.tiltX, spot.rotY, spot.tiltZ]}
            geometry={resources.geos.basilGeo}
            material={resources.mats.basilMat}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* Hot Honey: 4 surface-conforming drizzle ribbons + orange-red chili flakes */}
      <group
        ref={(el) => {
          groupRefs.current['hot-honey'] = el;
        }}
        visible={false}
      >
        {resources.geos.honeyTubes.map((tube, i) => (
          <mesh key={`tube-${i}`} geometry={tube} material={resources.mats.honeyMat} />
        ))}
        {spotsMap.honeyChili.map((spot, i) => (
          <mesh
            key={`hc-${i}`}
            position={[spot.x, spot.y, spot.z]}
            rotation={[spot.tiltX, spot.rotY, spot.tiltZ]}
            scale={spot.scale}
            geometry={resources.geos.chiliGeo}
            material={resources.mats.chiliMat}
          />
        ))}
      </group>

      {/* Lahmacun: Fresh Parsley sprigs */}
      <group
        ref={(el) => {
          groupRefs.current.parsley = el;
        }}
        visible={false}
      >
        {spotsMap.parsley.map((spot, i) => (
          <group
            key={i}
            position={[spot.x, spot.y, spot.z]}
            rotation={[spot.tiltX, spot.rotY, spot.tiltZ]}
          >
            <mesh
              geometry={resources.geos.parsleyGeo}
              material={resources.mats.parsleyMat}
              castShadow
            />
            <mesh
              geometry={resources.geos.parsleyGeo}
              material={resources.mats.parsleyMat}
              rotation={[0.08, 2.1, -0.05]}
              scale={0.82}
              castShadow
            />
          </group>
        ))}
      </group>

      {/* Lahmacun: Red Onion thin pinkish-purple arcs */}
      <group
        ref={(el) => {
          groupRefs.current['red-onion'] = el;
        }}
        visible={false}
      >
        {spotsMap.redOnion.map((spot, i) => (
          <mesh
            key={i}
            position={[spot.x, spot.y, spot.z]}
            rotation={[spot.tiltX, spot.rotY, spot.tiltZ]}
            geometry={resources.geos.onionGeo}
            material={resources.mats.onionMat}
            castShadow
          />
        ))}
      </group>

      {/* Lahmacun: Diced Tomato glossy red cubes */}
      <group
        ref={(el) => {
          groupRefs.current['diced-tomato'] = el;
        }}
        visible={false}
      >
        {spotsMap.dicedTomato.map((spot, i) => (
          <mesh
            key={i}
            position={[spot.x, spot.y, spot.z]}
            rotation={[spot.tiltX, spot.rotY, spot.tiltZ]}
            geometry={resources.geos.tomatoGeo}
            material={resources.mats.tomatoMat}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* Lahmacun: Lemon Slices with cross-section texture & yellow peel edge */}
      <group
        ref={(el) => {
          groupRefs.current.lemon = el;
        }}
        visible={false}
      >
        {spotsMap.lemon.map((spot, i) => (
          <mesh
            key={i}
            position={[spot.x, spot.y, spot.z]}
            rotation={[spot.tiltX, spot.rotY, spot.tiltZ]}
            geometry={resources.geos.lemonGeo}
            material={resources.mats.lemonMats}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* Lahmacun: Chili Flakes */}
      <group
        ref={(el) => {
          groupRefs.current['chili-flakes'] = el;
        }}
        visible={false}
      >
        {spotsMap.chiliFlakes.map((spot, i) => (
          <mesh
            key={i}
            position={[spot.x, spot.y, spot.z]}
            rotation={[spot.tiltX, spot.rotY, spot.tiltZ]}
            geometry={resources.geos.chiliGeo}
            material={resources.mats.chiliMat}
          />
        ))}
      </group>
    </group>
  );
}

interface FoodStageProps {
  activeItemId: SignaturePieId;
  crust: CrustOption;
  activeToppings: ToppingId[];
  assets: SharedSignatureAssets;
  isSoftwareGl: boolean;
  isDraggingRef: React.MutableRefObject<boolean>;
  lastInteractEndRef: React.MutableRefObject<number>;
}

/**
 * Renders the currently displayed 3D food + serving surface with:
 * - High-res CPU-displaced 400x170 disc mesh (cached per item)
 * - Continuous slow self-rotation (~1 turn / 40s) easing back over 2s after drag
 * - Smooth ~0.8s spin-out/shrink & spin-in/overshoot item switch choreography
 */
function AnimatedFoodStage({
  activeItemId,
  crust,
  activeToppings,
  assets,
  isSoftwareGl,
  isDraggingRef,
  lastInteractEndRef,
}: FoodStageProps) {
  const spinGroupRef = useRef<THREE.Group | null>(null);
  const transitionGroupRef = useRef<THREE.Group | null>(null);

  const [displayedId, setDisplayedId] = useState<SignaturePieId>(activeItemId);
  const phaseRef = useRef<'idle' | 'out' | 'in'>('idle');
  const phaseTimeRef = useRef(0);
  const pendingIdRef = useRef<SignaturePieId>(activeItemId);

  // Trigger ~0.8s spin-out / spin-in switch whenever activeItemId changes
  useEffect(() => {
    if (activeItemId !== pendingIdRef.current) {
      pendingIdRef.current = activeItemId;
      phaseRef.current = 'out';
      phaseTimeRef.current = 0;
    }
  }, [activeItemId]);

  // Pre-build & reuse CPU-displaced disc geometries for all 3 items (disposed on unmount)
  const geometries = useMemo(() => {
    const radialSegs = isSoftwareGl ? 140 : 400;
    const ringSegs = isSoftwareGl ? 64 : 170;
    const margherita = buildDisplacedFoodDiscGeometry(
      assets.pies.margherita,
      radialSegs,
      ringSegs
    );
    const lahmacun = buildDisplacedFoodDiscGeometry(assets.pies.lahmacun, radialSegs, ringSegs);
    const classicCheese = buildDisplacedFoodDiscGeometry(
      assets.pies['classic-cheese'],
      radialSegs,
      ringSegs
    );
    const woodBoard = buildWoodenBoardGeometry();
    const metalTray = buildMetalTrayGeometry();

    return {
      byId: {
        margherita,
        lahmacun,
        'classic-cheese': classicCheese,
      } as Record<SignaturePieId, THREE.BufferGeometry>,
      woodBoard,
      metalTray,
      dispose: () => {
        margherita.dispose();
        lahmacun.dispose();
        classicCheese.dispose();
        woodBoard.dispose();
        metalTray.dispose();
      },
    };
  }, [assets, isSoftwareGl]);

  useEffect(() => {
    return () => {
      geometries.dispose();
    };
  }, [geometries]);

  const woodMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: assets.woodColorMap,
        roughnessMap: assets.woodRoughnessMap,
        roughness: 0.78,
        metalness: 0.04,
      }),
    [assets]
  );

  const metalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: assets.metalColorMap,
        roughnessMap: assets.metalRoughnessMap,
        roughness: 0.34,
        metalness: 0.86,
      }),
    [assets]
  );

  useEffect(() => {
    return () => {
      woodMat.dispose();
      metalMat.dispose();
    };
  }, [woodMat, metalMat]);

  const itemCfg = getSignaturePieById(displayedId);
  const pieBundle = assets.pies[displayedId];
  const activeColorMap =
    itemCfg.hasCrustOption && crust === 'whole-wheat' && pieBundle.wholeWheatMap
      ? pieBundle.wholeWheatMap
      : pieBundle.regularMap;

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.06);

    // 1. Always spin slowly (~1 turn / 40s), easing smoothly back in over 2 seconds after user drag
    if (spinGroupRef.current) {
      let spinWeight = 1;
      if (isDraggingRef.current) {
        spinWeight = 0;
      } else if (lastInteractEndRef.current > 0) {
        const elapsed = state.clock.elapsedTime - lastInteractEndRef.current;
        spinWeight = Math.max(0, Math.min(1, elapsed / 2.0));
        spinWeight = spinWeight * spinWeight * (3 - 2 * spinWeight);
      }
      spinGroupRef.current.rotation.y += AUTO_SPIN_SPEED * spinWeight * dt;
    }

    // 2. Item switching choreography (~0.8s total: 0.32s out + 0.48s in with soft overshoot)
    if (transitionGroupRef.current && phaseRef.current !== 'idle') {
      phaseTimeRef.current += dt;
      if (phaseRef.current === 'out') {
        const dur = 0.32;
        const t = Math.min(1, phaseTimeRef.current / dur);
        const eased = t * t;
        const s = Math.max(0.001, 1 - eased);
        transitionGroupRef.current.scale.set(s, s, s);
        transitionGroupRef.current.rotation.y = eased * 1.1;
        if (t >= 1) {
          setDisplayedId(pendingIdRef.current);
          phaseRef.current = 'in';
          phaseTimeRef.current = 0;
        }
      } else if (phaseRef.current === 'in') {
        const dur = 0.48;
        const t = Math.min(1, phaseTimeRef.current / dur);
        const overshootScale = Math.max(0.001, easeOutBack(t));
        const spinRemaining = (1 - easeOutCubic(t)) * -1.05;
        transitionGroupRef.current.scale.set(overshootScale, overshootScale, overshootScale);
        transitionGroupRef.current.rotation.y = spinRemaining;
        if (t >= 1) {
          transitionGroupRef.current.scale.set(1, 1, 1);
          transitionGroupRef.current.rotation.y = 0;
          phaseRef.current = 'idle';
        }
      }
    }
  });

  return (
    <group ref={spinGroupRef}>
      <group ref={transitionGroupRef}>
        {/* Serving surface: wooden board (Margherita / Lahmacun) or brushed metal tray (Classic Cheese) */}
        {itemCfg.surface === 'wood' ? (
          <mesh
            geometry={geometries.woodBoard}
            material={woodMat}
            castShadow
            receiveShadow
          />
        ) : (
          <mesh
            geometry={geometries.metalTray}
            material={metalMat}
            castShadow
            receiveShadow
          />
        )}

        {/* CPU-displaced high-resolution food mesh with bump + roughness maps */}
        <mesh
          geometry={geometries.byId[displayedId]}
          castShadow
          receiveShadow
          position={[0, 0.003, 0]}
        >
          <meshStandardMaterial
            key={`${displayedId}-${crust}`}
            map={activeColorMap}
            bumpMap={pieBundle.bumpMap}
            bumpScale={itemCfg.isFlatbread ? 0.018 : 0.026}
            roughnessMap={pieBundle.roughnessMap}
            roughness={1.0}
            metalness={0.02}
            envMapIntensity={1.05}
          />
        </mesh>

        {/* Real-time animated toppings layer (disposed cleanly when switching items via key) */}
        <AnimatedToppingsLayer
          key={displayedId}
          pie={pieBundle}
          assets={assets}
          activeToppings={displayedId === activeItemId ? activeToppings : []}
          isFlatbread={itemCfg.isFlatbread}
        />
      </group>
    </group>
  );
}

/**
 * OrbitControls with inertia, zoom limits, touch safety, and keyboard arrow / +/- navigation.
 */
function InteractiveCameraControls({
  isSoftwareGl,
  isDraggingRef,
  lastInteractEndRef,
  containerRef,
}: {
  isSoftwareGl: boolean;
  isDraggingRef: React.MutableRefObject<boolean>;
  lastInteractEndRef: React.MutableRefObject<number>;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, clock } = useThree();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const controls = controlsRef.current;
      if (!controls) return;
      if (
        !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', '_'].includes(e.key)
      ) {
        return;
      }
      e.preventDefault();

      _offset.copy(camera.position).sub(controls.target);
      _spherical.setFromVector3(_offset);

      const azStep = 0.14;
      const polStep = 0.09;
      if (e.key === 'ArrowLeft') _spherical.theta -= azStep;
      if (e.key === 'ArrowRight') _spherical.theta += azStep;
      if (e.key === 'ArrowUp') _spherical.phi = Math.max(0.18, _spherical.phi - polStep);
      if (e.key === 'ArrowDown') _spherical.phi = Math.min(1.42, _spherical.phi + polStep);
      if (e.key === '+' || e.key === '=') _spherical.radius = Math.max(2.25, _spherical.radius - 0.28);
      if (e.key === '-' || e.key === '_') _spherical.radius = Math.min(4.8, _spherical.radius + 0.28);

      _offset.setFromSpherical(_spherical);
      camera.position.copy(controls.target).add(_offset);
      controls.update();
      lastInteractEndRef.current = clock.elapsedTime;
    };

    el.addEventListener('keydown', handleKeyDown);
    return () => el.removeEventListener('keydown', handleKeyDown);
  }, [camera, clock, containerRef, lastInteractEndRef]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[HERO_CAM_TARGET.x, HERO_CAM_TARGET.y, HERO_CAM_TARGET.z]}
      enableDamping={!isSoftwareGl}
      dampingFactor={0.07}
      enablePan={false}
      minDistance={2.25}
      maxDistance={4.8}
      minPolarAngle={0.14}
      maxPolarAngle={1.45}
      onStart={() => {
        isDraggingRef.current = true;
      }}
      onEnd={() => {
        isDraggingRef.current = false;
        lastInteractEndRef.current = clock.elapsedTime;
      }}
    />
  );
}

export interface SignaturePiesCanvasProps {
  activeItemId: SignaturePieId;
  crust: CrustOption;
  activeToppings: ToppingId[];
  assets: SharedSignatureAssets | null;
  loadingPercent: number;
  isInView: boolean;
}

export function SignaturePiesCanvas({
  activeItemId,
  crust,
  activeToppings,
  assets,
  loadingPercent,
  isInView,
}: SignaturePiesCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const lastInteractEndRef = useRef(0);
  const [contextLost, setContextLost] = useState(false);
  const webgl = useMemo(() => detectWebGLCapability(), []);

  const currentCfg = getSignaturePieById(activeItemId);
  const fallbackThumb = assets?.pies[activeItemId]?.thumbnailUrl;

  // WebGL unavailable or context lost fallback -> crisp static rectified photo
  if (!webgl.available || contextLost) {
    return (
      <div className="relative w-full h-[360px] sm:h-[460px] lg:h-[540px] flex flex-col items-center justify-center">
        {fallbackThumb ? (
          <img
            src={fallbackThumb}
            alt={currentCfg.name}
            className="w-[290px] h-[290px] sm:w-[360px] sm:h-[360px] rounded-full object-cover shadow-[0_28px_70px_rgba(0,0,0,0.65)] border border-[#3a302c]"
          />
        ) : (
          <div className="w-[280px] h-[280px] rounded-full border border-[#3a302c] bg-[#1a1414] flex items-center justify-center text-[#b9aea4] text-sm">
            {currentCfg.name}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      aria-label={`Interactive 3D view of ${currentCfg.name}. Drag to spin, scroll or pinch to zoom, or use arrow keys and plus or minus keys.`}
      className="relative w-full h-[360px] sm:h-[460px] lg:h-[540px] select-none outline-none focus-visible:ring-2 focus-visible:ring-[#e8b04a] rounded-3xl"
      style={{ touchAction: 'none' }}
    >
      {/* Loading screen: "Firing up the oven… NN%" while textures load */}
      {!assets && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
          <p className="font-mono text-[13px] tracking-[0.1em] uppercase text-[#e8b04a]">
            Firing up the oven… {loadingPercent}%
          </p>
          <div className="mt-3.5 w-52 h-1.5 rounded-full bg-[#3a302c] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#e8b04a] transition-all duration-200"
              style={{ width: `${Math.max(8, loadingPercent)}%` }}
            />
          </div>
        </div>
      )}

      {assets && (
        <div className="w-full h-full cursor-grab active:cursor-grabbing">
          <Canvas
            frameloop={isInView ? 'always' : 'never'}
            shadows={!webgl.isSoftwareGl ? 'percentage' : false}
            dpr={webgl.isSoftwareGl ? [1, 1] : [1, 2]}
            camera={{
              position: [HERO_CAM_POS.x, HERO_CAM_POS.y, HERO_CAM_POS.z],
              fov: 35,
              near: 0.1,
              far: 40,
            }}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.1,
              outputColorSpace: THREE.SRGBColorSpace,
            }}
            onCreated={({ gl }) => {
              const dom = gl.domElement;
              const onLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              const onRestored = () => setContextLost(false);
              dom.addEventListener('webglcontextlost', onLost);
              dom.addEventListener('webglcontextrestored', onRestored);
            }}
          >
            {/* Dark studio PMREM environment with warm softboxes so oil, honey & cheese glisten */}
            <Environment resolution={256} frames={1} environmentIntensity={0.85}>
              {/* Overhead warm key softbox */}
              <Lightformer
                form="rect"
                intensity={3.0}
                color="#ffead0"
                position={[2.5, 5.5, 2.2]}
                rotation={[-Math.PI / 2.6, 0.35, 0]}
                scale={[5.5, 3.8, 1]}
              />
              {/* Warm side specular strip for honey/oil glisten */}
              <Lightformer
                form="rect"
                intensity={1.9}
                color="#ffd5a6"
                position={[-4.2, 3.2, 1.5]}
                rotation={[0, Math.PI / 2.2, 0]}
                scale={[4.5, 2.2, 1]}
              />
              {/* Warm amber rear rim softbox */}
              <Lightformer
                form="ring"
                intensity={1.6}
                color="#ff8d5a"
                position={[-1.8, 2.6, -4.5]}
                rotation={[0, 0.3, 0]}
                scale={3.6}
              />
              {/* Subtle dark floor bounce */}
              <Lightformer
                form="rect"
                intensity={0.22}
                color="#321814"
                position={[0, -3, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[10, 10, 1]}
              />
            </Environment>

            {/* Very low ambient fill */}
            <ambientLight color="#fff0df" intensity={0.16} />

            {/* Strong warm key light from upper right (#ffe6c8) — sole shadow caster with 4096 soft map */}
            <directionalLight
              color="#ffe6c8"
              intensity={2.65}
              position={[3.6, 5.6, 2.9]}
              castShadow={!webgl.isSoftwareGl}
              shadow-mapSize={webgl.isSoftwareGl ? [1024, 1024] : [4096, 4096]}
              shadow-camera-near={1}
              shadow-camera-far={15}
              shadow-camera-left={-2.5}
              shadow-camera-right={2.5}
              shadow-camera-top={2.5}
              shadow-camera-bottom={-2.5}
              shadow-bias={-0.0003}
              shadow-normalBias={0.018}
              shadow-radius={3.5}
            />

            {/* Warm orange rim light from behind (#ff7a48) */}
            <directionalLight color="#ff7a48" intensity={1.7} position={[-2.8, 2.3, -3.6]} />

            {/* Invisible shadow-catching floor under board/tray */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.098, 0]} receiveShadow>
              <planeGeometry args={[12, 12]} />
              <shadowMaterial transparent opacity={0.44} color="#060202" />
            </mesh>

            {/* Main animated 3D food + real-time toppings */}
            <AnimatedFoodStage
              activeItemId={activeItemId}
              crust={crust}
              activeToppings={activeToppings}
              assets={assets}
              isSoftwareGl={webgl.isSoftwareGl}
              isDraggingRef={isDraggingRef}
              lastInteractEndRef={lastInteractEndRef}
            />

            <InteractiveCameraControls
              isSoftwareGl={webgl.isSoftwareGl}
              isDraggingRef={isDraggingRef}
              lastInteractEndRef={lastInteractEndRef}
              containerRef={containerRef}
            />
          </Canvas>
        </div>
      )}

      {/* Subtle frameless interaction hint */}
      <p className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] tracking-[0.04em] text-[#8a7f78]">
        Drag to spin · scroll or pinch to zoom
      </p>
    </div>
  );
}
