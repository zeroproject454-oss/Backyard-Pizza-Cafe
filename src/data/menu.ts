export type MenuCategory =
  | 'Pizza'
  | 'Oven Specials'
  | 'Kebabs & Gyros'
  | 'Pasta'
  | 'Breakfast & Mezze'
  | 'Desserts & Drinks';

export interface DishOption {
  label: string;
  priceDelta: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  description: string;
  note?: string;
  image?: string;
  featured?: boolean;
  spotlight?: boolean;
  options?: DishOption[];
}

export interface CartItem {
  key: string;
  item: MenuItem;
  optionLabel?: string;
  unitPrice: number;
  quantity: number;
  notes?: string;
}

export const SLICE_ORDER_URL =
  'https://slicelife.com/restaurants/ny/brooklyn/11235/backyard-pizza-cafe/menu';

export const RESTAURANT_INFO = {
  name: 'Backyard Pizza Cafe',
  addressLine1: '2113 Avenue Z',
  addressLine2: 'Brooklyn, NY 11235',
  neighborhood: 'Sheepshead Bay, Brooklyn',
  phone: '(718) 400-0404',
  phoneHref: 'tel:+17184000404',
  hoursShort: 'Daily 10:30 AM – 11:00 PM',
  hoursDetail: [
    { days: 'Monday – Thursday', hours: '10:30 AM – 11:00 PM' },
    { days: 'Friday – Saturday', hours: '10:30 AM – 11:00 PM' },
    { days: 'Sunday', hours: '10:30 AM – 11:00 PM' },
  ],
  taxRate: 0.08875,
};

// 100% Real Backyard Pizza Cafe Business Photographs (2113 Avenue Z, Brooklyn)
export const HERO_IMAGE = '/src/assets/real/slice_hero.jpg';
export const BACKYARD_IMAGE = '/src/assets/real/real_7.jpg';
export const STORY_IMAGE = '/src/assets/real/real_1.jpg';

export const MENU_CATEGORIES: Array<'All' | MenuCategory> = [
  'All',
  'Pizza',
  'Kebabs & Gyros',
  'Oven Specials',
  'Pasta',
  'Breakfast & Mezze',
  'Desserts & Drinks',
];

export const MENU_ITEMS: MenuItem[] = [
  // Featured Real Photo Trio (Signature Selections)
  {
    id: 'margherita-pizza',
    name: 'Margherita Pizza',
    category: 'Pizza',
    price: 22.0,
    description:
      'San Marzano tomato sauce, hand-pulled fresh mozzarella, fragrant sweet basil leaves, and finished with cold-pressed olive oil.',
    note: '18" Hand-Tossed',
    image: '/src/assets/real/real_4.jpg',
    featured: true,
    options: [
      { label: '18" Large Pie', priceDelta: 0 },
      { label: 'Well-Done Blistered Crust', priceDelta: 0 },
    ],
  },
  {
    id: 'lahmacun',
    name: 'Lahmacun',
    category: 'Oven Specials',
    price: 6.0,
    description:
      'Paper-thin Turkish flatbread topped with finely minced spiced halal beef, ripe tomatoes, sweet red pepper, and parsley. Served with fresh lemon and salad.',
    note: 'Turkish Stone Oven',
    image: '/src/assets/real/real_5.jpg',
    featured: true,
    options: [
      { label: 'Single Piece', priceDelta: 0 },
      { label: 'Pair (2 Pieces)', priceDelta: 6.0 },
    ],
  },
  {
    id: 'cheese-pizza',
    name: 'Classic Cheese Pizza',
    category: 'Pizza',
    price: 18.0,
    description:
      'Hand-tossed 18-inch New York pie layered with slow-simmered crushed tomato sauce, whole-milk mozzarella, and extra-virgin olive oil.',
    note: '18" Hand-Tossed',
    image: '/src/assets/real/real_6.jpg',
    featured: true,
    options: [
      { label: '18" Large Pie', priceDelta: 0 },
      { label: 'Add Fresh Basil & Garlic', priceDelta: 2.0 },
    ],
  },

  // Turkish Grill & Pizza Menu Spotlight Items
  {
    id: 'iskender-kebab',
    name: 'Iskender Kebab',
    category: 'Kebabs & Gyros',
    price: 21.0,
    description:
      'Thinly carved homemade halal beef doner layered over warm diced pita, glazed in spiced tomato sauce and sizzling browned butter with velvety Turkish yogurt.',
    note: 'Turkish Signature · Platter',
    spotlight: true,
    options: [
      { label: 'Standard Platter', priceDelta: 0 },
      { label: 'Extra Doner Carving', priceDelta: 5.0 },
      { label: 'Extra Roasted Pepper & Yogurt', priceDelta: 2.0 },
    ],
  },
  {
    id: 'homemade-gyro-doner',
    name: 'Homemade Gyro (Doner) Large',
    category: 'Kebabs & Gyros',
    price: 19.9,
    description:
      'House-stacked seasoned halal beef and lamb carved fresh from the vertical spit, served with aromatic rice pilaf, charred tomato, grilled pepper, and warm bread.',
    note: 'Turkish Signature · Carved to Order',
    spotlight: true,
    options: [
      { label: 'Large Platter', priceDelta: 0 },
      { label: 'Gyro Doner Platter with Salad', priceDelta: 1.1 },
    ],
  },
  {
    id: 'backyard-special-pizza',
    name: 'Backyard Special Pizza',
    category: 'Pizza',
    price: 30.0,
    description:
      'Seared halal beef filet strips, charred roasted peppers, heirloom tomatoes, roasted garlic, and bubbling mozzarella on our 18-inch stone-fired crust.',
    note: 'House Signature · 18" Pie',
    spotlight: true,
    options: [
      { label: '18" Large Pie', priceDelta: 0 },
      { label: '18" Well-Done Crust', priceDelta: 0 },
      { label: 'Add Extra Fresh Mozzarella', priceDelta: 3.5 },
    ],
  },
  {
    id: 'pepperoni-pizza',
    name: 'Pepperoni Pizza',
    category: 'Pizza',
    price: 22.0,
    description:
      'Crisp curled halal beef pepperoni layered generously over bubbling whole-milk mozzarella and house red sauce.',
    note: 'House Favorite · 18" Pie',
    image: '/src/assets/real/slice_hero.jpg',
    spotlight: true,
    options: [
      { label: '18" Large Pie', priceDelta: 0 },
      { label: 'Double Pepperoni', priceDelta: 3.5 },
    ],
  },

  // Pizza
  {
    id: 'fresh-mozzarella-pizza',
    name: 'Fresh Mozzarella Pizza',
    category: 'Pizza',
    price: 22.0,
    description:
      'Rich plum tomato base crowned with thick medallions of creamy fresh mozzarella, sweet basil, oregano, and olive oil.',
    image: '/src/assets/real/real_3.jpg',
    options: [{ label: '18" Large Pie', priceDelta: 0 }],
  },
  {
    id: 'chicken-mushroom-pizza',
    name: 'Chicken Mushroom Pizza',
    category: 'Pizza',
    price: 22.0,
    description:
      'Diced roasted halal chicken, sautéed button mushrooms, fresh tomatoes, herbs, and bubbling whole-milk mozzarella.',
    image: '/src/assets/real/real_2.jpg',
    options: [{ label: '18" Large Pie', priceDelta: 0 }],
  },
  {
    id: 'buffalo-chicken-pizza',
    name: 'Buffalo Chicken Pizza',
    category: 'Pizza',
    price: 22.0,
    description:
      'Tender roasted halal chicken breast tossed in tangy house buffalo glaze with melted mozzarella and cooling ranch drizzle.',
    options: [
      { label: '18" Large Pie', priceDelta: 0 },
      { label: 'Chicken BBQ Style', priceDelta: 0 },
      { label: 'Chicken Ranch Style', priceDelta: 0 },
    ],
  },
  {
    id: 'seafood-pizza',
    name: 'Seafood Pizza',
    category: 'Pizza',
    price: 23.0,
    description:
      'Garlic-sautéed shrimp and tender calamari over light herb white sauce, melted mozzarella, and lemon zest.',
    options: [{ label: '18" Large Pie', priceDelta: 0 }],
  },
  {
    id: 'gluten-free-pizza',
    name: 'Gluten-Free Pizza',
    category: 'Pizza',
    price: 24.0,
    description:
      'Crisp golden gluten-free crust finished with house tomato sauce, whole-milk mozzarella, and your choice of classic preparation.',
    note: 'Gluten-Free Crust',
    options: [
      { label: 'Classic Cheese', priceDelta: 0 },
      { label: 'Margherita Style', priceDelta: 2.0 },
    ],
  },

  // Oven Specials (Pide & Lahmacun)
  {
    id: 'mix-pide',
    name: 'Mix Pide',
    category: 'Oven Specials',
    price: 16.0,
    description:
      'Hand-stretched boat-shaped Turkish flatbread baked crisp in our stone deck oven with spiced ground beef, sliced sucuk sausage, and melted kashkaval cheese.',
    note: 'Stone Oven · Brushed with Butter',
    options: [
      { label: 'Classic Mix', priceDelta: 0 },
      { label: 'With Organic Egg Yolk', priceDelta: 2.0 },
      { label: 'Extra Kashkaval Cheese', priceDelta: 2.5 },
    ],
  },
  {
    id: 'cheese-pide',
    name: 'Cheese Pide',
    category: 'Oven Specials',
    price: 12.0,
    description:
      'Golden stone-baked Anatolian boat flatbread filled with bubbling Turkish kashkaval and mozzarella cheese brushed with melted butter.',
    options: [{ label: 'Full Pide', priceDelta: 0 }],
  },
  {
    id: 'sucuklu-pide',
    name: 'Sucuklu Pide',
    category: 'Oven Specials',
    price: 14.0,
    description:
      'Dry-cured garlicky Turkish beef sucuk sausage baked over molten kashkaval cheese on crisp hand-stretched dough.',
    note: 'House Favorite',
    options: [{ label: 'Full Pide', priceDelta: 0 }],
  },
  {
    id: 'kiymali-pide',
    name: 'Kiymali Pide',
    category: 'Oven Specials',
    price: 15.0,
    description:
      'Savory hand-seasoned ground beef folded with diced tomatoes, green peppers, and warm Anatolian spices.',
    options: [{ label: 'Full Pide', priceDelta: 0 }],
  },
  {
    id: 'kusbasili-pide',
    name: 'Kusbasili Pide',
    category: 'Oven Specials',
    price: 16.0,
    description:
      'Hand-diced marinated beef tenderloin roasted in our stone oven with sweet peppers, vine tomatoes, and herbs.',
    options: [{ label: 'Full Pide', priceDelta: 0 }],
  },

  // Kebabs & Gyros
  {
    id: 'adana-kebab',
    name: 'Adana Kebab',
    category: 'Kebabs & Gyros',
    price: 19.9,
    description:
      'Hand-minced halal lamb and beef blended with Aleppo red pepper and char-grilled on wide iron skewers over open flame.',
    note: 'Charcoal Grilled',
    options: [
      { label: 'Platter with Rice & Grilled Veggies', priceDelta: 0 },
      { label: 'Adana Wrap', priceDelta: -5.0 },
    ],
  },
  {
    id: 'beyti-special',
    name: 'Beyti Special',
    category: 'Kebabs & Gyros',
    price: 20.0,
    description:
      'Char-grilled spiced kebab wrapped in warm lavash, sliced on the bias, and finished with roasted tomato sauce, melted butter, and yogurt.',
    options: [{ label: 'Full Platter', priceDelta: 0 }],
  },
  {
    id: 'lamb-shish',
    name: 'Cop Shish / Lamb Shish',
    category: 'Kebabs & Gyros',
    price: 21.0,
    description:
      'Tender cubes of marinated baby lamb grilled over charcoal until smoky at the edges, paired with sumac onions and pilaf.',
    options: [{ label: 'Full Platter', priceDelta: 0 }],
  },
  {
    id: 'gyro-wrap',
    name: 'Homemade Gyro Wrap',
    category: 'Kebabs & Gyros',
    price: 14.9,
    description:
      'Warm lavash rolled around shaved homemade doner, crisp romaine, vine tomatoes, red onion, and house tzatziki sauce.',
    options: [
      { label: 'Beef & Lamb Gyro', priceDelta: 0 },
      { label: 'Char-Grilled Chicken Wrap', priceDelta: 0 },
    ],
  },

  // Pasta
  {
    id: 'manti-dumplings',
    name: 'Manti (Turkish Meat Dumplings)',
    category: 'Pasta',
    price: 16.0,
    description:
      'Delicate hand-pinched spiced beef dumplings poached tender and dressed with garlicky whipped yogurt, sumac, mint, and paprika-infused butter.',
    note: 'Anatolian Classic',
    options: [{ label: 'Full Bowl', priceDelta: 0 }],
  },
  {
    id: 'fettuccine-alfredo',
    name: 'Fettuccine Alfredo',
    category: 'Pasta',
    price: 14.0,
    description:
      'Silky ribbon pasta folded into a slow-reduced Parmigiano-Reggiano and sweet cream sauce finished with cracked black pepper.',
    options: [
      { label: 'Classic Alfredo', priceDelta: 0 },
      { label: 'With Grilled Chicken', priceDelta: 2.0 },
    ],
  },
  {
    id: 'penne-alla-vodka',
    name: 'Penne Alla Vodka',
    category: 'Pasta',
    price: 12.0,
    description:
      'Al dente penne coated in velvety blush tomato cream sauce simmered with shallots, sweet basil, and aged Parmesan.',
    options: [
      { label: 'Classic', priceDelta: 0 },
      { label: 'With Grilled Chicken', priceDelta: 3.0 },
    ],
  },
  {
    id: 'baked-ziti',
    name: 'Baked Ziti',
    category: 'Pasta',
    price: 11.0,
    description:
      'Ziti folded with creamy ricotta and house marinara, baked in the stone deck oven under a blistered blanket of mozzarella.',
    options: [{ label: 'Oven Baked', priceDelta: 0 }],
  },
  {
    id: 'chicken-parm-pasta',
    name: 'Chicken Parm Pasta',
    category: 'Pasta',
    price: 12.0,
    description:
      'Golden breaded halal chicken cutlet crowned with marinara and melted mozzarella over pasta.',
    options: [
      { label: 'Chicken Parm Pasta', priceDelta: 0 },
      { label: 'Meatball Parm Pasta', priceDelta: 0 },
      { label: 'Shrimp Parm Pasta', priceDelta: 4.0 },
    ],
  },

  // Breakfast & Mezze
  {
    id: 'menemen',
    name: 'Menemen',
    category: 'Breakfast & Mezze',
    price: 10.0,
    description:
      'Traditional Turkish skillet of softly scrambled eggs folded with sweet green peppers, ripe vine tomatoes, olive oil, and Aleppo spice.',
    note: 'Served All Morning',
    options: [
      { label: 'Classic Menemen', priceDelta: 0 },
      { label: 'With Turkish Soujouk', priceDelta: 2.5 },
    ],
  },
  {
    id: 'soujouk-omelette',
    name: 'Omelette with Soujouk',
    category: 'Breakfast & Mezze',
    price: 12.0,
    description:
      'Fluffy farm-egg omelette seared with spiced Turkish beef soujouk sausage and served with warm crusty bread.',
    options: [
      { label: 'Soujouk Omelette', priceDelta: 0 },
      { label: 'Veggie Omelette', priceDelta: -2.0 },
    ],
  },
  {
    id: 'breakfast-for-two',
    name: 'Turkish Breakfast for Two',
    category: 'Breakfast & Mezze',
    price: 21.0,
    description:
      'Our generous neighborhood morning spread featuring artisanal cheeses, olives, honeycomb & kaymak, tomatoes, cucumbers, eggs, and warm Turkish bread.',
    note: 'For 2 Persons',
    options: [{ label: 'Full Spread for Two', priceDelta: 0 }],
  },
  {
    id: 'falafel-hummus',
    name: 'Falafel with Hummus',
    category: 'Breakfast & Mezze',
    price: 9.0,
    description:
      'Crisp herb-packed chickpea fritters nestled over velvety house-whipped tahini hummus drizzled with golden olive oil.',
    note: 'Vegan',
    options: [
      { label: 'Falafel & Hummus Plate', priceDelta: 0 },
      { label: 'Hummus Plate Only (Vegan)', priceDelta: -2.0 },
    ],
  },
  {
    id: 'burrata-salad',
    name: 'Burrata Salad',
    category: 'Breakfast & Mezze',
    price: 14.0,
    description:
      'Creamy Pugliese burrata over baby arugula, sweet heirloom tomatoes, toasted pine nuts, and aged balsamic reduction.',
    options: [{ label: 'Full Salad', priceDelta: 0 }],
  },

  // Desserts & Drinks
  {
    id: 'kazandibi',
    name: 'Kazandibi',
    category: 'Desserts & Drinks',
    price: 6.0,
    description:
      'Traditional Turkish caramelized milk pudding with a delicately scorched amber crust and silky vanilla-scented custard center.',
    note: 'House Specialty',
    options: [{ label: 'Single Portion', priceDelta: 0 }],
  },
  {
    id: 'pistachio-baklava',
    name: 'Pistachio Baklava',
    category: 'Desserts & Drinks',
    price: 6.0,
    description:
      'Forty paper-thin layers of crisp buttered phyllo filled with emerald Gaziantep pistachios and kissed with light citrus syrup.',
    options: [
      { label: 'Baklava Plate', priceDelta: 0 },
      { label: 'Pistachio Roll / Sarma (Single)', priceDelta: -3.5 },
    ],
  },
  {
    id: 'tres-leches',
    name: 'Tres Leches Cake',
    category: 'Desserts & Drinks',
    price: 8.0,
    description:
      'Feather-light sponge soaked in three sweet milks and crowned with softly whipped vanilla bean cream.',
    options: [{ label: 'Slice', priceDelta: 0 }],
  },
  {
    id: 'turkish-coffee',
    name: 'Traditional Turkish Coffee',
    category: 'Desserts & Drinks',
    price: 4.5,
    description:
      'Finely ground dark roast brewed slowly in a copper cezve for a rich, velvety crema. Served alongside Turkish delight.',
    options: [
      { label: 'Medium Sweet (Orta)', priceDelta: 0 },
      { label: 'Unsweetened (Sade)', priceDelta: 0 },
      { label: 'Sweet (Sekerli)', priceDelta: 0 },
    ],
  },
];

export const SIGNATURE_ITEMS = MENU_ITEMS.filter((item) => item.featured);
export const SPOTLIGHT_ITEMS = MENU_ITEMS.filter((item) => item.spotlight);
