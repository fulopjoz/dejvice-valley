// Berkeley Valley — Student Life State, Economy, Time/Weather & Item Catalog
// Cozy Stardew-meets-UC-Berkeley progression loop: Energy, Vibe, GPA, Credits, Bear Bucks,
// Friendship Hearts, Landmark Discovery, Startup Craft State, Founder Flow Buffs & Persistence.

import {
  createStartupState,
  normalizeStartupState,
  advanceStartupMorning,
  getEnergyDrainMultiplier,
} from './startup.js';

export const SAVE_STORAGE_KEY = 'berkeley_valley_save_v1';

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const WEATHER_LIST = ['sunny', 'fog', 'drizzle', 'golden'];

// 16+ bespoke Berkeley Valley items with pixel icon keys, prices, buffs, and cozy flavor text
export const ITEM_CATALOG = {
  top_dog_frank: {
    id: 'top_dog_frank',
    name: 'Top Dog Garlic Frank',
    shortName: 'Top Dog',
    icon: 'hotdog',
    category: 'food',
    shopId: 'top_dog',
    price: 8,
    consumable: true,
    energy: 25,
    vibe: 38,
    gpa: 0,
    giftPoints: 95,
    description: 'Sizzling Durant Ave classic since 1966. Smells like garlic, toasted bun, and late-night finals solidarity.',
  },
  asha_matcha: {
    id: 'asha_matcha',
    name: 'Asha Matcha Boba',
    shortName: 'Asha Matcha',
    icon: 'matcha_boba',
    category: 'boba',
    shopId: 'asha_tea',
    price: 7,
    consumable: true,
    energy: 30,
    vibe: 25,
    gpa: 0,
    speedBuffSec: 45,
    giftPoints: 110,
    description: 'Whisked Uji matcha with honey boba from University Ave. Grants a breezy Campus Speed Boost!',
  },
  chicha_boba: {
    id: 'chicha_boba',
    name: 'Chicha San Chen Teapresso',
    shortName: 'Chicha Boba',
    icon: 'teapresso_boba',
    category: 'boba',
    shopId: 'chicha_san_chen',
    price: 8,
    consumable: true,
    energy: 35,
    vibe: 30,
    gpa: 0,
    giftPoints: 120,
    description: 'Freshly brewed Dong Ding oolong teapresso right off Sproul Plaza. Worth every minute in line!',
  },
  strada_latte: {
    id: 'strada_latte',
    name: 'Caffe Strada Mocha',
    shortName: 'Strada Mocha',
    icon: 'coffee_latte',
    category: 'coffee',
    shopId: 'caffe_strada',
    price: 6,
    consumable: true,
    energy: 40,
    vibe: 15,
    gpa: 0.02,
    studyBuffSec: 60,
    giftPoints: 95,
    description: 'Velvety espresso & dark cocoa sipped under the ivy pergola. Sharpens Study Focus (+GPA bonus!).',
  },
  sliver_slice: {
    id: 'sliver_slice',
    name: 'Sliver Daily Sourdough + Green Sauce',
    shortName: 'Sliver Slice',
    icon: 'pizza_green',
    category: 'food',
    shopId: 'sliver_downtown',
    price: 6,
    consumable: true,
    energy: 20,
    vibe: 35,
    gpa: 0,
    giftPoints: 100,
    description: 'Today\'s vegetarian sourdough pie drizzled with legendary bright-green jalapeño-cilantro sauce.',
  },
  jupiter_pizza: {
    id: 'jupiter_pizza',
    name: 'Jupiter Wood-Fired Flatbread',
    shortName: 'Jupiter Pie',
    icon: 'woodfire_pizza',
    category: 'food',
    shopId: 'jupiter',
    price: 11,
    consumable: true,
    energy: 25,
    vibe: 40,
    gpa: 0,
    giftPoints: 105,
    description: 'Blistered wood-fired flatbread enjoyed beside the glowing brick fire pits on Shattuck Ave.',
  },
  mezzo_salad: {
    id: 'mezzo_salad',
    name: 'Mezzo Massive Salad + Poppyseed',
    shortName: 'Mezzo Salad',
    icon: 'salad_bowl',
    category: 'food',
    shopId: 'mezzo',
    price: 10,
    consumable: true,
    energy: 30,
    vibe: 30,
    gpa: 0,
    giftPoints: 90,
    description: 'A mountainous Telegraph Ave salad overflowing with crunchy veggies, poppyseed dressing & honey-wheat bread.',
  },
  gypsys_pasta: {
    id: 'gypsys_pasta',
    name: 'Gypsy\'s Godfather Pasta',
    shortName: 'Godfather Pasta',
    icon: 'pasta_bowl',
    category: 'food',
    shopId: 'gypsys',
    price: 11,
    consumable: true,
    energy: 20,
    vibe: 45,
    gpa: 0,
    giftPoints: 105,
    description: 'Steaming creamy garlic-tomato pasta from Asian Ghetto. Guaranteed to cure post-midterm blues.',
  },
  marugame_udon: {
    id: 'marugame_udon',
    name: 'Marugame Nikutama Udon',
    shortName: 'Nikutama Udon',
    icon: 'udon_bowl',
    category: 'food',
    shopId: 'marugame_udon',
    price: 12,
    consumable: true,
    energy: 40,
    vibe: 35,
    gpa: 0,
    giftPoints: 115,
    description: 'Hand-pulled chewy Sanuki udon with savory beef, soft-boiled egg & crispy tempura flakes.',
  },
  heytea_grape: {
    id: 'heytea_grape',
    name: 'HEYTEA Succulent Grape Tea',
    shortName: 'HEYTEA Grape',
    icon: 'grape_tea',
    category: 'boba',
    shopId: 'heytea',
    price: 8,
    consumable: true,
    energy: 25,
    vibe: 30,
    gpa: 0,
    giftPoints: 110,
    description: 'Hand-peeled Kyoho grape slush crowned with velvety salted cheese foam on Shattuck Ave.',
  },
  lavals_pizza: {
    id: 'lavals_pizza',
    name: 'La Val\'s Classic Slice',
    shortName: 'La Val\'s Slice',
    icon: 'pizza_slice',
    category: 'food',
    shopId: 'lavals_pizza',
    price: 6,
    consumable: true,
    energy: 20,
    vibe: 35,
    gpa: 0,
    giftPoints: 95,
    description: 'Old-school Northside pizza from Euclid Ave — feeding hungry Cal engineers since 1951.',
  },
  northside_burrito: {
    id: 'northside_burrito',
    name: 'Northside Breakfast Burrito',
    shortName: 'Northside Burrito',
    icon: 'burrito',
    category: 'food',
    shopId: 'northside_cafe',
    price: 10,
    consumable: true,
    energy: 40,
    vibe: 25,
    gpa: 0,
    giftPoints: 95,
    description: 'Warm, hefty Euclid Ave breakfast burrito packed with fluffy eggs, avocado & crispy hashbrowns.',
  },
  berkeley_bowl_fruit: {
    id: 'berkeley_bowl_fruit',
    name: 'Berkeley Bowl Heirloom Strawberries',
    shortName: 'Heirloom Berries',
    icon: 'strawberries',
    category: 'produce',
    shopId: 'berkeley_bowl',
    price: 9,
    consumable: true,
    energy: 45,
    vibe: 40,
    gpa: 0,
    giftPoints: 150,
    isBelovedGift: true,
    description: 'Sun-ripened organic Harry\'s Berries from Berkeley Bowl Original! Every single Berkeley student adores these.',
  },
  cheese_board_slice: {
    id: 'cheese_board_slice',
    name: 'Cheese Board Collective Pie',
    shortName: 'Cheese Board Pie',
    icon: 'cheese_board',
    category: 'legendary',
    shopId: 'cheese_board',
    price: 12,
    consumable: true,
    energy: 35,
    vibe: 50,
    gpa: 0.03,
    giftPoints: 190,
    isLegendaryGift: true,
    description: 'North Shattuck\'s legendary worker-owned sourdough pizza with live jazz magic baked into every crust!',
  },
  cal_notebook: {
    id: 'cal_notebook',
    name: 'Cal Study Notes',
    shortName: 'Study Notes',
    icon: 'notebook',
    category: 'tool',
    shopId: null,
    price: 0,
    consumable: false,
    isTool: true,
    energy: 0,
    vibe: 0,
    gpa: 0,
    giftPoints: 0,
    description: 'Blue-and-gold spiral notebook filled with CS 61A recursion trees, Econ graphs & Campanile doodles.',
  },
  scooter_pass: {
    id: 'scooter_pass',
    name: 'Campus Scooter',
    shortName: 'Scooter [B]',
    icon: 'scooter',
    category: 'tool',
    shopId: null,
    price: 0,
    consumable: false,
    isTool: true,
    energy: 0,
    vibe: 0,
    gpa: 0,
    giftPoints: 0,
    description: 'Press [B] anytime to cycle your Dejvice mobility: Walk, Scooter, Bike, Pogo, Glider & Web-Swing!',
  },
  // ---- Mega-Expansion: 19 Authentic New Berkeley Shops & Culture Items ----
  freehouse_pretzel: {
    id: 'freehouse_pretzel',
    name: 'Freehouse Garlic Pretzel & Beer Cheese',
    shortName: 'Freehouse Pretzel',
    icon: 'pretzel',
    category: 'food',
    shopId: 'freehouse',
    price: 9,
    consumable: true,
    energy: 36,
    vibe: 44,
    gpa: 0,
    giftPoints: 120,
    description: 'Warm giant Bavarian pretzel with house cheddar pub dip from The Freehouse on College & Bancroft!',
  },
  freehouse_float: {
    id: 'freehouse_float',
    name: 'Freehouse Craft Root-Beer Float',
    shortName: 'Root-Beer Float',
    icon: 'teapresso_boba',
    category: 'boba',
    shopId: 'freehouse',
    price: 7,
    consumable: true,
    energy: 28,
    vibe: 40,
    gpa: 0,
    speedBuffSec: 40,
    giftPoints: 110,
    description: 'Frothy craft root beer crowned with vanilla bean ice cream on The Freehouse\'s string-lit Tudor patio!',
  },
  chez_panisse_tart: {
    id: 'chez_panisse_tart',
    name: 'Chez Panisse Heirloom Fig Tart',
    shortName: 'Fig Tart',
    icon: 'cheese_board',
    category: 'legendary',
    shopId: 'chez_panisse',
    price: 15,
    consumable: true,
    energy: 38,
    vibe: 52,
    gpa: 0.03,
    giftPoints: 185,
    isBelovedGift: true,
    description: 'Seasonal California-cuisine masterpiece from Alice Waters\' iconic redwood North Shattuck landmark!',
  },
  cha_thai_milk_tea: {
    id: 'cha_thai_milk_tea',
    name: 'Cha Thai Cult Milk Tea',
    shortName: 'Cha Thai Tea',
    icon: 'teapresso_boba',
    category: 'boba',
    shopId: 'cha_thai_tea',
    price: 7,
    consumable: true,
    energy: 34,
    vibe: 32,
    gpa: 0,
    speedBuffSec: 45,
    giftPoints: 115,
    description: 'Rich spiced North Shattuck Thai iced tea with velvety cream top — fuels an entire uphill sprint!',
  },
  imm_thai_pad_see_ew: {
    id: 'imm_thai_pad_see_ew',
    name: 'Imm Thai Pad See Ew',
    shortName: 'Imm Pad See Ew',
    icon: 'pasta_bowl',
    category: 'food',
    shopId: 'imm_thai',
    price: 12,
    consumable: true,
    energy: 42,
    vibe: 36,
    gpa: 0,
    giftPoints: 110,
    description: 'Smoky wok-charred wide rice noodles with Chinese broccoli right beside Asha on University Ave!',
  },
  teaspoon_boba: {
    id: 'teaspoon_boba',
    name: 'Teaspoon Grasshopper Boba',
    shortName: 'Teaspoon Boba',
    icon: 'matcha_boba',
    category: 'boba',
    shopId: 'teaspoon',
    price: 7,
    consumable: true,
    energy: 30,
    vibe: 28,
    gpa: 0,
    speedBuffSec: 35,
    giftPoints: 105,
    description: 'Bright, handcrafted University Ave matcha-jasmine milk tea with chewy honey boba!',
  },
  ippudo_ramen: {
    id: 'ippudo_ramen',
    name: 'Ippudo Shiromaru Tonkotsu',
    shortName: 'Ippudo Ramen',
    icon: 'ramen',
    category: 'food',
    shopId: 'ippudo',
    price: 14,
    consumable: true,
    energy: 46,
    vibe: 42,
    gpa: 0,
    giftPoints: 125,
    description: 'Silky 18-hour Hakata tonkotsu ramen with tender chashu & soft egg off Shattuck Ave!',
  },
  toss_noodle_bowl: {
    id: 'toss_noodle_bowl',
    name: 'Toss Spicy Peanut Noodle Bowl',
    shortName: 'Toss Noodles',
    icon: 'udon_bowl',
    category: 'food',
    shopId: 'toss_noodle',
    price: 11,
    consumable: true,
    energy: 38,
    vibe: 30,
    gpa: 0,
    giftPoints: 95,
    description: 'Custom-tossed Downtown wok noodles dripping in savory garlic-peanut sauce!',
  },
  ibs_cheesesteak: {
    id: 'ibs_cheesesteak',
    name: "IB's Philly Cheesesteak + Tiger Sauce",
    shortName: "IB's Steak",
    icon: 'cheesesteak',
    category: 'food',
    shopId: 'ibs_cheesesteaks',
    price: 11,
    consumable: true,
    energy: 44,
    vibe: 38,
    gpa: 0,
    giftPoints: 110,
    description: 'Sizzling Durant Ave late-night legend smothered in melted provolone & secret Tiger Sauce!',
  },
  artichoke_slice: {
    id: 'artichoke_slice',
    name: 'Artichoke Basille Cream Slice',
    shortName: 'Artichoke Slice',
    icon: 'pizza_slice',
    category: 'food',
    shopId: 'artichoke_pizza',
    price: 8,
    consumable: true,
    energy: 36,
    vibe: 38,
    gpa: 0,
    giftPoints: 105,
    description: 'Massive NYC-style creamy spinach-artichoke slice from Durant Ave — practically a whole meal!',
  },
  coffee_1951_latte: {
    id: 'coffee_1951_latte',
    name: '1951 Specialty Cortado',
    shortName: '1951 Coffee',
    icon: 'coffee_latte',
    category: 'coffee',
    shopId: 'coffee_1951',
    price: 6,
    consumable: true,
    energy: 42,
    vibe: 26,
    gpa: 0.02,
    studyBuffSec: 65,
    giftPoints: 110,
    description: 'Crafted with heart on Channing Way by Berkeley\'s beloved refugee-training specialty coffee house!',
  },
  yifang_fruit_tea: {
    id: 'yifang_fruit_tea',
    name: 'Yifang Taiwan Fruit Tea',
    shortName: 'Yifang Tea',
    icon: 'grape_tea',
    category: 'boba',
    shopId: 'yifang_tea',
    price: 8,
    consumable: true,
    energy: 30,
    vibe: 34,
    gpa: 0,
    speedBuffSec: 40,
    giftPoints: 110,
    description: 'Fresh pineapple, apple & passionfruit mountain tea from Bancroft Way!',
  },
  dyar_shawarma: {
    id: 'dyar_shawarma',
    name: "D'Yar Chicken Shawarma Wrap",
    shortName: "D'Yar Wrap",
    icon: 'gyro',
    category: 'food',
    shopId: 'dyar_med',
    price: 10,
    consumable: true,
    energy: 40,
    vibe: 32,
    gpa: 0,
    giftPoints: 100,
    description: 'Warm toasted Durant Ave shawarma wrap packed with roasted chicken, garlic toum & pickled turnips!',
  },
  cal_gyro_plate: {
    id: 'cal_gyro_plate',
    name: 'Cal Gyro Chicken & Rice Plate',
    shortName: 'Cal Gyro',
    icon: 'gyro',
    category: 'food',
    shopId: 'cal_gyro',
    price: 10,
    consumable: true,
    energy: 44,
    vibe: 34,
    gpa: 0,
    giftPoints: 105,
    description: 'Late-night Durant staple loaded with saffron rice, spiced chicken, white sauce & hot red drizzle!',
  },
  bears_ramen_bowl: {
    id: 'bears_ramen_bowl',
    name: "Bear's Black Garlic Ramen",
    shortName: "Bear's Ramen",
    icon: 'ramen',
    category: 'food',
    shopId: 'bears_ramen',
    price: 12,
    consumable: true,
    energy: 42,
    vibe: 36,
    gpa: 0,
    giftPoints: 110,
    description: 'Cozy Durant Ave student favorite with rich roasted black garlic oil & chewy noodles!',
  },
  bansho_ramen_bowl: {
    id: 'bansho_ramen_bowl',
    name: 'BanSho Spicy Miso Ramen',
    shortName: 'BanSho Ramen',
    icon: 'ramen',
    category: 'food',
    shopId: 'bansho_ramen',
    price: 12,
    consumable: true,
    energy: 40,
    vibe: 36,
    gpa: 0,
    giftPoints: 110,
    description: 'Savory Telegraph Ave spicy miso ramen topped with seared pork belly & bamboo shoots!',
  },
  blondies_slice: {
    id: 'blondies_slice',
    name: "Blondie's Telegraph Slice",
    shortName: "Blondie's",
    icon: 'pizza_slice',
    category: 'food',
    shopId: 'blondies_pizza',
    price: 6,
    consumable: true,
    energy: 26,
    vibe: 34,
    gpa: 0,
    giftPoints: 95,
    description: 'Generations-old Telegraph Ave walk-up pepperoni & cheese slice with crispy golden crust!',
  },
  stuffed_inn_sando: {
    id: 'stuffed_inn_sando',
    name: 'Stuffed Inn Euclid Deli Sando',
    shortName: 'Stuffed Inn',
    icon: 'salad_bowl',
    category: 'food',
    shopId: 'stuffed_inn',
    price: 9,
    consumable: true,
    energy: 38,
    vibe: 28,
    gpa: 0,
    giftPoints: 95,
    description: 'Towering Northside Dutch-crunch deli sandwich fueling Soda & Cory engineers between labs!',
  },
  abes_breakfast: {
    id: 'abes_breakfast',
    name: "Abe's Cozy Pancake & Coffee",
    shortName: "Abe's Combo",
    icon: 'coffee_latte',
    category: 'coffee',
    shopId: 'abes_cafe',
    price: 9,
    consumable: true,
    energy: 42,
    vibe: 32,
    gpa: 0.01,
    studyBuffSec: 50,
    giftPoints: 100,
    description: 'Sunny Euclid Ave buttermilk pancakes and fresh drip coffee for bright Northside mornings!',
  },
  menza_studentsky_obed: {
    id: 'menza_studentsky_obed',
    name: 'Klasický oběd',
    nameKey: 'item.menza_studentsky_obed.name',
    shortName: 'Oběd',
    shortNameKey: 'item.menza_studentsky_obed.shortName',
    icon: 'pasta_bowl',
    category: 'food',
    shopId: 'menza_studentsky_dum',
    price: 55,
    consumable: true,
    energy: 32,
    vibe: 26,
    gpa: 0,
    giftPoints: 75,
    description: 'Řízky, brambory a zelí z Studentské menzy — rychlý oběd, který drží do třetí hodiny odpoledne.',
    descriptionKey: 'item.menza_studentsky_obed.description',
  },
  menza_studentsky_soup: {
    id: 'menza_studentsky_soup',
    name: 'Tomatová polévka',
    nameKey: 'item.menza_studentsky_soup.name',
    shortName: 'Polévka',
    shortNameKey: 'item.menza_studentsky_soup.shortName',
    icon: 'salad_bowl',
    category: 'food',
    shopId: 'menza_studentsky_dum',
    price: 30,
    consumable: true,
    energy: 16,
    vibe: 22,
    gpa: 0,
    giftPoints: 60,
    description: 'Tomatová polévka z Studentské menzy — krémová a sytá od první lžičky.',
    descriptionKey: 'item.menza_studentsky_soup.description',
  },
  menza_studentsky_schnitzel: {
    id: 'menza_studentsky_schnitzel',
    name: 'Kuřecí řízky',
    nameKey: 'item.menza_studentsky_schnitzel.name',
    shortName: 'Řízky',
    shortNameKey: 'item.menza_studentsky_schnitzel.shortName',
    icon: 'pasta_bowl',
    category: 'food',
    shopId: 'menza_studentsky_dum',
    price: 70,
    consumable: true,
    energy: 38,
    vibe: 30,
    gpa: 0,
    giftPoints: 90,
    description: 'Kuřecí řízky s omáčkou z Studentské menzy — oběd pro studenty, kdo se nechtějí rozptylovat od studia.',
    descriptionKey: 'item.menza_studentsky_schnitzel.description',
  },
  menza_technicka_obed: {
    id: 'menza_technicka_obed',
    name: 'Oběd z dílny',
    nameKey: 'item.menza_technicka_obed.name',
    shortName: 'Dílný oběd',
    shortNameKey: 'item.menza_technicka_obed.shortName',
    icon: 'pasta_bowl',
    category: 'food',
    shopId: 'technicka_menza',
    price: 80,
    consumable: true,
    energy: 40,
    vibe: 28,
    gpa: 0.02,
    giftPoints: 85,
    description: 'Maso, brambory a zelí z Technické menzy — oběd pro lidi, kteří stavějí, nepočítají.',
    descriptionKey: 'item.menza_technicka_obed.description',
  },
  menza_technicka_soup: {
    id: 'menza_technicka_soup',
    name: 'Technická polévka',
    nameKey: 'item.menza_technicka_soup.name',
    shortName: 'Tech. polévka',
    shortNameKey: 'item.menza_technicka_soup.shortName',
    icon: 'salad_bowl',
    category: 'food',
    shopId: 'technicka_menza',
    price: 40,
    consumable: true,
    energy: 18,
    vibe: 20,
    gpa: 0.01,
    giftPoints: 55,
    description: 'Technická polévka z Technické menzy — hustá a sytá pro lidi, kteří zůstávají do pozdních hodin.',
    descriptionKey: 'item.menza_technicka_soup.description',
  },
  hotel_international_lobby_latte: {
    id: 'hotel_international_lobby_latte',
    name: 'Lobby latte',
    nameKey: 'item.hotel_international_lobby_latte.name',
    shortName: 'Lobby latte',
    shortNameKey: 'item.hotel_international_lobby_latte.shortName',
    icon: 'coffee_latte',
    category: 'coffee',
    shopId: 'hotel_international',
    price: 45,
    consumable: true,
    energy: 22,
    vibe: 20,
    gpa: 0,
    giftPoints: 70,
    description: 'Káva z lobby Hotel International — nalévá se tak, jak se nalévala dřív.',
    descriptionKey: 'item.hotel_international_lobby_latte.description',
  },
  hotel_international_croissant: {
    id: 'hotel_international_croissant',
    name: 'Croissant v loby',
    nameKey: 'item.hotel_international_croissant.name',
    shortName: 'Croissant',
    shortNameKey: 'item.hotel_international_croissant.shortName',
    icon: 'hotdog',
    category: 'food',
    shopId: 'hotel_international',
    price: 60,
    consumable: true,
    energy: 24,
    vibe: 26,
    gpa: 0,
    giftPoints: 80,
    description: 'Croissant z lobby Hotel International — křupavý a zlatý na pozadí šedesátkového interiéru.',
    descriptionKey: 'item.hotel_international_croissant.description',
  },
  hotel_international_tea: {
    id: 'hotel_international_tea',
    name: 'Královský čaj',
    nameKey: 'item.hotel_international_tea.name',
    shortName: 'Čaj',
    shortNameKey: 'item.hotel_international_tea.shortName',
    icon: 'coffee_latte',
    category: 'coffee',
    shopId: 'hotel_international',
    price: 40,
    consumable: true,
    energy: 14,
    vibe: 30,
    gpa: 0.01,
    giftPoints: 65,
    description: 'Odpolední čaj z lobby Hotel International — šedesátá klasika, která si uchovala svůj půvab.',
    descriptionKey: 'item.hotel_international_tea.description',
  },
  // --- T7: Dejvice food-venue items (partner shops) ---
  bistro_muvs_lunch: {
    id: 'bistro_muvs_lunch',
    name: 'MÚVS oběd',
    nameKey: 'item.bistro_muvs_lunch.name',
    shortName: 'MÚVS oběd',
    shortNameKey: 'item.bistro_muvs_lunch.shortName',
    icon: 'pasta_bowl',
    category: 'food',
    shopId: 'bistro_muvs',
    price: 40,
    consumable: true,
    energy: 30,
    vibe: 24,
    gpa: 0.01,
    giftPoints: 75,
    description: 'Oběd v MÚVS — kuře, brambory a salát. Rychlá zastávka pro badatele, kteří studují víc než jedí.',
    descriptionKey: 'item.bistro_muvs_lunch.description',
  },
  bistro_muvs_coffee: {
    id: 'bistro_muvs_coffee',
    name: 'MÚVS ranní káva',
    nameKey: 'item.bistro_muvs_coffee.name',
    shortName: 'MÚVS káva',
    shortNameKey: 'item.bistro_muvs_coffee.shortName',
    icon: 'coffee_latte',
    category: 'coffee',
    shopId: 'bistro_muvs',
    price: 25,
    consumable: true,
    energy: 22,
    vibe: 18,
    gpa: 0,
    giftPoints: 60,
    description: 'Káva z MÚVS — ranní start pro badatele, kteří potřebují novou energii na celé odpoledne.',
    descriptionKey: 'item.bistro_muvs_coffee.description',
  },
  cafe_prostoru_latte: {
    id: 'cafe_prostoru_latte',
    name: 'Prostoru_ latte',
    nameKey: 'item.cafe_prostoru_latte.name',
    shortName: 'Latte',
    shortNameKey: 'item.cafe_prostoru_latte.shortName',
    icon: 'coffee_latte',
    category: 'coffee',
    shopId: 'cafe_prostoru',
    price: 40,
    consumable: true,
    energy: 24,
    vibe: 28,
    gpa: 0,
    giftPoints: 70,
    description: 'Latte z Café Prostoru_ pod výlohou — káva pro studenty Technické čtvrti, kteří chtějí mít radost.',
    descriptionKey: 'item.cafe_prostoru_latte.description',
  },
  cafe_prostoru_cake: {
    id: 'cafe_prostoru_cake',
    name: 'Prostoru_ koláč',
    nameKey: 'item.cafe_prostoru_cake.name',
    shortName: 'Koláč',
    shortNameKey: 'item.cafe_prostoru_cake.shortName',
    icon: 'pretzel',
    category: 'food',
    shopId: 'cafe_prostoru',
    price: 32,
    consumable: true,
    energy: 14,
    vibe: 26,
    gpa: 0,
    giftPoints: 65,
    description: 'Koláč z Café Prostoru_ — lehký koláč se smetanou, který vás dostane dál do odpoledne.',
    descriptionKey: 'item.cafe_prostoru_cake.description',
  },
  letensky_zamecek_terrace: {
    id: 'letensky_zamecek_terrace',
    name: 'Letenská terasa',
    nameKey: 'item.letensky_zamecek_terrace.name',
    shortName: 'Terasa',
    shortNameKey: 'item.letensky_zamecek_terrace.shortName',
    icon: 'pasta_bowl',
    category: 'food',
    shopId: 'letensky_zamecek',
    price: 55,
    consumable: true,
    energy: 36,
    vibe: 34,
    gpa: 0.02,
    giftPoints: 90,
    description: 'Polední talíř z Letenského zámečku — sytý sendvič a salát na terase nad Letnou.',
    descriptionKey: 'item.letensky_zamecek_terrace.description',
  },
  letensky_zamecek_tea: {
    id: 'letensky_zamecek_tea',
    name: 'Letenský čaj',
    nameKey: 'item.letensky_zamecek_tea.name',
    shortName: 'Čaj',
    shortNameKey: 'item.letensky_zamecek_tea.shortName',
    icon: 'coffee_latte',
    category: 'coffee',
    shopId: 'letensky_zamecek',
    price: 35,
    consumable: true,
    energy: 16,
    vibe: 28,
    gpa: 0,
    giftPoints: 65,
    description: 'Letenský čaj z Letenského zámečku — čistý čaj z květin, který voní teplem slunce.',
    descriptionKey: 'item.letensky_zamecek_tea.description',
  },
  slechtovka_chicken: {
    id: 'slechtovka_chicken',
    name: 'Šlechtovka kuře',
    nameKey: 'item.slechtovka_chicken.name',
    shortName: 'Kuře',
    shortNameKey: 'item.slechtovka_chicken.shortName',
    icon: 'ramen',
    category: 'food',
    shopId: 'slechtovka',
    price: 48,
    consumable: true,
    energy: 34,
    vibe: 28,
    gpa: 0.02,
    giftPoints: 82,
    description: 'Kuře s omáčkou ze Šlechtové restaurace — polední oběd pod kaštany na Letné.',
    descriptionKey: 'item.slechtovka_chicken.description',
  },
  slechtovka_cake: {
    id: 'slechtovka_cake',
    name: 'Dort kaštanový',
    nameKey: 'item.slechtovka_cake.name',
    shortName: 'Dort',
    shortNameKey: 'item.slechtovka_cake.shortName',
    icon: 'pretzel',
    category: 'food',
    shopId: 'slechtovka',
    price: 45,
    consumable: true,
    energy: 16,
    vibe: 32,
    gpa: 0,
    giftPoints: 85,
    description: 'Dort ze Šlechtové restaurace — husté těsto se smetanou, které pomůže projít semestrem.',
    descriptionKey: 'item.slechtovka_cake.description',
  },
  vozovna_stromovka_lunch: {
    id: 'vozovna_stromovka_lunch',
    name: 'Vozovna oběd',
    nameKey: 'item.vozovna_stromovka_lunch.name',
    shortName: 'Pick-up',
    shortNameKey: 'item.vozovna_stromovka_lunch.shortName',
    icon: 'pasta_bowl',
    category: 'food',
    shopId: 'vozovna_stromovka',
    price: 45,
    consumable: true,
    energy: 34,
    vibe: 30,
    gpa: 0.02,
    giftPoints: 88,
    description: 'Oběd z bývalé vozovny na Stromovce — sytý talíř pro první den v letním semestru.',
    descriptionKey: 'item.vozovna_stromovka_lunch.description',
  },
  vozovna_stromovka_cocoa: {
    id: 'vozovna_stromovka_cocoa',
    name: 'Vozovna kakao',
    nameKey: 'item.vozovna_stromovka_cocoa.name',
    shortName: 'Kaka',
    shortNameKey: 'item.vozovna_stromovka_cocoa.shortName',
    icon: 'coffee_latte',
    category: 'coffee',
    shopId: 'vozovna_stromovka',
    price: 30,
    consumable: true,
    energy: 18,
    vibe: 26,
    gpa: 0,
    giftPoints: 68,
    description: 'Kaka z bývalé vozovny — teplé, z rodiny stařeších kuchařů. Sdílí z dětství.',
    descriptionKey: 'item.vozovna_stromovka_cocoa.description',
  },
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function makeFreshTodayStats(day = 1) {
  return {
    day,
    creditsEarned: 0,
    gpaDelta: 0,
    bucksEarned: 0,
    bucksSpent: 0,
    newFriends: 0,
    landmarksFound: 0,
    classesAttended: 0,
    studySessions: 0,
    itemsConsumed: 0,
    boarHighFives: 0,
  };
}

export function createGameState(options = {}) {
  const mode = options.mode === 'free' ? 'free' : 'story';
  const playerName = (typeof options.playerName === 'string' && options.playerName.trim())
    ? options.playerName.trim().slice(0, 24)
    : 'Student';
  const major = options.major || 'hybrid';
  const startupName = options.startupName || 'Dejvice Labs';

  const hotbar = Array(9).fill(null);
  hotbar[0] = { itemId: 'cal_notebook', qty: 1 };
  hotbar[1] = { itemId: 'scooter_pass', qty: 1 };

  return {
    version: 2,
    mode, // 'story' | 'free'
    playerName,
    avatarPreset: Number.isFinite(options.avatarPreset) ? options.avatarPreset : 0,

    // Pure Startup Craft & "Od skládacího stolu na Kulaťáku na pódium CIIRC" Storyline State
    startup: createStartupState(major, startupName),

    // Active Founder Flow Buff from iconic Berkeley foods/boba/coffee
    // null | { name, icon, qualityBonus, speedBonus, expiresAt }
    founderBuff: null,

    // Active Campus Event ('finals_week' | 'big_game' | null)
    activeEvent: null,

    // Stardew Calendar & Clock (Day 1 Fall Semester, 09:30 AM bright golden morning!)
    season: 'Fall',
    day: 1,
    timeMinutes: 9 * 60 + 30, // 570 = 9:30 AM
    timeScale: 2.2,           // ~2.2 in-game minutes per real second (~6.5 min full cozy day cycle)
    clockPaused: false,
    lastChimedHour: 9,

    // Bay Area Weather: 'sunny' | 'fog' | 'drizzle' | 'golden'
    weather: 'sunny',

    // Student Life Meters
    energy: 92,
    maxEnergy: 100,
    vibe: 84,
    maxVibe: 100,
    gpa: 3.20,
    credits: 0,
    graduationCredits: 120,
    bucks: 45,
    spirit: 0,

    // Berkeley Lore Flags
    ucSealCursed: false,
    fourOhBlessed: false,
    graduated: false,
    graduationReady: false,

    // Inventory & Tools
    hotbar,
    selectedSlot: 0,
    backpack: [], // Overflow items if 9 hotbar slots are full

    // Active temporary buffs (in real seconds)
    buffs: {
      speedTimer: 0,
      studyTimer: 0,
    },

    // Exploration, Social & Counters
    discoveredLandmarks: [],
    friendship: {},          // npcId -> 0..500 (100 pts per heart, max 5 hearts)
    talkedNpcs: [],
    giftedToday: {},         // npcId -> count gifted today
    foodsEaten: [],
    favoriteFood: 'Top Dog Garlic Frank',
    favoriteHangout: 'Kulaťák náměstí',
    visitCounts: {},         // landmarkId -> visit count

    // Gameplay Milestone Counters
    classesAttended: 0,
    studySessions: 0,
    boarHighFives: 0,
    tagWins: 0,
    transitTrips: 0,
    giftsGiven: 0,
    sproulTablesVisited: 0,
    hasBerkeleyBowlGroceries: false,

    // Quest Journal State (populated by initQuests in quests.js)
    quests: {},
    pinnedQuestId: null,

    // End-of-day Stardew Sleep Summary tracker
    todayStats: makeFreshTodayStats(1),
    startTime: Date.now(),
  };
}

export function hasSavedGame() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return Boolean(window.localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function saveGameState(state) {
  if (!state) return false;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const serializable = {
      ...state,
      discoveredLandmarks: Array.isArray(state.discoveredLandmarks)
        ? [...new Set(state.discoveredLandmarks)]
        : Array.from(state.discoveredLandmarks || []),
      talkedNpcs: Array.isArray(state.talkedNpcs)
        ? [...new Set(state.talkedNpcs)]
        : Array.from(state.talkedNpcs || []),
    };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(serializable));
    return true;
  } catch {
    return false;
  }
}

export const LANGUAGE_STORAGE_KEY = 'dejvice_valley_lang_v1';

export function loadStoredLanguage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (raw === 'cs' || raw === 'en') return raw;
    return null;
  } catch {
    return null;
  }
}

export function saveStoredLanguage(lang) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const norm = lang === 'en' ? 'en' : 'cs';
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, norm);
    return true;
  } catch {
    return false;
  }
}

export function loadGameState() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    const base = createGameState({
      mode: parsed.mode,
      playerName: parsed.playerName,
      avatarPreset: parsed.avatarPreset,
      major: parsed.startup?.major || parsed.major || 'hybrid',
      startupName: parsed.startup?.startupName || parsed.startupName || 'Dejvice Labs',
    });

    // Legacy save migration FIRST — old `oskiHighFives` fields must be mapped
    // to the renamed `boarHighFives` BEFORE the base defaults from
    // createGameState are allowed to make the null guards dead.
    // (Kimi falsification: seed with oskiHighFives -> load -> count must survive.)
    const legacyBoarHighFives = Number.isFinite(Number(parsed.oskiHighFives)) ? Math.max(0, Math.floor(Number(parsed.oskiHighFives))) : null;
    const legacyTodayBoarHighFives = Number.isFinite(Number(parsed.todayStats?.oskiHighFives)) ? Math.max(0, Math.floor(Number(parsed.todayStats.oskiHighFives))) : null;

    const merged = {
      ...base,
      ...parsed,
      startup: normalizeStartupState(
        parsed.startup,
        parsed.major || 'hybrid',
        parsed.startupName || 'Dejvice Labs'
      ),
      founderBuff: (parsed.founderBuff && (!parsed.founderBuff.expiresAt || parsed.founderBuff.expiresAt > Date.now()))
        ? { ...parsed.founderBuff }
        : null,
      buffs: { ...base.buffs, ...(parsed.buffs || {}) },
      todayStats: { ...base.todayStats, ...(parsed.todayStats || {}) },
      friendship: { ...(parsed.friendship || {}) },
      giftedToday: { ...(parsed.giftedToday || {}) },
      visitCounts: { ...(parsed.visitCounts || {}) },
      quests: { ...(parsed.quests || {}) },
      discoveredLandmarks: Array.isArray(parsed.discoveredLandmarks) ? parsed.discoveredLandmarks : [],
      talkedNpcs: Array.isArray(parsed.talkedNpcs) ? parsed.talkedNpcs : [],
      foodsEaten: Array.isArray(parsed.foodsEaten) ? parsed.foodsEaten : [],
      backpack: Array.isArray(parsed.backpack) ? parsed.backpack : [],
    };

    // Old saves carried oskiHighFives — map the legacy values onto the renamed
    // field only when the save carries no live boarHighFives of its own
    // (defaults from createGameState make null guards dead — map explicitly).
    if (parsed.boarHighFives == null && legacyBoarHighFives != null) {
      merged.boarHighFives = legacyBoarHighFives;
    }
    if (parsed.todayStats?.boarHighFives == null && legacyTodayBoarHighFives != null) {
      merged.todayStats = { ...merged.todayStats, boarHighFives: legacyTodayBoarHighFives };
    }
    if (merged.boarHighFives == null) merged.boarHighFives = 0;

    // Normalize hotbar to 9 valid slots
    const hotbar = Array(9).fill(null);
    if (Array.isArray(parsed.hotbar)) {
      for (let i = 0; i < 9; i++) {
        const slot = parsed.hotbar[i];
        if (slot && slot.itemId && ITEM_CATALOG[slot.itemId] && slot.qty > 0) {
          hotbar[i] = { itemId: slot.itemId, qty: Math.floor(slot.qty) };
        }
      }
    }
    // Always preserve starter tools if missing
    if (!hotbar.some((s) => s && s.itemId === 'cal_notebook')) {
      const idx = hotbar.findIndex((s) => s === null);
      if (idx >= 0) hotbar[idx] = { itemId: 'cal_notebook', qty: 1 };
    }
    if (!hotbar.some((s) => s && s.itemId === 'scooter_pass')) {
      const idx = hotbar.findIndex((s) => s === null);
      if (idx >= 0) hotbar[idx] = { itemId: 'scooter_pass', qty: 1 };
    }
    merged.hotbar = hotbar;
    merged.selectedSlot = clamp(Number(merged.selectedSlot) || 0, 0, 8);
    merged.energy = clamp(Number(merged.energy) || 90, 0, 100);
    merged.vibe = clamp(Number(merged.vibe) || 80, 0, 100);
    merged.gpa = clamp(Number(merged.gpa) || 3.2, 0, 4.0);
    merged.credits = clamp(Number(merged.credits) || 0, 0, 120);
    merged.bucks = Math.max(0, Math.round(Number(merged.bucks) || 0));

    return merged;
  } catch {
    return null;
  }
}

export function getTimeOfDayInfo(state) {
  const rawMinutes = Number(state?.timeMinutes);
  const minsTotal = Number.isFinite(rawMinutes) ? rawMinutes : 570;
  const wrapped = ((minsTotal % 1440) + 1440) % 1440;
  const hour24 = Math.floor(wrapped / 60);
  const minute = Math.floor(wrapped % 60);
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const ampm = hour24 >= 12 ? 'PM' : 'AM';
  const formatted = `${hour12}:${String(minute).padStart(2, '0')} ${ampm}`;
  // Stardew-style 10-minute rounded display option alongside exact minute
  const roundedMin = Math.floor(minute / 10) * 10;
  const formattedStardew = `${hour12}:${String(roundedMin).padStart(2, '0')} ${ampm}`;

  const day = Math.max(1, Math.floor(Number(state?.day) || 1));
  const season = state?.season || 'Fall';
  const weekday = WEEKDAYS[(day - 1) % WEEKDAYS.length];

  // Phase classification:
  // Morning: 06:00 - 10:30 (360..630)
  // Day:     10:30 - 17:30 (630..1050)
  // Golden:  17:30 - 19:30 (1050..1170)
  // Night:   19:30 - 06:00 (1170..1440 or 0..360)
  let phase = 'day';
  if (wrapped >= 360 && wrapped < 630) {
    phase = 'morning';
  } else if (wrapped >= 630 && wrapped < 1050) {
    phase = 'day';
  } else if (wrapped >= 1050 && wrapped < 1170) {
    phase = 'golden';
  } else {
    phase = 'night';
  }

  // Smooth lighting interpolation factors for renderer.js
  // goldenFactor peaks at 18:30 (1110 min), spanning 17:00 (1020) -> 20:00 (1200)
  let goldenFactor = 0;
  if (wrapped >= 1020 && wrapped <= 1200) {
    const t = (wrapped - 1020) / 180;
    goldenFactor = Math.sin(t * Math.PI);
  } else if (state?.weather === 'golden') {
    goldenFactor = 0.72;
  }

  // nightFactor: 0 during bright day, smoothly ramps from 17:30 -> 20:30 (1050..1230),
  // full 1.0 during night, gently fades from 05:30 -> 07:30 (330..450)
  let nightFactor = 0;
  if (wrapped >= 1230 || wrapped < 330) {
    nightFactor = 1.0;
  } else if (wrapped >= 1050 && wrapped < 1230) {
    const t = (wrapped - 1050) / 180;
    nightFactor = t * t * (3 - 2 * t); // smoothstep
  } else if (wrapped >= 330 && wrapped < 450) {
    const t = 1 - (wrapped - 330) / 120;
    nightFactor = t * t * (3 - 2 * t);
  }

  const timeFloat = wrapped / 60;

  return {
    timeMinutes: minsTotal,
    wrappedMinutes: wrapped,
    timeFloat,
    hour24,
    hour12,
    minute,
    ampm,
    formatted,
    formattedStardew,
    day,
    season,
    weekday,
    phase,
    goldenFactor: Number(goldenFactor.toFixed(3)),
    nightFactor: Number(nightFactor.toFixed(3)),
    isNight: phase === 'night',
    isGoldenHour: phase === 'golden' || state?.weather === 'golden',
    weather: state?.weather || 'sunny',
  };
}

export function advanceClock(state, dt) {
  if (!state) return { hourChanged: false, newHour: 9, passedOut: false, timeInfo: getTimeOfDayInfo({}) };

  const stepSec = clamp(Number(dt) || 0, 0, 0.25);

  // Tick temporary food/coffee buffs smoothly
  if (state.buffs) {
    if (state.buffs.speedTimer > 0) state.buffs.speedTimer = Math.max(0, state.buffs.speedTimer - stepSec);
    if (state.buffs.studyTimer > 0) state.buffs.studyTimer = Math.max(0, state.buffs.studyTimer - stepSec);
  }
  if (state.founderBuff && state.founderBuff.expiresAt && Date.now() >= state.founderBuff.expiresAt) {
    state.founderBuff = null;
  }

  // Gentle cozy meter tick (never punishing! Reduced 30% with Night-Owl Stamina skill!)
  if (state.mode === 'free') {
    state.energy = clamp(state.energy + stepSec * 0.45, 0, state.maxEnergy || 100);
    state.vibe = clamp(state.vibe + stepSec * 0.25, 0, state.maxVibe || 100);
  } else if (!state.clockPaused) {
    const drainMult = getEnergyDrainMultiplier(state);
    state.energy = clamp(state.energy - stepSec * 0.06 * drainMult, 5, state.maxEnergy || 100);
    state.vibe = clamp(state.vibe - stepSec * 0.05, 10, state.maxVibe || 100);
  }

  if (state.clockPaused) {
    return { hourChanged: false, newHour: Math.floor((state.timeMinutes % 1440) / 60), passedOut: false, timeInfo: getTimeOfDayInfo(state) };
  }

  const prevHour = Math.floor(((state.timeMinutes % 1440) + 1440) % 1440 / 60);
  const scale = Number.isFinite(state.timeScale) ? state.timeScale : 2.2;
  state.timeMinutes += stepSec * scale;

  const newHour = Math.floor(((state.timeMinutes % 1440) + 1440) % 1440 / 60);
  let hourChanged = false;
  if (newHour !== prevHour && newHour !== state.lastChimedHour) {
    state.lastChimedHour = newHour;
    hourChanged = true;
  }

  // 2:00 AM (26:00 = 1560 minutes) gentle Stardew late-night bedtime trigger
  const passedOut = state.timeMinutes >= 26 * 60;

  return {
    hourChanged,
    newHour,
    passedOut,
    timeInfo: getTimeOfDayInfo(state),
  };
}

export function addItem(state, itemId, qty = 1) {
  if (!state || !itemId || !ITEM_CATALOG[itemId]) {
    return { added: false, slotIndex: -1, item: null, reason: 'Unknown item' };
  }
  const amount = Math.max(1, Math.floor(Number(qty) || 1));
  const item = ITEM_CATALOG[itemId];

  if (!Array.isArray(state.hotbar)) {
    state.hotbar = Array(9).fill(null);
  }

  // Stack into existing hotbar slot if present
  const existingIdx = state.hotbar.findIndex((slot) => slot && slot.itemId === itemId);
  if (existingIdx !== -1) {
    state.hotbar[existingIdx].qty = Math.min(99, state.hotbar[existingIdx].qty + amount);
    return { added: true, slotIndex: existingIdx, item };
  }

  // Place into first empty hotbar slot
  const emptyIdx = state.hotbar.findIndex((slot) => slot === null);
  if (emptyIdx !== -1) {
    state.hotbar[emptyIdx] = { itemId, qty: Math.min(99, amount) };
    return { added: true, slotIndex: emptyIdx, item };
  }

  // Overflow into backpack so purchases are never lost
  if (!Array.isArray(state.backpack)) state.backpack = [];
  const bpIdx = state.backpack.findIndex((slot) => slot && slot.itemId === itemId);
  if (bpIdx !== -1) {
    state.backpack[bpIdx].qty = Math.min(99, state.backpack[bpIdx].qty + amount);
  } else {
    state.backpack.push({ itemId, qty: Math.min(99, amount) });
  }
  return { added: true, slotIndex: -1, inBackpack: true, item };
}

export function removeItem(state, slotIndex, qty = 1) {
  if (!state || !Array.isArray(state.hotbar)) return null;
  const idx = clamp(Math.floor(Number(slotIndex)), 0, state.hotbar.length - 1);
  const slot = state.hotbar[idx];
  if (!slot) return null;

  const item = ITEM_CATALOG[slot.itemId];
  if (item?.isTool) return null;

  const amount = Math.max(1, Math.floor(Number(qty) || 1));
  slot.qty -= amount;
  if (slot.qty <= 0) {
    state.hotbar[idx] = null;
    // Pull first overflow backpack item into freed slot for seamless UX
    if (Array.isArray(state.backpack) && state.backpack.length > 0) {
      state.hotbar[idx] = state.backpack.shift();
    }
  }
  return item;
}

export function getSelectedSlotItem(state) {
  if (!state || !Array.isArray(state.hotbar)) return null;
  const slot = state.hotbar[state.selectedSlot || 0];
  if (!slot || !slot.itemId) return null;
  const item = ITEM_CATALOG[slot.itemId];
  return item ? { ...item, qty: slot.qty, slotIndex: state.selectedSlot || 0 } : null;
}

export function consumeItem(state, slotIndex) {
  if (!state || !Array.isArray(state.hotbar)) {
    return { consumed: false, reason: 'No inventory' };
  }
  const idx = Number.isFinite(slotIndex) ? clamp(Math.floor(slotIndex), 0, 8) : (state.selectedSlot || 0);
  const slot = state.hotbar[idx];
  if (!slot || !slot.itemId) {
    return { consumed: false, reason: 'Empty slot' };
  }

  const item = ITEM_CATALOG[slot.itemId];
  if (!item) return { consumed: false, reason: 'Unknown item' };

  if (item.isTool || !item.consumable) {
    return { consumed: false, isTool: true, itemId: item.id, item };
  }

  // Apply cozy food/drink buffs
  const energyGain = item.energy || 0;
  const vibeGain = item.vibe || 0;
  const gpaGain = item.gpa || 0;

  state.energy = clamp(state.energy + energyGain, 0, state.maxEnergy || 100);
  state.vibe = clamp(state.vibe + vibeGain, 0, state.maxVibe || 100);
  if (gpaGain > 0) {
    state.gpa = clamp(Number((state.gpa + gpaGain).toFixed(2)), 0, 4.0);
    if (state.todayStats) state.todayStats.gpaDelta = Number(((state.todayStats.gpaDelta || 0) + gpaGain).toFixed(2));
  }
  if (item.speedBuffSec && state.buffs) {
    state.buffs.speedTimer = Math.max(state.buffs.speedTimer || 0, item.speedBuffSec);
  }
  if (item.studyBuffSec && state.buffs) {
    state.buffs.studyTimer = Math.max(state.buffs.studyTimer || 0, item.studyBuffSec);
  }

  // Grant cozy Founder Flow Buff (boosts Workbench 4.0 Star Quality & walk speed!)
  const FOUNDER_BUFF_PRESETS = {
    top_dog_frank: { name: 'Top Dog Fuel', qualityBonus: 0.14, speedBonus: 0.08, durMs: 120000 },
    asha_matcha: { name: 'Matcha Flow', qualityBonus: 0.15, speedBonus: 0.18, durMs: 120000 },
    chicha_boba: { name: 'Teapresso Zen', qualityBonus: 0.18, speedBonus: 0.10, durMs: 120000 },
    strada_latte: { name: 'Strada Deep Work', qualityBonus: 0.20, speedBonus: 0.12, durMs: 140000 },
    berkeley_bowl_fruit: { name: 'Heirloom Spark', qualityBonus: 0.22, speedBonus: 0.12, durMs: 150000 },
    cheese_board_slice: { name: 'Jazz Craft Flow', qualityBonus: 0.25, speedBonus: 0.15, durMs: 180000 },
  };
  const fb = FOUNDER_BUFF_PRESETS[item.id] || {
    name: `${item.shortName || item.name} Flow`,
    qualityBonus: 0.12,
    speedBonus: 0.08,
    durMs: 110000,
  };
  state.founderBuff = {
    name: fb.name,
    icon: item.icon || 'sparkles',
    qualityBonus: fb.qualityBonus,
    speedBonus: fb.speedBonus,
    expiresAt: Date.now() + fb.durMs,
  };

  // Record food history & favorite
  if (!Array.isArray(state.foodsEaten)) state.foodsEaten = [];
  state.foodsEaten.push(item.id);
  state.favoriteFood = item.name;
  if (state.todayStats) state.todayStats.itemsConsumed = (state.todayStats.itemsConsumed || 0) + 1;

  // Decrement slot quantity
  removeItem(state, idx, 1);

  return {
    consumed: true,
    itemId: item.id,
    item,
    effects: {
      energy: energyGain,
      vibe: vibeGain,
      gpa: gpaGain,
      speedBuffSec: item.speedBuffSec || 0,
      studyBuffSec: item.studyBuffSec || 0,
      founderBuff: state.founderBuff,
    },
  };
}

export function discoverLandmark(state, landmarkId) {
  if (!state || !landmarkId) return false;
  if (!Array.isArray(state.discoveredLandmarks)) {
    state.discoveredLandmarks = Array.from(state.discoveredLandmarks || []);
  }
  if (!state.visitCounts) state.visitCounts = {};
  state.visitCounts[landmarkId] = (state.visitCounts[landmarkId] || 0) + 1;

  if (state.discoveredLandmarks.includes(landmarkId)) {
    return false;
  }
  state.discoveredLandmarks.push(landmarkId);
  if (state.todayStats) {
    state.todayStats.landmarksFound = (state.todayStats.landmarksFound || 0) + 1;
  }
  return true;
}

export function getFriendshipHearts(state, npcId) {
  const pts = Number(state?.friendship?.[npcId]) || 0;
  return clamp(Math.floor(pts / 100), 0, 5);
}

export function addFriendship(state, npcId, amount = 25) {
  if (!state || !npcId) return { points: 0, hearts: 0, leveledUp: false, isNewFriend: false };
  if (!state.friendship) state.friendship = {};

  const prevPts = Number(state.friendship[npcId]) || 0;
  const prevHearts = Math.floor(prevPts / 100);
  const nextPts = clamp(prevPts + Math.round(Number(amount) || 0), 0, 500);
  const nextHearts = Math.floor(nextPts / 100);

  state.friendship[npcId] = nextPts;

  const isNewFriend = prevPts === 0 && nextPts > 0;
  if (isNewFriend && state.todayStats) {
    state.todayStats.newFriends = (state.todayStats.newFriends || 0) + 1;
  }

  return {
    points: nextPts,
    delta: nextPts - prevPts,
    hearts: nextHearts,
    leveledUp: nextHearts > prevHearts,
    isNewFriend,
  };
}

export function addBucks(state, amount) {
  if (!state) return 0;
  const delta = Math.round(Number(amount) || 0);
  state.bucks = Math.max(0, (state.bucks || 0) + delta);
  if (state.todayStats) {
    if (delta > 0) state.todayStats.bucksEarned = (state.todayStats.bucksEarned || 0) + delta;
    if (delta < 0) state.todayStats.bucksSpent = (state.todayStats.bucksSpent || 0) + Math.abs(delta);
  }
  return state.bucks;
}

export function addCredits(state, amount) {
  if (!state) return { credits: 0, justReachedGraduation: false };
  const prev = Number(state.credits) || 0;
  const delta = Math.max(0, Math.round(Number(amount) || 0));
  const goal = state.graduationCredits || 120;
  state.credits = clamp(prev + delta, 0, goal);
  const actual = state.credits - prev;
  if (state.todayStats && actual > 0) {
    state.todayStats.creditsEarned = (state.todayStats.creditsEarned || 0) + actual;
  }
  const justReachedGraduation = prev < goal && state.credits >= goal;
  if (state.credits >= goal) {
    state.graduationReady = true;
  }
  return { credits: state.credits, delta: actual, justReachedGraduation };
}

export function addGpa(state, delta) {
  if (!state) return 3.2;
  const prev = Number(state.gpa) || 3.2;
  const next = clamp(Number((prev + (Number(delta) || 0)).toFixed(2)), 0.0, 4.0);
  state.gpa = next;
  if (state.todayStats) {
    state.todayStats.gpaDelta = Number(((state.todayStats.gpaDelta || 0) + (next - prev)).toFixed(2));
  }
  return next;
}

export function addEnergy(state, delta) {
  if (!state) return 0;
  state.energy = clamp(Math.round((state.energy || 0) + (Number(delta) || 0)), 0, state.maxEnergy || 100);
  return state.energy;
}

export function addVibe(state, delta) {
  if (!state) return 0;
  state.vibe = clamp(Math.round((state.vibe || 0) + (Number(delta) || 0)), 0, state.maxVibe || 100);
  return state.vibe;
}

function rollNextDayWeather(prevWeather) {
  const r = Math.random();
  // Iconic Bay Area weather probabilities (mostly sunny California + Karl the Fog!)
  if (r < 0.54) return 'sunny';
  if (r < 0.76) return prevWeather === 'fog' ? 'sunny' : 'fog';
  if (r < 0.90) return 'golden';
  return 'drizzle';
}

export function advanceToNextMorning(state) {
  if (!state) return null;

  // Run Startup morning automation (Maya's Solar Auto-Builder Bot + Local Shop Partner Passive Revenue!)
  const startupSummary = advanceStartupMorning(state);

  // Capture completed day's Stardew Sleep Summary before resetting
  const completedDay = state.day || 1;
  const weekday = WEEKDAYS[(completedDay - 1) % WEEKDAYS.length];
  const summary = {
    day: completedDay,
    season: state.season || 'Fall',
    weekday,
    creditsEarned: state.todayStats?.creditsEarned || 0,
    totalCredits: state.credits || 0,
    graduationCredits: state.graduationCredits || 120,
    gpa: Number((state.gpa || 3.2).toFixed(2)),
    gpaDelta: Number((state.todayStats?.gpaDelta || 0).toFixed(2)),
    bucksEarned: state.todayStats?.bucksEarned || 0,
    bucksSpent: state.todayStats?.bucksSpent || 0,
    currentBucks: state.bucks || 0,
    newFriends: state.todayStats?.newFriends || 0,
    landmarksFound: state.todayStats?.landmarksFound || 0,
    totalLandmarks: Array.isArray(state.discoveredLandmarks) ? state.discoveredLandmarks.length : 0,
    classesAttended: state.todayStats?.classesAttended || 0,
    boarHighFives: state.todayStats?.boarHighFives ?? state.todayStats?.oskiHighFives ?? 0,
    // Startup Founder Ledger breakdown for Stardew Sleep Summary!
    startupSummary,
    sproulSales: startupSummary?.sproulSales || 0,
    partnerIncome: startupSummary?.partnerIncome || 0,
    autoBotTicks: startupSummary?.autoBotTicks || 0,
    valuation: startupSummary?.valuation || state.startup?.valuation || 1000,
    valuationGain: startupSummary?.valuationGain || 0,
  };

  // Advance to Day N+1 at 08:30 AM, refreshed & rested!
  state.day = completedDay + 1;
  state.timeMinutes = 8 * 60 + 30; // 08:30 AM crisp morning
  state.lastChimedHour = 8;
  state.energy = state.maxEnergy || 100;
  state.vibe = clamp((state.vibe || 70) + 20, 60, state.maxVibe || 100);
  state.weather = rollNextDayWeather(state.weather);
  state.giftedToday = {};
  state.todayStats = makeFreshTodayStats(state.day);

  summary.nextDay = state.day;
  summary.nextWeekday = WEEKDAYS[(state.day - 1) % WEEKDAYS.length];
  summary.nextWeather = state.weather;

  saveGameState(state);
  return summary;
}
