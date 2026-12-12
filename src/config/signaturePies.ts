export type SignaturePieId = 'margherita' | 'lahmacun' | 'classic-cheese';

export type CrustOption = 'regular' | 'whole-wheat';

export type ServingSurface = 'wood' | 'metal';

export type ToppingId =
  | 'pepperoni'
  | 'sausage'
  | 'garlic'
  | 'hot-honey'
  | 'basil'
  | 'parsley'
  | 'red-onion'
  | 'diced-tomato'
  | 'lemon'
  | 'chili-flakes';

export interface SignatureToppingConfig {
  id: ToppingId;
  label: string;
  price: number;
  priceDisplay: string;
  seed: number;
  count: number;
}

export interface PhotoRectificationSpec {
  /** Primary photo path inside /public/photos */
  src: string;
  /** Optional fallback photo path if primary is absent */
  fallbackSrc?: string;
  /** Normalized source crop region [x, y, w, h] in 0..1 */
  region: [number, number, number, number];
  /** Normalized ellipse center inside the region [cx, cy] in 0..1 */
  ellipseCenter: [number, number];
  /** Normalized horizontal and vertical semi-axes [rx, ry] in region coordinates */
  ellipseRadii: [number, number];
  /** Angle in radians to counter-rotate the ellipse into upright top-down orientation */
  rotationRad: number;
  /** Extra outer padding factor when sampling near the rim */
  rimScale?: number;
}

export interface SignaturePieConfig {
  id: SignaturePieId;
  indexLabel: string;
  categoryLabel: string;
  name: string;
  basePrice: number;
  description: string;
  surface: ServingSurface;
  hasCrustOption: boolean;
  isFlatbread: boolean;
  crustLabelRegular: string;
  crustLabelWholeWheat?: string;
  toppings: SignatureToppingConfig[];
  rectification: PhotoRectificationSpec;
}

export interface SignaturePhotoAssets {
  triptych: string;
  lahmacun: string;
  pepperoni: string;
  garlic: string;
  hotHoney: string;
}

/**
 * Drop your real photos into /public/photos using these exact filenames.
 * The texture pipeline automatically rectifies ellipses into 1536x1536 top-down circles
 * and crops real pepperoni, roasted garlic, and hot honey textures from these photos.
 */
export const SIGNATURE_PHOTO_ASSETS: SignaturePhotoAssets = {
  triptych: '/photos/triptych.png',
  lahmacun: '/photos/lahmacun.png',
  pepperoni: '/photos/pepperoni.png',
  garlic: '/photos/garlic.png',
  hotHoney: '/photos/hot-honey.png',
};

export const SIGNATURE_MENU_NOTICE = 'Sample names and prices';

const PIZZA_TOPPINGS: SignatureToppingConfig[] = [
  {
    id: 'pepperoni',
    label: 'Cup & Char Pepperoni',
    price: 2.5,
    priceDisplay: '+$2.50',
    seed: 107,
    count: 18,
  },
  {
    id: 'sausage',
    label: 'Sweet Italian Sausage',
    price: 2.5,
    priceDisplay: '+$2.50',
    seed: 211,
    count: 28,
  },
  {
    id: 'garlic',
    label: 'Roasted Garlic',
    price: 1.5,
    priceDisplay: '+$1.50',
    seed: 313,
    count: 14,
  },
  {
    id: 'hot-honey',
    label: 'Hot Honey',
    price: 1.5,
    priceDisplay: '+$1.50',
    seed: 419,
    count: 4,
  },
  {
    id: 'basil',
    label: 'Extra Fresh Basil',
    price: 1.0,
    priceDisplay: '+$1.00',
    seed: 523,
    count: 11,
  },
];

const LAHMACUN_TOPPINGS: SignatureToppingConfig[] = [
  {
    id: 'parsley',
    label: 'Fresh Parsley',
    price: 0,
    priceDisplay: 'Free',
    seed: 601,
    count: 26,
  },
  {
    id: 'red-onion',
    label: 'Red Onion',
    price: 0.75,
    priceDisplay: '+$0.75',
    seed: 709,
    count: 22,
  },
  {
    id: 'diced-tomato',
    label: 'Diced Tomato',
    price: 0.75,
    priceDisplay: '+$0.75',
    seed: 811,
    count: 24,
  },
  {
    id: 'lemon',
    label: 'Lemon Slices',
    price: 0,
    priceDisplay: 'Free',
    seed: 907,
    count: 3,
  },
  {
    id: 'chili-flakes',
    label: 'Chili Flakes',
    price: 0.5,
    priceDisplay: '+$0.50',
    seed: 1013,
    count: 42,
  },
];

export const SIGNATURE_PIES: SignaturePieConfig[] = [
  {
    id: 'margherita',
    indexLabel: '01 / 03',
    categoryLabel: '14" PIE',
    name: 'Margherita',
    basePrice: 14.0,
    description:
      'Bright tomato sauce, melted mozzarella and fresh basil on a blistered, golden crust, cut in thin slices.',
    surface: 'wood',
    hasCrustOption: true,
    isFlatbread: false,
    crustLabelRegular: 'Regular Crust · Made to Order',
    crustLabelWholeWheat: 'Whole Wheat Crust · Made to Order',
    toppings: PIZZA_TOPPINGS,
    rectification: {
      // Left panel of triptych.png: Margherita on a wooden board
      src: SIGNATURE_PHOTO_ASSETS.triptych,
      region: [0.0, 0.0, 1 / 3, 1.0],
      ellipseCenter: [0.5, 0.53],
      ellipseRadii: [0.44, 0.34],
      rotationRad: 0.0,
      rimScale: 1.02,
    },
  },
  {
    id: 'lahmacun',
    indexLabel: '02 / 03',
    categoryLabel: 'FLATBREAD',
    name: 'Lahmacun',
    basePrice: 12.0,
    description:
      'Thin, crisp flatbread spread with spiced minced meat, tomato and peppers. Finish it with parsley, onion and a squeeze of lemon.',
    surface: 'wood',
    hasCrustOption: false,
    isFlatbread: true,
    crustLabelRegular: 'Crisp Stone-Baked Flatbread · Made to Order',
    toppings: LAHMACUN_TOPPINGS,
    rectification: {
      // High-res lahmacun.png (front flatbread, slightly rotated); falls back to middle of triptych.png
      src: SIGNATURE_PHOTO_ASSETS.lahmacun,
      fallbackSrc: SIGNATURE_PHOTO_ASSETS.triptych,
      region: [0.0, 0.0, 1.0, 1.0],
      ellipseCenter: [0.52, 0.62],
      ellipseRadii: [0.4, 0.3],
      rotationRad: -0.22,
      rimScale: 1.01,
    },
  },
  {
    id: 'classic-cheese',
    indexLabel: '03 / 03',
    categoryLabel: '14" PIE',
    name: 'Classic Cheese',
    basePrice: 12.5,
    description:
      'Tomato sauce under a full layer of golden, bubbling mozzarella on a classic crust.',
    surface: 'metal',
    hasCrustOption: true,
    isFlatbread: false,
    crustLabelRegular: 'Regular Crust · Made to Order',
    crustLabelWholeWheat: 'Whole Wheat Crust · Made to Order',
    toppings: PIZZA_TOPPINGS,
    rectification: {
      // Right panel of triptych.png: Classic Cheese pizza on a metal tray
      src: SIGNATURE_PHOTO_ASSETS.triptych,
      region: [2 / 3, 0.0, 1 / 3, 1.0],
      ellipseCenter: [0.5, 0.53],
      ellipseRadii: [0.44, 0.34],
      rotationRad: 0.0,
      rimScale: 1.02,
    },
  },
];

export interface SignatureOrderLine {
  key: string;
  itemId: SignaturePieId;
  crust: CrustOption;
  toppings: ToppingId[];
  unitPrice: number;
  quantity: number;
}

export interface PlacedSignatureOrder {
  orderNumber: string;
  fulfillment: 'pickup' | 'delivery';
  customerName: string;
  customerPhone: string;
  deliveryAddress?: string;
  notes?: string;
  lines: SignatureOrderLine[];
  total: number;
  placedAt: string;
}

export function getSignaturePieById(id: SignaturePieId): SignaturePieConfig {
  return SIGNATURE_PIES.find((p) => p.id === id) ?? SIGNATURE_PIES[0];
}

export function calculateSignaturePiePrice(
  pie: SignaturePieConfig,
  toppings: ToppingId[]
): number {
  const toppingSum = toppings.reduce((sum, tid) => {
    const found = pie.toppings.find((t) => t.id === tid);
    return sum + (found ? found.price : 0);
  }, 0);
  return Number((pie.basePrice + toppingSum).toFixed(2));
}

export function buildSignatureLineKey(
  itemId: SignaturePieId,
  crust: CrustOption,
  toppings: ToppingId[]
): string {
  const sorted = [...toppings].sort().join(',');
  return `${itemId}::${crust}::${sorted}`;
}
