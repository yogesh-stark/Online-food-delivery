import type {
  BusinessInfo,
  CustomerReview,
  FoodCategory,
  MenuItem,
} from '../types/menu';

export const HERO_IMAGE_URL =
  '/src/assets/images/hero_atho_feast_1797295824908.jpg';
export const PAYMENT_QR_IMAGE_URL = '/assets/aistudio/image_50cf567c.png';
export const PAYMENT_UPI_NUMBER = '8825507957';

const IMG_CHICKEN_ATHO =
  '/src/assets/images/dish_chicken_atho_1797295825563.jpg';
const IMG_EGG_ATHO = '/src/assets/images/dish_egg_atho_1797295826182.jpg';
const IMG_MOHINGA = '/src/assets/images/dish_mohinga_1797295826207.jpg';
const IMG_BEJJIYO_MASALA =
  '/src/assets/images/dish_bejjiyo_masala_1797295826711.jpg';
const IMG_BANANA_SOUP =
  '/src/assets/images/dish_banana_stem_soup_1797295827090.jpg';

export const BUSINESS_INFO: BusinessInfo = {
  englishName: 'Nanban Atho Kadai',
  tamilName: 'நண்பன் அத்தோ கடை',
  businessType: 'Fast Food / Burmese Atho Shop',
  phone: '8825507957',
  addressLine: 'Tiruvottiyur High Road, Tiruvottiyur',
  cityStatePin: 'Chennai, Tamil Nadu – 600019',
  openingHourLabel: '7:00 AM',
  closingHourLabel: '10:00 PM',
  deliveryRadiusKm: 5,
  minOrderInr: 200,
  freeDeliveryThresholdInr: 500,
  discountThresholdInr: 900,
};

export const MENU_CATEGORIES: FoodCategory[] = [
  'All',
  'Atho',
  'Egg Items',
  'Chicken',
  'Prawn',
  'Soups',
  'Veg Items',
  'Special Items',
  'Other Items',
];

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  {
    id: 'muttai-masala',
    tamilName: 'முட்டை மசாலா',
    englishName: 'Egg Masala',
    priceInr: 20,
    category: 'Egg Items',
    dietary: 'egg',
    description:
      'Boiled egg slit and stuffed with roasted Burmese chili masala, crisp fried garlic, tangy tamarind water, and fresh coriander.',
    imageUrl: IMG_BEJJIYO_MASALA,
    isAvailable: true,
    isPopular: true,
  },
  {
    id: 'vazhaithandu-soup',
    tamilName: 'வாழைத்தண்டு சூப்',
    englishName: 'Banana Stem Soup',
    priceInr: 25,
    category: 'Soups',
    dietary: 'veg',
    description:
      'Hot, soothing North Chennai style banana stem broth simmered with crushed black pepper, cumin, and chopped coriander.',
    imageUrl: IMG_BANANA_SOUP,
    isAvailable: true,
    isBestSeller: true,
    featuredOnHome: true,
  },
  {
    id: 'muttai-soup',
    tamilName: 'முட்டை சூப்',
    englishName: 'Egg Soup',
    priceInr: 40,
    category: 'Soups',
    dietary: 'egg',
    description:
      'Steaming spiced banana stem broth served with halved boiled egg, crispy garlic bits, and freshly cracked black pepper.',
    imageUrl: IMG_BANANA_SOUP,
    isAvailable: true,
  },
  {
    id: 'bejjiyo-soup',
    tamilName: 'பெஜ்ஜியோ சூப்',
    englishName: 'Bejjiyo Soup',
    priceInr: 40,
    category: 'Soups',
    dietary: 'veg',
    description:
      'Crunchy golden lentil bejjiyo pieces soaked in hot peppery Burmese broth with tangy tamarind and fresh shallots.',
    imageUrl: IMG_BANANA_SOUP,
    isAvailable: true,
    isPopular: true,
  },
  {
    id: 'bejjiyo-soup-parcel',
    tamilName: 'பெஜ்ஜியோ சூப் பார்சல்',
    englishName: 'Bejjiyo Soup Parcel',
    priceInr: 50,
    category: 'Soups',
    dietary: 'veg',
    description:
      'Generous takeaway portion with hot vazhaithandu soup packed separately from crisp bejjiyo so the crunch stays intact.',
    imageUrl: IMG_BANANA_SOUP,
    isAvailable: true,
  },
  {
    id: 'muttai-bejjiyo-soup',
    tamilName: 'முட்டை பெஜ்ஜியோ சூப்',
    englishName: 'Egg Bejjiyo Soup',
    priceInr: 55,
    category: 'Soups',
    dietary: 'egg',
    description:
      'Rich combination of hot pepper soup, crushed crispy bejjiyo fritters, and spiced boiled egg.',
    imageUrl: IMG_MOHINGA,
    isAvailable: true,
  },
  {
    id: 'full-bejjiyo-masala',
    tamilName: 'முழு பெஜ்ஜியோ மசாலா',
    englishName: 'Full Bejjiyo Masala',
    priceInr: 40,
    category: 'Special Items',
    dietary: 'veg',
    description:
      'Crispy deep-fried Burmese onion-split-pea fritter split open and layered with chili-tamarind masala and red onions.',
    imageUrl: '/assets/aistudio/image_c3c2f9d3.png',
    isAvailable: true,
    isBestSeller: true,
    featuredOnHome: true,
  },
  {
    id: 'norukku-bejjiyo',
    tamilName: 'நொறுக்கு பெஜ்ஜியோ',
    englishName: 'Norukku Bejjiyo',
    priceInr: 90,
    category: 'Special Items',
    dietary: 'veg',
    description:
      'Crushed crispy bejjiyo tossed hand-style with shredded cabbage, roasted peanuts, tamarind oil, and fried garlic.',
    imageUrl: '/assets/aistudio/image_e26dcac4.png',
    isAvailable: true,
    isPopular: true,
    featuredOnHome: true,
  },
  {
    id: 'atho',
    tamilName: 'அத்தோ',
    englishName: 'Atho',
    priceInr: 90,
    category: 'Atho',
    dietary: 'veg',
    description:
      'Our signature hand-tossed Burmese noodles coated in aromatic garlic oil, chili paste, tamarind, roasted gram flour, and crunchy cabbage.',
    imageUrl: HERO_IMAGE_URL,
    isAvailable: true,
    isBestSeller: true,
    featuredOnHome: true,
  },
  {
    id: 'muttai-atho',
    tamilName: 'முட்டை அத்தோ',
    englishName: 'Egg Atho',
    priceInr: 110,
    category: 'Egg Items',
    dietary: 'egg',
    description:
      'Classic tangy Burmese Atho noodles crowned with sliced masala boiled egg, golden garlic chips, and crisp shallots.',
    imageUrl: IMG_EGG_ATHO,
    isAvailable: true,
    isBestSeller: true,
    featuredOnHome: true,
  },
  {
    id: 'chicken-atho',
    tamilName: 'சிக்கன் அத்தோ',
    englishName: 'Chicken Atho',
    priceInr: 150,
    category: 'Chicken',
    dietary: 'non-veg',
    description:
      'Tiruvottiyur favourite: juicy shredded spiced chicken tossed with classic orange Burmese Atho, roasted peanuts, and lime.',
    imageUrl: IMG_CHICKEN_ATHO,
    isAvailable: true,
    isBestSeller: true,
    featuredOnHome: true,
  },
  {
    id: 'atho-fry',
    tamilName: 'அத்தோ ஃப்ரை',
    englishName: 'Atho Fry',
    priceInr: 100,
    category: 'Atho',
    dietary: 'veg',
    description:
      'High-flame pan-tossed Burmese Atho noodles with smoky roasted garlic, crunchy vegetables, and spiced chili oil.',
    imageUrl: IMG_BANANA_SOUP,
    isAvailable: true,
  },
  {
    id: 'veg-atho-fry',
    tamilName: 'வெஜ் அத்தோ ஃப்ரை',
    englishName: 'Veg Atho Fry',
    priceInr: 100,
    category: 'Veg Items',
    dietary: 'veg',
    description:
      'Pure vegetarian wok-tossed Burmese noodles loaded with crisp shredded cabbage, carrots, fried onions, and roasted peanuts.',
    imageUrl: IMG_CHICKEN_ATHO,
    isAvailable: true,
    isPopular: true,
  },
  {
    id: 'chicken-atho-fry',
    tamilName: 'சிக்கன் அத்தோ ஃப்ரை',
    englishName: 'Chicken Atho Fry',
    priceInr: 160,
    category: 'Chicken',
    dietary: 'non-veg',
    description:
      'Smoky pan-fried Burmese noodles stir-fried with tender pepper-roasted chicken strips, crispy garlic, and spring onions.',
    imageUrl: IMG_CHICKEN_ATHO,
    isAvailable: true,
    isPopular: true,
  },
  {
    id: 'prawn-atho-fry',
    tamilName: 'இறால் அத்தோ ஃப்ரை',
    englishName: 'Prawn Atho Fry',
    priceInr: 160,
    category: 'Prawn',
    dietary: 'non-veg',
    description:
      'Fresh coastal prawns seared with garlic-chili masala and wok-tossed into smoky Burmese Atho noodles.',
    imageUrl: IMG_CHICKEN_ATHO,
    isAvailable: true,
    isBestSeller: true,
    featuredOnHome: true,
  },
  {
    id: 'mohinga',
    tamilName: 'மொய்யிங்கா',
    englishName: 'Mohinga',
    priceInr: 90,
    category: 'Special Items',
    dietary: 'veg',
    description:
      'Traditional Burmese rice noodle soup in velvety chickpea-spiced golden broth finished with crushed bejjiyo and lime.',
    imageUrl: IMG_MOHINGA,
    isAvailable: true,
    isBestSeller: true,
    featuredOnHome: true,
  },
  {
    id: 'muttai-mohinga',
    tamilName: 'முட்டை மொய்யிங்கா',
    englishName: 'Egg Mohinga',
    priceInr: 110,
    category: 'Egg Items',
    dietary: 'egg',
    description:
      'Steaming aromatic Mohinga noodle bowl topped with halved boiled eggs, crispy shallots, and golden fritters.',
    imageUrl: IMG_MOHINGA,
    isAvailable: true,
  },
  {
    id: 'chicken-mohinga',
    tamilName: 'சிக்கன் மொய்யிங்கா',
    englishName: 'Chicken Mohinga',
    priceInr: 150,
    category: 'Chicken',
    dietary: 'non-veg',
    description:
      'Hearty Burmese Mohinga noodle soup enriched with tender spiced chicken, crispy lentil crunch, and coriander.',
    imageUrl: IMG_MOHINGA,
    isAvailable: true,
    isPopular: true,
  },
  {
    id: 'setho',
    tamilName: 'சேத்தோ',
    englishName: 'Setho',
    priceInr: 90,
    category: 'Other Items',
    dietary: 'veg',
    description:
      'Classic Chennai-Burmese street delicacy tossed with tangy tamarind glaze, crisp fried garlic, peanuts, and spicy garnish.',
    imageUrl: IMG_EGG_ATHO,
    isAvailable: true,
    isPopular: true,
  },
];

export const CUSTOMER_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-1',
    customerName: 'Karthik Subramanian',
    neighborhood: 'Kaladipet, Tiruvottiyur',
    orderedDish: 'Chicken Atho & Banana Stem Soup',
    rating: 5,
    comment:
      'Exact North Chennai Burmese taste. The fried garlic crunch in the Chicken Atho stays crispy, and the hot vazhaithandu soup hits the spot every evening.',
  },
  {
    id: 'rev-2',
    customerName: 'Divya Lakshmi R.',
    neighborhood: 'Wimco Nagar, Chennai 600019',
    orderedDish: 'Egg Mohinga & Norukku Bejjiyo',
    rating: 5,
    comment:
      'Clean packing and generous portions. Norukku Bejjiyo with extra masala and lime tastes just like dining at the kadai.',
  },
  {
    id: 'rev-3',
    customerName: 'Aravindhan M.',
    neighborhood: 'Theradi, Tiruvottiyur',
    orderedDish: 'Prawn Atho Fry & Egg Masala',
    rating: 5,
    comment:
      'Ordered above ₹500 for the whole family and got free delivery right to Theradi. Prawn Atho Fry was piping hot and full of flavour.',
  },
];
