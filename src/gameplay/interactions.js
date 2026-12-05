// Berkeley Valley — World Interactions, Shops, Classes, Dorms, BART Transit & Cal Lore
// Covers every single one of the 36 buildings & 9 micro-landmarks in CONTRACT.md!

import {
  ITEM_CATALOG,
  addItem,
  removeItem,
  discoverLandmark,
  addFriendship,
  addBucks,
  addCredits,
  addGpa,
  addEnergy,
  addVibe,
  saveGameState,
  getTimeOfDayInfo,
} from './state.js';
import { checkQuestProgress } from './quests.js';
import { formatDayLabel, L, t, formatKoruny } from '../i18n.js';
import { npcName as localNpcName } from '../entities/roster.js';
import { tierName, locName, locShortName, zoneName } from '../nameAdapters.js';
import {
  PARTNER_SHOPS,
  unlockShopPartner,
  sweepAllWorkbenches,
  evaluateMilestones,
  addFounderXp,
  getEnergyDrainMultiplier,
} from './startup.js';

function hydrateMenuItems(ids) {
  return ids.map((id) => ITEM_CATALOG[id]).filter(Boolean);
}

// Cozy Stardew-style shop menus for all 12 walkable shops + 2 BART transit destinations
export const SHOP_MENUS = {
  top_dog: {
    id: 'top_dog',
    name: 'Top Dog',
    subtitle: '2534 Durant Ave · Open Since 1966',
    greeting: 'Step right up to the counter! Fresh garlic franks off the grill — help yourself to mustard & sauerkraut!',
    themeColor: '#c95e3a',
    itemIds: ['top_dog_frank'],
    items: hydrateMenuItems(['top_dog_frank']),
  },
  asha_tea: {
    id: 'asha_tea',
    name: 'Asha Tea House',
    subtitle: '2086 University Ave · Artisanal Tea & Matcha',
    greeting: 'Welcome to Asha! Everything is whisked to order with stone-ground Uji matcha and house-simmered honey boba.',
    themeColor: '#5a9a6e',
    itemIds: ['asha_matcha', 'heytea_grape'],
    items: hydrateMenuItems(['asha_matcha', 'heytea_grape']),
  },
  chicha_san_chen: {
    id: 'chicha_san_chen',
    name: 'Chicha San Chen (吃茶三千)',
    subtitle: '2400A Bancroft Way · Taiwanese Teapresso',
    greeting: 'Freshly extracted Taiwanese mountain oolong right off Sproul Plaza! Pick your sweetness and ice level.',
    themeColor: '#b37a45',
    itemIds: ['chicha_boba', 'asha_matcha'],
    items: hydrateMenuItems(['chicha_boba', 'asha_matcha']),
  },
  caffe_strada: {
    id: 'caffe_strada',
    name: 'Caffe Strada',
    subtitle: '2300 College Ave · Ivy Pergola Patio',
    greeting: 'Pull up a bistro chair under the ivy! A steaming Strada Mocha will sharpen your Study Focus all afternoon.',
    themeColor: '#7a4b2b',
    itemIds: ['strada_latte', 'northside_burrito'],
    items: hydrateMenuItems(['strada_latte', 'northside_burrito']),
  },
  sliver_downtown: {
    id: 'sliver_downtown',
    name: 'Sliver Pizzeria',
    subtitle: '2174 Shattuck Ave · Daily Sourdough Pie',
    greeting: 'One glorious vegetarian sourdough pie every day — don\'t forget extra green sauce on the side!',
    themeColor: '#4e9c4e',
    itemIds: ['sliver_slice'],
    items: hydrateMenuItems(['sliver_slice']),
  },
  jupiter: {
    id: 'jupiter',
    name: 'Jupiter',
    subtitle: '2181 Shattuck Ave · Beer Garden & Wood-Fired Pizza',
    greeting: 'Grab a seat by the flickering brick fire pits! Our wood-fired flatbreads just came out of the stone oven.',
    themeColor: '#b85a3a',
    itemIds: ['jupiter_pizza', 'sliver_slice'],
    items: hydrateMenuItems(['jupiter_pizza', 'sliver_slice']),
  },
  mezzo: {
    id: 'mezzo',
    name: 'Mezzo',
    subtitle: '2442 Telegraph Ave · Massive Salads & Sandwiches',
    greeting: 'Hungry after lecture? Our Telegraph Ave poppyseed salads are big enough to fuel two study sessions!',
    themeColor: '#669944',
    itemIds: ['mezzo_salad', 'strada_latte'],
    items: hydrateMenuItems(['mezzo_salad', 'strada_latte']),
  },
  gypsys: {
    id: 'gypsys',
    name: "Gypsy's Trattoria Italiana",
    subtitle: '2519 Durant Ave · Southside Pasta Legend',
    greeting: 'Ciao Golden Bear! Nothing cures midterm week faster than a steaming bowl of Godfather Pasta!',
    themeColor: '#b9382e',
    itemIds: ['gypsys_pasta'],
    items: hydrateMenuItems(['gypsys_pasta']),
  },
  marugame_udon: {
    id: 'marugame_udon',
    name: 'Marugame Udon',
    subtitle: '1919 Shattuck Ave · Hand-Pulled Sanuki Udon',
    greeting: 'Irasshaimase! Watch our noodles boil fresh — load up on Nikutama Udon, scallions & crunchy tempura flakes!',
    themeColor: '#9c4328',
    itemIds: ['marugame_udon'],
    items: hydrateMenuItems(['marugame_udon']),
  },
  heytea: {
    id: 'heytea',
    name: 'HEYTEA',
    subtitle: '2125 Shattuck Ave · Cheese-Foam & Fruit Tea',
    greeting: 'Freshly crushed Kyoho grapes topped with our signature cloud cheese foam — super refreshing after walking Downtown!',
    themeColor: '#6b4f8c',
    itemIds: ['heytea_grape', 'chicha_boba'],
    items: hydrateMenuItems(['heytea_grape', 'chicha_boba']),
  },
  lavals_pizza: {
    id: 'lavals_pizza',
    name: "La Val's Pizza",
    subtitle: '1834 Euclid Ave · Northside Classic Since 1951',
    greeting: 'Berkeley\'s oldest pizzeria! Grab a hot slice before heading back to Soda Hall or Foothill.',
    themeColor: '#b34b30',
    itemIds: ['lavals_pizza'],
    items: hydrateMenuItems(['lavals_pizza']),
  },
  northside_cafe: {
    id: 'northside_cafe',
    name: 'Northside Café',
    subtitle: '1878 Euclid Ave · Engineering Breakfast HQ',
    greeting: 'Morning fuel for Northside Bears! Fresh breakfast burritos and warm coffee ready at the counter.',
    themeColor: '#4c7399',
    itemIds: ['northside_burrito', 'strada_latte'],
    items: hydrateMenuItems(['northside_burrito', 'strada_latte']),
  },
  // Transit Hop Exclusive Shops!
  berkeley_bowl: {
    id: 'berkeley_bowl',
    name: 'Berkeley Bowl Original',
    subtitle: '2020 Oregon St · World-Famous Produce Market',
    greeting: 'Welcome to Berkeley Bowl! Our heirloom strawberry crates just arrived — every student on campus loves them as gifts!',
    themeColor: '#4f9c4f',
    itemIds: ['berkeley_bowl_fruit', 'mezzo_salad', 'asha_matcha'],
    items: hydrateMenuItems(['berkeley_bowl_fruit', 'mezzo_salad', 'asha_matcha']),
  },
  cheese_board: {
    id: 'cheese_board',
    name: 'Cheese Board Collective',
    subtitle: '1512 Shattuck Ave · North Shattuck Gourmet Ghetto',
    greeting: 'Live jazz on the sidewalk & sourdough pizza straight from the collective oven! Today\'s pie is legendary.',
    themeColor: '#d99126',
    itemIds: ['cheese_board_slice', 'sliver_slice'],
    items: hydrateMenuItems(['cheese_board_slice', 'sliver_slice']),
  },
  // ---- Mega-Expansion: 20 New Walkable Shops across Downtown, Gourmet Ghetto, Southside, College & Northside ----
  cheese_board_bakery: {
    id: 'cheese_board_bakery',
    name: 'Cheese Board Collective',
    subtitle: '1512 Shattuck Ave · Gourmet Ghetto Legend',
    greeting: 'Live sidewalk jazz & today\'s iconic vegetarian sourdough pie! Grab a slice and soak in North Shattuck magic!',
    themeColor: '#d99126',
    itemIds: ['cheese_board_slice', 'sliver_slice'],
    items: hydrateMenuItems(['cheese_board_slice', 'sliver_slice']),
  },
  berkeley_bowl_market: {
    id: 'berkeley_bowl_market',
    name: 'Berkeley Bowl Original',
    subtitle: '2020 Oregon St · World-Famous Produce Market',
    greeting: 'Welcome to Berkeley Bowl Original! Heirloom strawberries, crisp salads & matcha snacks straight from our aisles!',
    themeColor: '#4f9c4f',
    itemIds: ['berkeley_bowl_fruit', 'mezzo_salad', 'asha_matcha'],
    items: hydrateMenuItems(['berkeley_bowl_fruit', 'mezzo_salad', 'asha_matcha']),
  },
  chez_panisse: {
    id: 'chez_panisse',
    name: 'Chez Panisse',
    subtitle: '1517 Shattuck Ave · Birthplace of California Cuisine',
    greeting: 'Warm redwood glow & farm-to-table magic! Treat yourself (or a best friend) to today\'s Heirloom Fig Tart.',
    themeColor: '#8a4c32',
    itemIds: ['chez_panisse_tart'],
    items: hydrateMenuItems(['chez_panisse_tart']),
  },
  cha_thai_tea: {
    id: 'cha_thai_tea',
    name: 'Cha Thai Tea',
    subtitle: '1796 Shattuck Ave · Cult-Favorite Thai Milk Tea',
    greeting: 'Slow-brewed North Shattuck Thai milk tea crowned with velvety cream — pure golden-hour energy!',
    themeColor: '#d97724',
    itemIds: ['cha_thai_milk_tea'],
    items: hydrateMenuItems(['cha_thai_milk_tea']),
  },
  imm_thai: {
    id: 'imm_thai',
    name: 'Imm Thai Street Food',
    subtitle: '2068 University Ave · Bustling Thai Kitchen',
    greeting: 'Sizzling woks right next to Asha Tea House! Our Pad See Ew is fresh off the flame.',
    themeColor: '#c95e3a',
    itemIds: ['imm_thai_pad_see_ew', 'cha_thai_milk_tea'],
    items: hydrateMenuItems(['imm_thai_pad_see_ew', 'cha_thai_milk_tea']),
  },
  teaspoon: {
    id: 'teaspoon',
    name: 'Teaspoon',
    subtitle: '2129 University Ave · Handcrafted Boba & Fruit Tea',
    greeting: 'Welcome to Teaspoon! Customize a bright Grasshopper matcha boba before heading back up campus!',
    themeColor: '#5fa85a',
    itemIds: ['teaspoon_boba'],
    items: hydrateMenuItems(['teaspoon_boba']),
  },
  ippudo: {
    id: 'ippudo',
    name: 'Ippudo Berkeley',
    subtitle: '2015 Kala Bagai Way · Hakata Tonkotsu Ramen',
    greeting: 'Irasshaimase! Silky 18-hour Shiromaru tonkotsu broth — the ultimate fog-day comfort bowl in Downtown!',
    themeColor: '#b9382e',
    itemIds: ['ippudo_ramen'],
    items: hydrateMenuItems(['ippudo_ramen']),
  },
  toss_noodle: {
    id: 'toss_noodle',
    name: 'Toss Noodle Bar',
    subtitle: '2272 Shattuck Ave · Custom Asian Noodle Bowls',
    greeting: 'Pick your noodles, pick your heat! Our Spicy Peanut Noodle Bowl fuels half of Downtown Berkeley.',
    themeColor: '#c97b3e',
    itemIds: ['toss_noodle_bowl'],
    items: hydrateMenuItems(['toss_noodle_bowl']),
  },
  freehouse: {
    id: 'freehouse',
    name: 'The Freehouse',
    subtitle: '2700 Bancroft Way · Historic Julia Morgan Tudor Pub',
    greeting: 'Welcome to The Freehouse! Grab a giant warm garlic pretzel or frothy craft root-beer float on our string-lit patio right across from campus!',
    themeColor: '#6d4c3d',
    itemIds: ['freehouse_pretzel', 'freehouse_float'],
    items: hydrateMenuItems(['freehouse_pretzel', 'freehouse_float']),
  },
  ibs_cheesesteaks: {
    id: 'ibs_cheesesteaks',
    name: "IB's Cheesesteaks",
    subtitle: '2513 Durant Ave · Late-Night Tiger Sauce Legend',
    greeting: 'Extra Tiger Sauce? Always! Hot cheesesteaks off the Durant Ave flattop!',
    themeColor: '#b84b2c',
    itemIds: ['ibs_cheesesteak'],
    items: hydrateMenuItems(['ibs_cheesesteak']),
  },
  artichoke_pizza: {
    id: 'artichoke_pizza',
    name: "Artichoke Basille's Pizza",
    subtitle: '2590 Durant Ave · Massive NY Late-Night Slices',
    greeting: 'One giant Artichoke Cream slice coming right up — crispy crust & rich creamy magic!',
    themeColor: '#4e8a45',
    itemIds: ['artichoke_slice'],
    items: hydrateMenuItems(['artichoke_slice']),
  },
  coffee_1951: {
    id: 'coffee_1951',
    name: '1951 Coffee Company',
    subtitle: '2410 Channing Way · Specialty Coffee w/ Heart',
    greeting: 'Every cup supports refugee barista training in the Bay Area! Enjoy a smooth Specialty Cortado (+Study Focus!).',
    themeColor: '#5c4033',
    itemIds: ['coffee_1951_latte'],
    items: hydrateMenuItems(['coffee_1951_latte']),
  },
  yifang_tea: {
    id: 'yifang_tea',
    name: 'Yifang Taiwan Fruit Tea',
    subtitle: '2516 Bancroft Way · Fresh Fruit & Brown Sugar Tea',
    greeting: 'Packed with fresh sliced apples, pineapple & mountain oolong right off Bancroft Way!',
    themeColor: '#d99126',
    itemIds: ['yifang_fruit_tea'],
    items: hydrateMenuItems(['yifang_fruit_tea']),
  },
  dyar_med: {
    id: 'dyar_med',
    name: "D'Yar Mediterranean",
    subtitle: '2511 Durant Ave · Shawarma & Falafel Favorite',
    greeting: 'Fresh off the spit on Durant Ave! Warm garlic chicken shawarma wrap ready in seconds!',
    themeColor: '#b36b32',
    itemIds: ['dyar_shawarma'],
    items: hydrateMenuItems(['dyar_shawarma']),
  },
  cal_gyro: {
    id: 'cal_gyro',
    name: 'Cal Gyro Mediterranean',
    subtitle: '2519 Durant Ave · Late-Night Chicken & Rice',
    greeting: 'White sauce, red sauce, or both? Our saffron chicken-and-rice plate keeps Golden Bears running till midnight!',
    themeColor: '#c9722c',
    itemIds: ['cal_gyro_plate'],
    items: hydrateMenuItems(['cal_gyro_plate']),
  },
  bears_ramen: {
    id: 'bears_ramen',
    name: "Bear's Ramen House",
    subtitle: '2521 Durant Ave · Cozy Student Ramen Spot',
    greeting: 'Steaming bowls of creamy Black Garlic Ramen right across from Unit 3 & Sproul!',
    themeColor: '#8c3b2b',
    itemIds: ['bears_ramen_bowl'],
    items: hydrateMenuItems(['bears_ramen_bowl']),
  },
  bansho_ramen: {
    id: 'bansho_ramen',
    name: 'BanSho Ramen',
    subtitle: '2502 Telegraph Ave · Telegraph Ramen & Small Plates',
    greeting: 'Spicy Miso Ramen simmering hot on Telegraph Ave — cozy fuel for foggy East Bay evenings!',
    themeColor: '#a34427',
    itemIds: ['bansho_ramen_bowl'],
    items: hydrateMenuItems(['bansho_ramen_bowl']),
  },
  blondies_pizza: {
    id: 'blondies_pizza',
    name: "Blondie's Pizza",
    subtitle: '2340 Telegraph Ave · Classic Walk-Up Slice Window',
    greeting: 'Hot golden Telegraph Ave slices right out of the window — a Berkeley rite of passage!',
    themeColor: '#d94c38',
    itemIds: ['blondies_slice'],
    items: hydrateMenuItems(['blondies_slice']),
  },
  stuffed_inn: {
    id: 'stuffed_inn',
    name: 'Stuffed Inn',
    subtitle: '1829 Euclid Ave · Northside Deli Classics',
    greeting: 'Fresh Dutch-crunch deli sandwiches built tall for hungry Northside engineers!',
    themeColor: '#5a8a4e',
    itemIds: ['stuffed_inn_sando'],
    items: hydrateMenuItems(['stuffed_inn_sando']),
  },
  abes_cafe: {
    id: 'abes_cafe',
    name: "Abe's Cafe",
    subtitle: '1842 Euclid Ave · Sunny Northside Breakfast',
    greeting: 'Good morning, Bear! Fluffy buttermilk pancakes & hot coffee ready on Euclid Ave!',
    themeColor: '#4c7399',
    itemIds: ['abes_breakfast'],
    items: hydrateMenuItems(['abes_breakfast']),
  },
  // Menza Studentský dům — contract-partner canteen menu (Q2 buy_lunch)
  menza_studentsky_dum: {
    id: 'menza_studentsky_dum',
    name: 'Menza Studentský dům',
    nameKey: 'shop.menza_studentsky_dum.name',
    subtitle: 'Studentský dům · Studentská menza',
    subtitleKey: 'shop.menza_studentsky_dum.subtitle',
    greeting: 'Vítej v Studentské menze! Oběd, polévka i řízky — pořádné jídlo pro pořádné studenty.',
    greetingKey: 'shop.menza_studentsky_dum.greeting',
    themeColor: '#4c7399',
    itemIds: ['menza_studentsky_obed', 'menza_studentsky_soup', 'menza_studentsky_schnitzel'],
    items: hydrateMenuItems(['menza_studentsky_obed', 'menza_studentsky_soup', 'menza_studentsky_schnitzel']),
  },
  // Technická menza — contract-partner canteen menu
  technicka_menza: {
    id: 'technicka_menza',
    name: 'Technická menza',
    nameKey: 'shop.technicka_menza.name',
    subtitle: 'Rektorát · Technická menza',
    subtitleKey: 'shop.technicka_menza.subtitle',
    greeting: 'Vítej v Technické menze! Oběd a polévka — klasika pro lidi, kteří stavějí.',
    greetingKey: 'shop.technicka_menza.greeting',
    themeColor: '#b37a45',
    itemIds: ['menza_technicka_obed', 'menza_technicka_soup'],
    items: hydrateMenuItems(['menza_technicka_obed', 'menza_technicka_soup']),
  },
  // --- T7: Contract partner venues — Bistro MÚVS, Café Prostoru_, Letenský zámeček, Šlechtovka, Vozovna Stromovka ---
  bistro_muvs: {
    id: 'bistro_muvs',
    name: 'Bistro MÚVS',
    nameKey: 'shop.bistro_muvs.name',
    subtitle: 'Thákurova · MÚVS Bistro',
    subtitleKey: 'shop.bistro_muvs.subtitle',
    greeting: 'Vítej v Bistro MÚVS! Lunch a káva pro badatele, kteří studují víc než jedí.',
    greetingKey: 'shop.bistro_muvs.greeting',
    themeColor: '#4c7399',
    itemIds: ['bistro_muvs_lunch', 'bistro_muvs_coffee'],
    items: hydrateMenuItems(['bistro_muvs_lunch', 'bistro_muvs_coffee']),
  },
  cafe_prostoru: {
    id: 'cafe_prostoru',
    name: 'Café Prostoru_',
    nameKey: 'shop.cafe_prostoru.name',
    subtitle: 'Technická · Kaffee pod výlohou',
    subtitleKey: 'shop.cafe_prostoru.subtitle',
    greeting: 'Vítej v Café Prostoru_ u výlohy! Latte a koláč pro studenty Technické čtvrti.',
    greetingKey: 'shop.cafe_prostoru.greeting',
    themeColor: '#7a4b2b',
    itemIds: ['cafe_prostoru_latte', 'cafe_prostoru_cake'],
    items: hydrateMenuItems(['cafe_prostoru_latte', 'cafe_prostoru_cake']),
  },
  letensky_zamecek: {
    id: 'letensky_zamecek',
    name: 'Letenský zámeček',
    nameKey: 'shop.letensky_zamecek.name',
    subtitle: 'Letná · Letenický zámeček',
    subtitleKey: 'shop.letensky_zamecek.subtitle',
    greeting: 'Vítej v Letenském zámečku! Menu a čaj na terase nad Letnou.',
    greetingKey: 'shop.letensky_zamecek.greeting',
    themeColor: '#6d4c3d',
    itemIds: ['letensky_zamecek_terrace', 'letensky_zamecek_tea'],
    items: hydrateMenuItems(['letensky_zamecek_terrace', 'letensky_zamecek_tea']),
  },
  slechtovka: {
    id: 'slechtovka',
    name: 'Šlechtová restaurace',
    nameKey: 'shop.slechtovka.name',
    subtitle: 'Letná · Zahrádka pod kaštanem',
    subtitleKey: 'shop.slechtovka.subtitle',
    greeting: 'Vítej v Šlechtové restauraci! Kuřecí oběd a dort pod kaštany.',
    greetingKey: 'shop.slechtovka.greeting',
    themeColor: '#d99126',
    itemIds: ['slechtovka_chicken', 'slechtovka_cake'],
    items: hydrateMenuItems(['slechtovka_chicken', 'slechtovka_cake']),
  },
  vozovna_stromovka: {
    id: 'vozovna_stromovka',
    name: 'Restaurace Vozovna',
    nameKey: 'shop.vozovna_stromovka.name',
    subtitle: 'Stromovka · Vozovna',
    subtitleKey: 'shop.vozovna_stromovka.subtitle',
    greeting: 'Vítej v Restauraci Vozovna! Oběd a kakao z bývalé vozovny na Stromovce.',
    greetingKey: 'shop.vozovna_stromovka.greeting',
    themeColor: '#5a9a6e',
    itemIds: ['vozovna_stromovka_lunch', 'vozovna_stromovka_cocoa'],
    items: hydrateMenuItems(['vozovna_stromovka_lunch', 'vozovna_stromovka_cocoa']),
  },
  // Hotel International — contract-partner lobby menu (concierge deals)
  hotel_international: {
    id: 'hotel_international',
    name: 'Hotel International',
    nameKey: 'shop.hotel_international.name',
    subtitle: 'Štvanice · Lobby restaurace',
    subtitleKey: 'shop.hotel_international.subtitle',
    greeting: 'Hotel International — lobby s kaviárnou se nalévá v původním šedesátkém stylu.',
    greetingKey: 'shop.hotel_international.greeting',
    themeColor: '#b85a3a',
    itemIds: ['hotel_international_lobby_latte', 'hotel_international_croissant', 'hotel_international_tea'],
    items: hydrateMenuItems(['hotel_international_lobby_latte', 'hotel_international_croissant', 'hotel_international_tea']),
  },
};

export const TRANSIT_DESTINATIONS = [
  {
    id: 'metro_dejvicka',
    name: 'Dejvická Metro A',
    nameKey: 'transit.metro_dejvicka.name',
    line: 'Metro line A',
    lineKey: 'transit.metro_dejvicka.line',
    address: 'Stanice Dejvická → Kulaťák',
    addressKey: 'transit.metro_dejvicka.address',
    fare: 0,
    fareLabel: 'Free',
    fareLabelKey: 'transit.metro_dejvicka.fareLabel',
    travelMinutes: 5,
    icon: 'metro',
    badge: 'Metro A',
    shopId: null,
    vibeGain: 12,
    spiritGain: 5,
    description: 'Metro A ze stanice Dejvická přímo pod Kulaťák — rychle přeletíš pod kampus.',
    descriptionKey: 'transit.metro_dejvicka.description',
  },
  {
    id: 'tram_stop_dejvicka',
    name: 'Zastávka Dejvická',
    nameKey: 'transit.tram_stop_dejvicka.name',
    line: 'Tram 8/26',
    lineKey: 'transit.tram_stop_dejvicka.line',
    address: 'Zastávka Dejvická → Thákurova',
    addressKey: 'transit.tram_stop_dejvicka.address',
    fare: 0,
    fareLabel: 'Free',
    fareLabelKey: 'transit.tram_stop_dejvicka.fareLabel',
    travelMinutes: 12,
    icon: 'tram',
    badge: 'Tram 8/26',
    shopId: null,
    vibeGain: 14,
    spiritGain: 6,
    description: 'Tramvaj 8 nebo 26 z Dejvické vás po Evropské doveze zpátky k Thákurově.',
    descriptionKey: 'transit.tram_stop_dejvicka.description',
  },
  {
    id: 'tram_stop_thakurova',
    name: 'Zastávka Thákurova',
    nameKey: 'transit.tram_stop_thakurova.name',
    line: 'Tram 8/26',
    lineKey: 'transit.tram_stop_thakurova.line',
    address: 'Zastávka Thákurova → Dejvická',
    addressKey: 'transit.tram_stop_thakurova.address',
    fare: 0,
    fareLabel: 'Free',
    fareLabelKey: 'transit.tram_stop_thakurova.fareLabel',
    travelMinutes: 12,
    icon: 'tram',
    badge: 'Tram 8/26',
    shopId: null,
    vibeGain: 14,
    spiritGain: 6,
    description: 'Tramvaj 8 nebo 26 z Thákurovy zpátky k Dejvické — krátký výlet pod Evropské.',
    descriptionKey: 'transit.tram_stop_thakurova.description',
  },
];

// Authentic rotating UC Berkeley lectures per academic building
const LECTURE_ROSTER = {
  wheeler_hall: {
    name: 'Wheeler Hall',
    credits: 18,
    gpa: 0.14,
    bucks: 14,
    energyCost: 16,
    vibeGain: 6,
    lines: [
      'Econ 1 in Wheeler Auditorium — 700 students typing in unison while supply curves soar across the giant screen!',
      'English 45A under Wheeler\'s grand arched ceiling — lively debate over Shakespeare before the Campanile chimes!',
      'Rhetoric 10 in Wheeler Hall — Berkeley Time kicks off at :10 sharp and your notebook fills with brilliant ideas!',
    ],
  },
  soda_cory_jacobs: {
    name: 'Soda / Cory / Jacobs Hall',
    credits: 20,
    gpa: 0.16,
    bucks: 16,
    energyCost: 18,
    vibeGain: 5,
    lines: [
      'CS 61A recursion lecture in Soda Hall! Your brain now naturally thinks in environment diagrams and trees.',
      'CS 61B data structures workshop — your priority queue runs in O(log n) and the lab TAs give you a high-five!',
      'Design sprint inside Jacobs Hall\'s sunlit maker loft — laser-cut gears and fresh Northside coffee energy!',
    ],
  },
  haas_business: {
    name: 'Haas School of Business',
    credits: 18,
    gpa: 0.15,
    bucks: 18,
    energyCost: 16,
    vibeGain: 8,
    lines: [
      'UGBA 10 in the sunny Haas Courtyard — Question the Status Quo! Your team nails the startup pitch at Chou Hall.',
      'Entrepreneurship seminar overlooking the timber balconies of Berkeley Haas — inspiring ideas and 18 Kč case-comp prize!',
      'Behavioral Economics lecture at Cheit Hall — you now spot clever nudges at every boba line on Bancroft!',
    ],
  },
  vlsb: {
    name: 'Valley Life Sciences Building',
    credits: 16,
    gpa: 0.14,
    bucks: 12,
    energyCost: 14,
    vibeGain: 10,
    lines: [
      'Bio 1A inside VLSB — you pause beneath the towering T. rex skeleton "Osborn" in the sunlit glass atrium!',
      'Integrative Biology lab surrounded by Coast Redwoods — sketching California golden poppies and creek ecology!',
    ],
  },
  physics_hall: {
    name: 'Physics Hall',
    credits: 18,
    gpa: 0.16,
    bucks: 14,
    energyCost: 15,
    vibeGain: 10,
    lines: [
      'Historic Physics lecture in Room 375 — chalk dust dances in the afternoon sun where J. Robert Oppenheimer once taught quantum mechanics!',
      'Astrophysics seminar at Physics Hall — you glance outside at the legendary "NL" Nobel Laureate parking spots for extra luck!',
    ],
  },
  dwinelle_hall: {
    name: 'Dwinelle Hall',
    credits: 16,
    gpa: 0.14,
    bucks: 14,
    energyCost: 14,
    vibeGain: 12,
    lines: [
      'You survived the legendary Dwinelle Hall Maze! Somehow Level D became Level F, you passed three hidden stairwells, and STILL made lecture on Berkeley Time!',
      'Linguistics & film theory seminar tucked deep inside Dwinelle\'s sunlit mid-century wing — you even found the secret courtyard exit on your first try!',
    ],
  },
  wurster_hall: {
    name: 'Bauer Wurster Hall',
    credits: 16,
    gpa: 0.14,
    bucks: 14,
    energyCost: 14,
    vibeGain: 14,
    xpBonus: 25,
    lines: [
      'Architecture studio critique inside Bauer Wurster Hall! Basswood scale models and brutalist concrete sun-hoods spark fresh 3D-printer industrial design ideas!',
      'Late-afternoon sketching on Wurster\'s cantilevered balcony overlooking Southside — pure College of Environmental Design inspiration!',
    ],
  },
  california_hall: {
    name: 'California Hall',
    credits: 14,
    gpa: 0.12,
    bucks: 12,
    energyCost: 12,
    vibeGain: 16,
    lines: [
      'Sunlight streams through California Hall\'s tall Beaux-Arts arched windows overlooking the sweeping emerald bowl of Memorial Glade!',
      'Honors leadership seminar inside John Galen Howard\'s 1905 Sierra-granite classic — you leave feeling inspired to build something lasting!',
    ],
  },
  chemistry_plaza: {
    name: 'Pimentel Hall & Chemistry Plaza',
    credits: 18,
    gpa: 0.16,
    bucks: 15,
    energyCost: 15,
    vibeGain: 12,
    xpBonus: 25,
    lines: [
      'Chem 1A inside Pimentel Hall\'s iconic rotating circular stage! Did you know UC Berkeley discovered 16 Periodic Table elements — including Berkelium (Bk #97), Californium (Cf #98) & Seaborgium (Sg #106)?!',
      'Polymer & resin chemistry demo at Chemistry Plaza — you pick up next-level 3D-printing filament curing tricks!',
    ],
  },
  boalt_law: {
    name: 'UC Berkeley Law (Boalt / Simon Hall)',
    credits: 16,
    gpa: 0.14,
    bucks: 20,
    energyCost: 14,
    vibeGain: 12,
    xpBonus: 25,
    valuationBonus: 400,
    lines: [
      'Startup IP & Patent Law Clinic inside Berkeley Law\'s curved glass atrium! Your 3D-printed designs are now legally protected against Chadwick\'s BlitzScale clones (+400 Kč Valuation)!',
      'Constitutional Law moot court at Boalt Hall — sharp arguments, sunny limestone terrace, and a 20 Kč fellowship stipend!',
    ],
  },
};

const LIBRARY_SPOTS = {
  doe_library: {
    name: 'Doe Memorial Library',
    credits: 12,
    gpa: 0.20,
    bucks: 8,
    energyCost: 12,
    vibeGain: 6,
    lines: [
      'Sunlight pours through Doe\'s tall arched North Reading Room windows. Quiet pages turning, golden oak desks, and pure academic zen.',
      'You tuck into a plush leather armchair in Morrison Library — no laptops allowed, just timeless calm and laser-sharp clarity!',
      'Deep focus down in Main Stacks beneath Memorial Glade — you power through two problem sets in record time!',
    ],
  },
  moffitt_fsm: {
    name: 'Moffitt Library & FSM Café',
    credits: 10,
    gpa: 0.18,
    bucks: 8,
    energyCost: 10,
    vibeGain: 12,
    lines: [
      'Whiteboard brainstorming on Moffitt\'s 4th floor, fueled by the warm espresso aroma drifting up from Free Speech Movement Café!',
      'Sunny study break on the FSM Café patio overlooking West Crescent — half study notes, half joyful people-watching!',
    ],
  },
  cv_starr: {
    name: 'C.V. Starr East Asian Library',
    credits: 12,
    gpa: 0.20,
    bucks: 8,
    energyCost: 10,
    vibeGain: 14,
    lines: [
      'Dappled light filters through C.V. Starr\'s bronze lattice screens onto serene cedar tables overlooking Memorial Glade.',
      'A peaceful hour reading calligraphy and studying by the glass overlook — easily Berkeley\'s coziest hidden study gem!',
    ],
  },
};

const DORM_INFO = {
  unit1_dorm: { name: 'Unit 1 Residence Hall', flavor: 'Cozy Southside courtyard lights twinkle outside your Haste St window.' },
  unit2_dorm: { name: 'Unit 2 Residence Hall', flavor: 'Gentle East Bay breeze drifts past the Unit 2 towers as campus winds down.' },
  unit3_dorm: { name: 'Unit 3 Residence Hall', flavor: 'Steps from Durant Ave & Sproul — warm desk lamp glowing beside your Cal banner.' },
  blackwell_dorm: { name: 'Blackwell Hall', flavor: 'Sleek modern lounge downstairs and a super comfy mattress waiting upstairs.' },
  foothill_dorm: { name: 'Foothill Student Housing', flavor: 'Cedar wood shingles, eucalyptus night air, and distant chimes from the Campanile.' },
  bowles_hall: { name: 'Bowles Hall Castle Dorm', flavor: 'Historic 1928 Collegiate Gothic stone battlements beside Memorial Stadium — cozy fireplace lounge & medieval tower charm!' },
  ihouse: { name: 'International House (I-House)', flavor: 'Warm Spanish Colonial arches, tiled dome views of the Bay, and late-night tea with scholars from 80+ countries!' },
};

function pickRotatingLine(lines, count) {
  if (!Array.isArray(lines) || lines.length === 0) return '';
  return lines[Math.abs(count || 0) % lines.length];
}

export function getShopMenu(shopId) {
  return SHOP_MENUS[shopId] || null;
}

function finalizeQuestFeedback(questResult, audio) {
  if (!questResult) return;
  const newlyCompleted = questResult.milestoneResult?.newlyCompleted || [];
  if (newlyCompleted.some((m) => m.id === 'm5_demo_day')) {
    audio?.playDemoDayApplause?.();
  } else if (newlyCompleted.length > 0) {
    audio?.playMilestoneFanfare?.();
  } else if (questResult.completedQuests && questResult.completedQuests.length > 0) {
    audio?.playQuestComplete?.();
  }
}

// Helper for stepping directly on the Bronze UC Seal tile (callable from player.js or main.js!)
export function triggerUcSealStep(gameState, audio) {
  if (!gameState) return null;
  const discovered = discoverLandmark(gameState, 'uc_seal');

  if (gameState.fourOhBlessed) {
    audio?.playClick?.();
    return {
      type: 'toast',
      id: 'uc_seal',
      icon: 'sparkles',
      text: 'Whoa — you stepped on the Bronze UC Seal, but your 4.0 Ball Blessing protected your GPA!',
      discovered,
    };
  }

  if (gameState.ucSealCursed) {
    audio?.playCurseChime?.();
    return {
      type: 'toast',
      id: 'uc_seal',
      icon: 'warning',
      text: 'Careful! The UC Seal GPA Curse is still active — hurry to rub the 4.0 Ball at the Campanile!',
      discovered,
    };
  }

  gameState.ucSealCursed = true;
  addGpa(gameState, -0.05);
  addVibe(gameState, -6);
  audio?.playCurseChime?.();
  saveGameState(gameState);

  return {
    type: 'event',
    id: 'uc_seal',
    title: 'Uh-oh! You Stepped on the UC Seal!',
    subtitle: 'UC Berkeley Campus Superstition',
    icon: 'warning',
    body: 'Legend says stepping on the Bronze UC Seal curses your 4.0 GPA! (-0.05 GPA)\n\nQuick — jog east to the Campanile Esplanade and rub the granite 4.0 Ball to lift the curse and earn exam luck!',
    statsDelta: { gpa: -0.05, vibe: -6 },
    discovered,
  };
}

export function handleStudioInteraction(target, gameState, audio) {
  if (!target || !gameState) return null;
  const id = typeof target === 'string' ? target : (target.id || target.data?.id || '');
  if (!id) return null;

  const hqTier = gameState.startup?.hqTier || 1;
  const tierNames = { 1: tierName(1), 2: tierName(2), 3: tierName(3) };
  const timeInfo = getTimeOfDayInfo(gameState);

  if (id === 'studio_exit') {
    audio?.playClick?.();
    return { type: 'studio_exit', id };
  }

  if (id === 'studio_bed') {
    audio?.playSleepLullaby?.();
    const canCook = Boolean(gameState.hasBerkeleyBowlGroceries);
    const tier = tierNames[hqTier] || t('interior.station.studio_bed.name');
    const cookNote = canCook ? `\n\n${t('studio.bed.cook-note')}` : '';
    return {
      type: 'sleep',
      id,
      dormName: tier,
      title: t('studio.bed.title').replace('{tier}', tier),
      subtitle: t('studio.bed.subtitle').replace('{day}', formatDayLabel(timeInfo)),
      body: `${t('studio.bed.body')}${cookNote}`,
      canCookGroceries: canCook,
    };
  }

  if (id === 'station_milestone_board') {
    audio?.playClick?.();
    return { type: 'milestone_board', id };
  }

  if (id.startsWith('bench_')) {
    const slotIndex = Number(id.slice('bench_'.length));
    audio?.playClick?.();
    return { type: 'workbench', id, slotIndex: Number.isFinite(slotIndex) ? slotIndex : 0 };
  }

  if (id === 'station_3d_printer') {
    audio?.playClick?.();
    return { type: 'refiner', id, stationKind: 'printer' };
  }

  if (id === 'station_packaging') {
    audio?.playClick?.();
    return { type: 'refiner', id, stationKind: 'packaging' };
  }

  if (id === 'station_sweep_bell') {
    const sweepRes = sweepAllWorkbenches(gameState, audio);
    saveGameState(gameState);
    return {
      type: 'toast',
      id,
      icon: sweepRes.ok ? 'sparkles' : 'info',
      text: sweepRes.toast || sweepRes.reason,
      sweepResult: sweepRes,
    };
  }

  return null;
}

export function handleWorldInteraction(target, gameState, player, audio) {
  if (!target || !gameState) return null;

  const id = typeof target === 'string' ? target : (target.id || target.data?.id || '');
  if (!id) return null;

  // Support Studio Interior station IDs seamlessly if routed here too
  if (
    id === 'studio_exit' ||
    id === 'studio_bed' ||
    id === 'station_milestone_board' ||
    id === 'station_3d_printer' ||
    id === 'station_packaging' ||
    id === 'station_sweep_bell' ||
    id.startsWith('bench_')
  ) {
    return handleStudioInteraction(target, gameState, audio);
  }

  const firstVisit = discoverLandmark(gameState, id);
  const visits = gameState.visitCounts?.[id] || 1;
  const timeInfo = getTimeOfDayInfo(gameState);

  // 0A. DEJVICE CONTRACT DISPATCH — the slice's one live branch.
  // Read the landmark/building's contract kind/category, never hardcoded ids.
  const data = (target && typeof target === 'object') ? (target.data ?? target) : null;
  // Prefer the interaction surface (e.g. park_marker) — parks/landmarks carry
  // kind:'park' but their contract surface lives in interaction.kind.
  const contractKind = data?.interaction?.kind || data?.kind;
  const contractCategory = data?.category;
  if (
    contractKind === 'booth' ||
    contractKind === 'transit' ||
    contractKind === 'tram_stop' ||
    contractKind === 'plaza' ||
    contractKind === 'club' ||
    contractKind === 'props' ||
    contractKind === 'park_marker' ||
    contractCategory === 'transit' ||
    contractCategory === 'dorm' ||
    contractCategory === 'library' ||
    contractCategory === 'canteen' ||
    contractCategory === 'cafe' ||
    contractCategory === 'restaurant' ||
    contractCategory === 'hotel' ||
    contractCategory === 'athletics'
  ) {
    audio?.playClick?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    if (contractKind === 'transit' || contractCategory === 'transit' || contractKind === 'tram_stop' || contractCategory === 'tram_stop') {
      // Transit station interaction — ride HERE via executeTransitTrip so the
      // quest advances only on REAL trips (transitTrips increments), not on
      // mere visits (metro_dejvicka → ride_metro, tram_stop_dejvicka → ride_tram).
      const trip = executeTransitTrip(gameState, id, audio);
      if (!trip.ok) {
        // Unknown/unsupported stop — fall through to the visit-only path below.
        const merged = { ...questResult };
        finalizeQuestFeedback(merged, audio);
        saveGameState(gameState);
        return { type: 'transit_station', id, title: locName(data), discovered: firstVisit, questResult: merged };
      }
      const transitQuest = trip.questResult;
      const merged = {
        ...questResult,
        completedSteps: [...questResult.completedSteps, ...transitQuest.completedSteps],
        completedQuests: [...questResult.completedQuests, ...transitQuest.completedQuests],
        rewardsGranted: {
          credits: questResult.rewardsGranted.credits + transitQuest.rewardsGranted.credits,
          bucks: questResult.rewardsGranted.bucks + transitQuest.rewardsGranted.bucks,
          gpa: questResult.rewardsGranted.gpa + transitQuest.rewardsGranted.gpa,
        },
        updated: questResult.updated || transitQuest.updated,
        graduationJustUnlocked: questResult.graduationJustUnlocked || transitQuest.graduationJustUnlocked,
        milestoneResult: transitQuest.milestoneResult,
      };
      // executeTransitTrip already finalized feedback and saved state.
      return {
        type: 'transit_station',
        id,
        title: locName(data),
        discovered: firstVisit,
        questResult: merged,
        transitTrip: trip,
      };
    }
    if (contractCategory === 'library') {
      // NTK — study spot (contract §3 / design §5.4). Mirrors the study-session
      // analog: fire 'study' (zapoctovy_tyzden → study_ntk) with the finals_week
      // option at the door (Zápočtový týden → win_seat_hunt).
      audio?.playNtkAmbience?.();
      const energyCost = 10;
      if (gameState.mode !== 'free' && (gameState.energy || 0) < energyCost) {
        audio?.playClick?.();
        return {
          type: 'event',
          id,
          title: t('interactions.study.low-energy-title'),
          subtitle: locShortName(data) || id,
          icon: 'coffee_latte',
          body: t('interactions.study.low-energy-body'),
          discovered: firstVisit,
        };
      }
      if (gameState.mode !== 'free') addEnergy(gameState, -energyCost);
      addVibe(gameState, 6);
      addBucks(gameState, 8);
      addGpa(gameState, 0.18);
      const credRes = addCredits(gameState, 12);
      const xpResult = addFounderXp(gameState, 18, audio);
      gameState.studySessions = (gameState.studySessions || 0) + 1;
      if (gameState.todayStats) gameState.todayStats.studySessions = (gameState.todayStats.studySessions || 0) + 1;
      audio?.playPickup?.();
      const studyQuest = checkQuestProgress(gameState, 'study', { id });
      const mergedStudy = {
        ...questResult,
        completedSteps: [...questResult.completedSteps, ...studyQuest.completedSteps],
        completedQuests: [...questResult.completedQuests, ...studyQuest.completedQuests],
        rewardsGranted: {
          credits: questResult.rewardsGranted.credits + studyQuest.rewardsGranted.credits,
          bucks: questResult.rewardsGranted.bucks + studyQuest.rewardsGranted.bucks,
          gpa: questResult.rewardsGranted.gpa + studyQuest.rewardsGranted.gpa,
        },
        updated: questResult.updated || studyQuest.updated,
        graduationJustUnlocked: questResult.graduationJustUnlocked || studyQuest.graduationJustUnlocked,
        milestoneResult: studyQuest.milestoneResult,
      };
      finalizeQuestFeedback(mergedStudy, audio);
      saveGameState(gameState);
      return {
        type: 'event',
        id,
        title: `${t('interactions.study.title')} · ${locShortName(data) || 'NTK'}`,
        subtitle: t('interactions.study.subtitle').replace('{credits}', '12').replace('{gpa}', '0.18').replace('{xp}', '18'),
        icon: 'notebook',
        body: t('interactions.study.body'),
        minigameOption: { game: 'finals_week', label: t('interact.finals-option') },
        xpResult,
        discovered: firstVisit,
        questResult: mergedStudy,
      };
    }
    // Athletics — real launches at the contract venues (bible §3 Q5):
    // Kotlářka → tennis, Pod Juliskou → soccer. The minigame completes
    // Q5's play_tennis/play_soccer steps through the real launch + win path.
    if (contractCategory === 'athletics') {
      const gameType = id === 'utvs_pod_juliskou' ? 'soccer' : 'tennis';
      const questResult = checkQuestProgress(gameState, 'visit', { id });
      finalizeQuestFeedback(questResult, audio);
      saveGameState(gameState);
      return {
        type: 'minigame',
        game: gameType,
        id,
        title: locName(data) || id,
        subtitle: t(gameType === 'tennis' ? 'interact.athletics.tennis' : 'interact.athletics.soccer'),
        discovered: firstVisit,
        questResult,
      };
    }

    // Big Game at the Stromovka lawn (contract §10: big_game = park_stromovka).
    // Real launch — inter-faculty Big Game at the campus lawn.
    if (contractKind === 'park_marker' && id === 'park_stromovka') {
      const questResult = checkQuestProgress(gameState, 'visit', { id });
      finalizeQuestFeedback(questResult, audio);
      saveGameState(gameState);
      return {
        type: 'minigame',
        game: 'big_game',
        id,
        title: locName(data) || id,
        subtitle: t('interact.big-game'),
        discovered: firstVisit,
        questResult,
      };
    }

    // Partner shop block — contract food & drink buildings (bible §4.1):
    // signing on visit; menza & hotel open their keyed menu via the shop modal.
    if (contractCategory === 'canteen' || contractCategory === 'cafe' || contractCategory === 'restaurant' || contractCategory === 'hotel') {
      audio?.playClick?.();
      const partnerResult = unlockShopPartner(gameState, id, audio);
      const visitQuest = checkQuestProgress(gameState, 'visit', { id });
      finalizeQuestFeedback(visitQuest, audio);
      saveGameState(gameState);
      if (SHOP_MENUS[id]) {
        return {
          type: 'shop',
          id,
          shop: SHOP_MENUS[id],
          discovered: firstVisit,
          partnerResult,
          questResult: visitQuest,
        };
      }
      const pNote = partnerResult?.unlocked
        ? `\n\n🤝 ${partnerResult.toast}`
        : partnerResult?.queuedProspect
          ? `\n\n💡 ${partnerResult.hint}`
          : '';
      return {
        type: 'event',
        id,
        title: locName(data) || id,
        icon: 'landmark',
        body: t('interactions.partner.body') + pNote,
        discovered: firstVisit,
        partnerResult,
        questResult: visitQuest,
      };
    }
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    if (contractKind === 'booth') {
      return {
        type: 'booth',
        id,
        title: `${gameState.startup?.startupName || 'Startup'} — ${locShortName(data) || 'Booth'}`,
        boothTier: gameState.startup?.boothTier || 1,
        discovered: firstVisit,
        questResult,
      };
    }
    if (contractCategory === 'dorm') {
      return { type: 'enter_studio', id, discovered: firstVisit, questResult };
    }
    return {
      type: 'event',
      id,
      title: locName(data),
      subtitle: firstVisit ? t('interactions.plaza.new') : t('interactions.plaza.again'),
      icon: 'landmark',
      body: t('interactions.plaza.body'),
      discovered: firstVisit,
      questResult,
    };
  }

  // 0B. DOWNTOWN BERKELEY SKYDECK HQ ENTRANCE & SKYDECK PENTHOUSE TOWER
  if (id === 'skydeck_hq' || id === 'skydeck_tower') {
    audio?.playClick?.();
    const hqTier = gameState.startup?.hqTier || 1;
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'dorm_entry',
      id,
      dormName: hqTier >= 3 ? 'Berkeley SkyDeck Penthouse HQ' : 'Berkeley SkyDeck Tower Studio HQ',
      isSkyDeck: true,
      hqTier,
      title: id === 'skydeck_tower' ? 'Berkeley SkyDeck Penthouse Tower' : 'UC Berkeley Startup Studio HQ',
      subtitle: `Tier ${hqTier} Studio · Craft, 3D Print, Pitch & Scale`,
      body: hqTier >= 3
        ? 'Your flagship Downtown Berkeley SkyDeck Penthouse awaits on the top floor — 9 Workbenches, Multi-Printer Rack, Haas Packaging Desk, and panoramic Golden Gate views!'
        : 'Take the sleek Downtown Berkeley SkyDeck elevator right into your Startup Studio HQ to 3D-print prototypes, check your Skill Tree, or rest until morning!',
      canCookGroceries: Boolean(gameState.hasBerkeleyBowlGroceries),
      discovered: firstVisit,
      questResult,
    };
  }

  // 0C. PLAYABLE CAMPUS MINIGAMES & BORING 8AM EVANS LECTURE!
  if (id === 'hellman_tennis') {
    audio?.playTennisHit?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    saveGameState(gameState);
    return {
      type: 'minigame',
      game: 'tennis',
      id,
      title: 'Cal Tennis Match at Hellman Courts',
      subtitle: 'Sweet-Spot Power Smash · Win 45 Kč & Studio Tennis Trophy!',
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'witter_soccer') {
    audio?.playWhistle?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    saveGameState(gameState);
    return {
      type: 'minigame',
      game: 'soccer',
      id,
      title: 'Berkeley Soccer Showdown at Witter Pitch',
      subtitle: 'Bend Top-Corner Shots · Win 50 Kč & Golden Boot Trophy!',
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'evans_hall' || id === 'fs') {
    audio?.playYawn?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    saveGameState(gameState);
    return {
      type: 'boring_lecture',
      id,
      title: t('interactions.fs.title'),
      subtitle: t('interactions.fs.subtitle'),
      icon: 'notebook',
      body: t('interactions.fs.body'),
      choices: [
        { id: 'coffee', label: t('interactions.fs.choice.coffee') },
        { id: 'doodle', label: t('interactions.fs.choice.doodle') },
        { id: 'nap', label: t('interactions.fs.choice.nap') },
      ],
      discovered: firstVisit,
      questResult,
    };
  }

  // 1. ALL WALKABLE FOOD / BOBA / COFFEE SHOPS (INCLUDING FREEHOUSE, GOURMET GHETTO & BERKELEY BOWL!)
  if (SHOP_MENUS[id]) {
    if (id === 'berkeley_bowl_market') {
      gameState.hasBerkeleyBowlGroceries = true;
    }
    audio?.playClick?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'shop',
      id,
      shop: SHOP_MENUS[id],
      discovered: firstVisit,
      questResult,
    };
  }

  // 2. DOWNTOWN BERKELEY BART / AC TRANSIT HUB
  if (id === 'bart_plaza') {
    audio?.playTransitChime?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'transit',
      id: 'bart_plaza',
      title: 'Downtown Berkeley BART & AC Transit',
      subtitle: '2160 Shattuck Ave · Free Rides with Your Cal 1 Card!',
      destinations: TRANSIT_DESTINATIONS,
      discovered: firstVisit,
      questResult,
    };
  }

  // 3. STUDENT DORMS (ENTER WALKABLE STUDIO HQ OR QUICK SLEEP!)
  if (DORM_INFO[id]) {
    const dorm = DORM_INFO[id];
    audio?.playClick?.();
    const hqTier = gameState.startup?.hqTier || 1;
    const canCook = Boolean(gameState.hasBerkeleyBowlGroceries);
    const cookNote = canCook
      ? '\n\n🍓 You also have fresh Berkeley Bowl produce ready to whip up a cozy late-night dorm snack (+15 Vibe)!'
      : '';
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    return {
      type: 'dorm_entry',
      id,
      dormName: dorm.name,
      isSkyDeck: false,
      hqTier,
      title: dorm.name,
      subtitle: `Studio HQ (Tier ${hqTier}) · ${formatDayLabel(timeInfo)}`,
      body: `${dorm.flavor}${cookNote}\n\nStep inside your cozy Startup Studio HQ to craft & refine creations, or sleep until 8:30 AM tomorrow!`,
      canCookGroceries: canCook,
      discovered: firstVisit,
      questResult,
    };
  }

  // 4. ATTEND CLASS AT ACADEMIC HALLS
  if (LECTURE_ROSTER[id]) {
    const hall = LECTURE_ROSTER[id];
    const effectiveCost = Math.round(hall.energyCost * getEnergyDrainMultiplier(gameState));
    if (gameState.mode !== 'free' && gameState.energy < effectiveCost) {
      audio?.playClick?.();
      return {
        type: 'event',
        id,
        title: `Too Sleepy for ${hall.name}!`,
        subtitle: 'Low Energy Warning',
        icon: 'coffee_latte',
        body: `You're running on ${Math.round(gameState.energy)}% Energy! Grab a Caffe Strada Mocha, Top Dog, or Boba — or take a cozy nap at your Dorm first.`,
        discovered: firstVisit,
      };
    }

    const studyBonus = (gameState.buffs?.studyTimer || 0) > 0 ? 0.05 : 0;
    const blessBonus = gameState.fourOhBlessed ? 0.03 : 0;
    const totalGpa = Number((hall.gpa + studyBonus + blessBonus).toFixed(2));

    if (gameState.mode !== 'free') addEnergy(gameState, -effectiveCost);
    addVibe(gameState, hall.vibeGain);
    addBucks(gameState, hall.bucks);
    addGpa(gameState, totalGpa);
    const credRes = addCredits(gameState, hall.credits);
    const xpEarned = hall.xpBonus || 20;
    const xpResult = addFounderXp(gameState, xpEarned, audio);
    if (hall.valuationBonus && gameState.startup) {
      gameState.startup.valuation = (gameState.startup.valuation || 1000) + hall.valuationBonus;
    }
    gameState.classesAttended = (gameState.classesAttended || 0) + 1;
    if (gameState.todayStats) gameState.todayStats.classesAttended = (gameState.todayStats.classesAttended || 0) + 1;

    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'attend_class', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);

    const line = pickRotatingLine(hall.lines, visits - 1);
    const buffNote = studyBonus > 0 ? ' (Coffee Study Focus Bonus!)' : '';
    const gradNote = (credRes.justReachedGraduation || questResult.graduationJustUnlocked)
      ? '\n\n🎓 YOU HIT 120 CREDITS! Head to Memorial Glade to claim your Berkeley Valley Diploma!'
      : '';

    return {
      type: 'event',
      id,
      title: `Class Attended · ${hall.name}`,
      subtitle: `+${hall.credits} Credits · +${totalGpa.toFixed(2)} GPA · +${formatKoruny(hall.bucks)} · +${xpEarned} XP`,
      icon: 'notebook',
      body: `${line}${buffNote}${gradNote}`,
      statsDelta: { credits: hall.credits, gpa: totalGpa, bucks: hall.bucks, energy: -effectiveCost, vibe: hall.vibeGain, xp: xpEarned },
      xpResult,
      discovered: firstVisit,
      questResult,
      graduationReady: gameState.graduationReady,
    };
  }

  // 5. STUDY AT LIBRARIES (DOE, MOFFITT/FSM, C.V. STARR) + FINALS WEEK MINIGAME!
  if (LIBRARY_SPOTS[id]) {
    const lib = LIBRARY_SPOTS[id];
    const effectiveCost = Math.round(lib.energyCost * getEnergyDrainMultiplier(gameState));
    if (gameState.mode !== 'free' && gameState.energy < effectiveCost) {
      audio?.playClick?.();
      return {
        type: 'event',
        id,
        title: `Need Caffeine Before Studying!`,
        subtitle: lib.name,
        icon: 'coffee_latte',
        body: `Your eyes are getting heavy (${Math.round(gameState.energy)}% Energy). Swing by Caffe Strada, 1951 Coffee, or Asha Tea House first!`,
        discovered: firstVisit,
      };
    }

    const studyBonus = (gameState.buffs?.studyTimer || 0) > 0 ? 0.05 : 0;
    const totalGpa = Number((lib.gpa + studyBonus).toFixed(2));

    if (gameState.mode !== 'free') addEnergy(gameState, -effectiveCost);
    addVibe(gameState, lib.vibeGain);
    addBucks(gameState, lib.bucks);
    addGpa(gameState, totalGpa);
    const credRes = addCredits(gameState, lib.credits);
    const xpResult = addFounderXp(gameState, 18, audio);
    gameState.studySessions = (gameState.studySessions || 0) + 1;
    if (gameState.todayStats) gameState.todayStats.studySessions = (gameState.todayStats.studySessions || 0) + 1;

    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'study', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);

    const line = pickRotatingLine(lib.lines, visits - 1);
    const gradNote = (credRes.justReachedGraduation || questResult.graduationJustUnlocked)
      ? '\n\n🎓 YOU HIT 120 CREDITS! Visit Memorial Glade to claim your Berkeley Valley Diploma!'
      : '';
    const finalsOption = (id === 'doe_library' || id === 'moffitt_fsm')
      ? { game: 'finals_week', label: '📚 Play Finals Week: Great Seat Hunt!' }
      : null;

    return {
      type: 'event',
      id,
      title: `Study Session · ${lib.name}`,
      subtitle: `+${lib.credits} Credits · +${totalGpa.toFixed(2)} GPA · +${formatKoruny(lib.bucks)} · +18 XP`,
      icon: 'notebook',
      body: `${line}${gradNote}`,
      statsDelta: { credits: lib.credits, gpa: totalGpa, bucks: lib.bucks, energy: -effectiveCost, vibe: lib.vibeGain, xp: 18 },
      minigameOption: finalsOption,
      xpResult,
      discovered: firstVisit,
      questResult,
      graduationReady: gameState.graduationReady,
    };
  }

  // 6. LIVE CAL EVENTS & ICONIC CENTERPIECES
  if (id === 'memorial_stadium') {
    addVibe(gameState, 30);
    gameState.spirit = (gameState.spirit || 0) + 12;
    addBucks(gameState, firstVisit ? 12 : 6);
    const xpResult = addFounderXp(gameState, 20, audio);
    audio?.playFightSongChord?.();
    audio?.playStadiumCheer?.();
    const questResult = checkQuestProgress(gameState, 'cal_event', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Game Day at California Memorial Stadium!',
      subtitle: 'GO BEARS! · +30 Vibe · +12 Golden Bear Spirit',
      icon: 'stadium',
      body: 'The Cal Marching Band blasts "Fight for California!" as the Golden Bears score a touchdown right in front of Tightwad Hill! Ready to take the field in the Big Game vs. Stanford for the Golden Axe?',
      statsDelta: { vibe: 30, spirit: 12, bucks: firstVisit ? 12 : 6, xp: 20 },
      minigameOption: { game: 'big_game', label: '🏈 Play Big Game vs. Stanford (Win the Axe!)' },
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'ciirc') {
    // Act III Demo Day at CIIRC — the pitch is the only path to the finale
    // (bible §1.6): interact opens the demo pitch; a passing pitch calls
    // triggerDemoDayFinale via main.js onComplete.
    if (gameState.startup?.demoDayReady && !gameState.startup?.demoDayCompleted) {
      const questResult = checkQuestProgress(gameState, 'visit', { id });
      finalizeQuestFeedback(questResult, audio);
      saveGameState(gameState);
      return {
        type: 'pitch_demo',
        id,
        title: t('interactions.ciirc.title'),
        subtitle: t('interactions.ciirc.subtitle'),
        icon: 'theater',
        body: t('interactions.ciirc.body'),
        discovered: firstVisit,
        questResult,
      };
    }

    addVibe(gameState, 30);
    gameState.spirit = (gameState.spirit || 0) + 10;
    addEnergy(gameState, 8);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: t('interactions.ciirc.title'),
      subtitle: t('interactions.ciirc.subtitle'),
      icon: 'theater',
      body: t('interactions.ciirc.body'),
      statsDelta: { vibe: 30, energy: 8, spirit: 10 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'campanile') {
    addVibe(gameState, 25);
    gameState.spirit = (gameState.spirit || 0) + 10;
    if (firstVisit) addCredits(gameState, 4);
    audio?.playTramBell?.(timeInfo.hour24);
    const questResult = checkQuestProgress(gameState, 'interact', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Sather Tower (The Campanile) · 307 ft!',
      subtitle: 'Carillon Belfry & Peregrine Falcons · +25 Vibe',
      icon: 'bell',
      body: 'You ride the vintage elevator up to the observation deck! Annie & Lou, Berkeley\'s beloved Peregrine Falcons, soar past the granite spire as the 61 bronze carillon bells ring out across San Francisco Bay!',
      statsDelta: { vibe: 25, spirit: 10, credits: firstVisit ? 4 : 0 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'rsf_haas_pavilion') {
    addVibe(gameState, 22);
    gameState.spirit = (gameState.spirit || 0) + 8;
    if (gameState.mode !== 'free') addEnergy(gameState, -6);
    addBucks(gameState, firstVisit ? 10 : 4);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'RSF & Haas Pavilion',
      subtitle: 'Cal Athletics & Rec Sports · +22 Vibe',
      icon: 'trophy',
      body: 'Swish! You sink a celebratory 3-pointer at Haas Pavilion and catch a pickup game at RSF. Nothing beats post-workout endorphins!',
      statsDelta: { vibe: 22, spirit: 8, bucks: firstVisit ? 10 : 4 },
      discovered: firstVisit,
      questResult,
    };
  }

  // 7. CAMPUS LORE MICRO-LANDMARKS & HISTORIC GEMS
  if (id === 'uc_seal') {
    return triggerUcSealStep(gameState, audio);
  }

  if (id === 'four_oh_ball') {
    const wasCursed = Boolean(gameState.ucSealCursed);
    const firstBlessing = !gameState.fourOhBlessed;
    gameState.ucSealCursed = false;
    gameState.fourOhBlessed = true;

    const gpaBoost = (wasCursed ? 0.05 : 0) + (firstBlessing ? 0.15 : 0.02);
    addGpa(gameState, gpaBoost);
    addVibe(gameState, 24);
    gameState.spirit = (gameState.spirit || 0) + 8;

    audio?.playBlessingChime?.();
    const questResult = checkQuestProgress(gameState, 'rub_four_oh_ball', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);

    const curseLine = wasCursed
      ? '✨ The UC Seal GPA Curse shatters into golden sparkles! '
      : '✨ Golden sparkles swirl off the warm Sierra granite sphere! ';
    return {
      type: 'event',
      id,
      title: 'The 4.0 Ball Blessing!',
      subtitle: `+${gpaBoost.toFixed(2)} GPA · Exam Luck Active`,
      icon: 'sparkles',
      body: `${curseLine}You give the 4.0 Ball a lucky spin on the Campanile steps. Your finals confidence surges — and you're now shielded against the UC Seal curse!`,
      statsDelta: { gpa: gpaBoost, vibe: 24, spirit: 8 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'big_c_hill') {
    addVibe(gameState, 40);
    gameState.spirit = (gameState.spirit || 0) + 20;
    addEnergy(gameState, 12);
    audio?.playDiplomaFanfare?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Summit of Charter Hill — The Big "C"!',
      subtitle: 'Panoramic Bay View · +40 Vibe · +20 Golden Bear Spirit',
      icon: 'hill',
      body: 'Painted gleaming California Gold since 1905! From here you can see the Campanile spire, lush Memorial Glade, Downtown Berkeley, and the sparkling San Francisco Bay stretching toward the Golden Gate!',
      statsDelta: { vibe: 40, energy: 12, spirit: 20 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'founders_rock') {
    addVibe(gameState, 18);
    gameState.spirit = (gameState.spirit || 0) + 8;
    if (firstVisit) addCredits(gameState, 4);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: "Founders' Rock (1860)",
      subtitle: 'Birthplace of UC Berkeley · +18 Vibe',
      icon: 'landmark',
      body: 'In April 1860, twelve founders stood on this mossy hillside boulder, looked west toward the Golden Gate, and dedicated this land to the University of California!',
      statsDelta: { vibe: 18, spirit: 8, credits: firstVisit ? 4 : 0 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'nl_parking') {
    const gpaGain = firstVisit ? 0.10 : 0.02;
    addGpa(gameState, gpaGain);
    addVibe(gameState, 18);
    if (firstVisit) addCredits(gameState, 6);
    audio?.playBlessingChime?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Nobel Laureate ("NL") Reserved Parking!',
      subtitle: `Iconic Cal Easter Egg · +${gpaGain.toFixed(2)} GPA`,
      icon: 'sparkles',
      body: 'Only at UC Berkeley does winning a Nobel Prize come with the ultimate campus perk: your very own blue-and-gold "NL" parking space right beside Physics Hall!',
      statsDelta: { gpa: gpaGain, vibe: 18, credits: firstVisit ? 6 : 0 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'memorial_glade') {
    const goal = gameState.graduationCredits || 120;
    if ((gameState.credits || 0) >= goal || gameState.startup?.demoDayReady) {
      gameState.graduated = true;
      gameState.graduationReady = true;
      audio?.playDiplomaFanfare?.();
      const questResult = checkQuestProgress(gameState, 'graduate', { id });
      saveGameState(gameState);
      return {
        type: 'diploma',
        id,
        title: 'Congratulations, Berkeley Valley Graduate!',
        subtitle: `Class of Fall · ${gameState.gpa.toFixed(2)} GPA · Go Bears!`,
        body: 'The Campanile carillon chimes in triumph across Memorial Glade! You\'ve completed your Berkeley Valley Founder & Graduation journey!',
        discovered: firstVisit,
        questResult,
      };
    }

    addVibe(gameState, 18);
    addEnergy(gameState, 12);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    const remaining = Math.max(0, goal - (gameState.credits || 0));
    return {
      type: 'event',
      id,
      title: 'Memorial Glade — Heart of Campus',
      subtitle: `${gameState.credits}/${goal} Credits · +18 Vibe · +12 Energy`,
      icon: 'leaf',
      body: `You stretch out on the sunlit emerald lawn while frisbees arc between Doe Library and C.V. Starr!\n\n🎓 Earn ${remaining} more Credits from classes, studying, and quests, then return right here to Memorial Glade to walk the stage & claim your Diploma!`,
      statsDelta: { vibe: 18, energy: 12 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'mlk_union') {
    addVibe(gameState, 12);
    addEnergy(gameState, 10);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'interact', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'MLK Jr. Student Union',
      subtitle: 'Cal Student Store & Bear\'s Lair · +12 Vibe · +10 Energy',
      icon: 'landmark',
      body: 'You browse Cal hoodies on the sunny terrace and grab a complimentary student-union granola bar while listening to acoustic guitar on Lower Sproul!',
      statsDelta: { vibe: 12, energy: 10 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'ludwigs_fountain') {
    addVibe(gameState, 16);
    addEnergy(gameState, 8);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: "Ludwig's Fountain",
      subtitle: 'Sproul Plaza · +16 Vibe · +8 Energy',
      icon: 'water',
      body: 'Sparkling fountain mist cools the afternoon air! Named after Ludwig, a friendly German Shorthaired Pointer who loved splashing right here in the 1960s.',
      statsDelta: { vibe: 16, energy: 8 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'south_hall') {
    const gpaBonus = firstVisit ? 0.05 : 0;
    if (gpaBonus) addGpa(gameState, gpaBonus);
    addVibe(gameState, 14);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'South Hall (1873)',
      subtitle: gpaBonus ? 'Oldest Campus Building · +0.05 GPA · +14 Vibe' : 'Oldest Campus Building · +14 Vibe',
      icon: 'landmark',
      body: 'Standing proudly since 1873 in warm red brick and slate Victorian gables, South Hall is home to the School of Information — a beloved jewel beside the Campanile!',
      statsDelta: { gpa: gpaBonus, vibe: 14 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'hearst_mining') {
    const gpaBonus = firstVisit ? 0.04 : 0;
    if (gpaBonus) addGpa(gameState, gpaBonus);
    addVibe(gameState, 16);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Hearst Memorial Mining Building',
      subtitle: 'Beaux-Arts Masterpiece & Mining Circle · +16 Vibe',
      icon: 'landmark',
      body: 'Deep terracotta eaves, triple arched granite doorways, and a cathedral-like skylit atrium overlooking the tranquil lily-rimmed Mining Circle.',
      statsDelta: { gpa: gpaBonus, vibe: 16 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'faculty_club') {
    addVibe(gameState, 18);
    addEnergy(gameState, 14);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'The Faculty Club',
      subtitle: 'Bernard Maybeck Redwood Lodge · +18 Vibe · +14 Energy',
      icon: 'leaf',
      body: 'Warm brown cedar shingles tucked into the redwoods of Faculty Glade — soft piano notes drift through the leaded-glass windows beside Strawberry Creek.',
      statsDelta: { vibe: 18, energy: 14 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'eucalyptus_grove') {
    addVibe(gameState, 15);
    addEnergy(gameState, 12);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Eucalyptus Grove & West Crescent',
      subtitle: 'North America\'s Tallest Hardwood Stand · +15 Vibe · +12 Energy',
      icon: 'leaf',
      body: 'Crisp eucalyptus scent fills the shaded forest path between Downtown BART and central campus as Strawberry Creek sparkles underneath the footbridge.',
      statsDelta: { vibe: 15, energy: 12 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'faculty_glade') {
    addVibe(gameState, 18);
    addEnergy(gameState, 12);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Faculty Glade',
      subtitle: 'Redwood Meadow & Strawberry Creek · +18 Vibe · +12 Energy',
      icon: 'leaf',
      body: 'Golden sunbeams slice through towering Coast Redwoods onto mossy stone bridges while bold Berkeley squirrels scamper across the meadow.',
      statsDelta: { vibe: 18, energy: 12 },
      discovered: firstVisit,
      questResult,
    };
  }

  // ---- Mega-Expansion Cultural Icons, Music Halls & Frat Row ----
  if (id === 'bampfa') {
    addVibe(gameState, 30);
    const gpaBonus = firstVisit ? 0.08 : 0.02;
    addGpa(gameState, gpaBonus);
    const xpResult = addFounderXp(gameState, 22, audio);
    const partnerResult = unlockShopPartner(gameState, 'bampfa', audio);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    const pNote = partnerResult?.unlocked
      ? `\n\n🤝 ${partnerResult.toast}`
      : partnerResult?.queuedProspect
        ? `\n\n💡 ${partnerResult.hint}`
        : '';
    return {
      type: 'event',
      id,
      title: 'BAMPFA · Art Museum & Film Archive',
      subtitle: `Oxford & Center · +30 Vibe · +${gpaBonus.toFixed(2)} GPA · +22 XP`,
      icon: 'sparkles',
      body: `Sunlight gleams across BAMPFA's sweeping curved silver facade! You wander contemporary galleries and catch an avant-garde film screening right across from BART.${pNote}`,
      statsDelta: { vibe: 30, gpa: gpaBonus, xp: 22 },
      partnerResult,
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'moes_books') {
    addVibe(gameState, 24);
    const gpaBonus = firstVisit ? 0.08 : 0.02;
    addGpa(gameState, gpaBonus);
    if (firstVisit) addCredits(gameState, 6);
    const xpResult = addFounderXp(gameState, 18, audio);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: "Moe's Books · Telegraph Ave Institution",
      subtitle: `4 Floors of Paperbacks · +24 Vibe · +${gpaBonus.toFixed(2)} GPA`,
      icon: 'notebook',
      body: 'Since 1959, Moe\'s Books has towered over Telegraph Ave! You discover a rare vintage industrial-design manual tucked beside classic Berkeley poetry.',
      statsDelta: { vibe: 24, gpa: gpaBonus, credits: firstVisit ? 6 : 0, xp: 18 },
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'amoeba_music') {
    addVibe(gameState, 32);
    gameState.spirit = (gameState.spirit || 0) + 10;
    const xpResult = addFounderXp(gameState, 16, audio);
    audio?.playGreekChords?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Amoeba Music · Telegraph Ave',
      subtitle: 'Legendary Vinyl & Indie Tunes · +32 Vibe · +10 Spirit',
      icon: 'music',
      body: 'Neon red-and-yellow lights buzz over endless bins of vinyl records, cassette tapes, and live East Bay indie bands playing an afternoon in-store set!',
      statsDelta: { vibe: 32, spirit: 10, xp: 16 },
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'zellerbach_hall') {
    addVibe(gameState, 30);
    gameState.spirit = (gameState.spirit || 0) + 10;
    const xpResult = addFounderXp(gameState, 18, audio);
    audio?.playGreekChords?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Zellerbach Hall · Cal Performances',
      subtitle: 'Lower Sproul Auditorium · +30 Vibe · +10 Spirit',
      icon: 'music',
      body: 'Warm auditorium lights dim inside Zellerbach Hall as a world-class orchestra and student comedy troupe bring Lower Sproul to its feet!',
      statsDelta: { vibe: 30, spirit: 10, xp: 18 },
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'hertz_morrison') {
    addVibe(gameState, 28);
    addEnergy(gameState, 12);
    const xpResult = addFounderXp(gameState, 15, audio);
    audio?.playGreekChords?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Morrison & Hertz Music Hall',
      subtitle: 'Acoustic Sanctuary by Faculty Glade · +28 Vibe · +12 Energy',
      icon: 'music',
      body: 'Cello harmonies and grand-piano arpeggios drift out through tall sunlit windows onto Faculty Glade — pure restorative magic between midterms!',
      statsDelta: { vibe: 28, energy: 12, xp: 15 },
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'piedmont_frat_row') {
    addVibe(gameState, 24);
    gameState.spirit = (gameState.spirit || 0) + 12;
    const bonus = firstVisit ? 12 : 4;
    addBucks(gameState, bonus);
    const xpResult = addFounderXp(gameState, 15, audio);
    audio?.playFightSongChord?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Piedmont Ave · Historic Greek Row',
      subtitle: `Big Game Spirit & Porch Banners · +24 Vibe · +${formatKoruny(bonus)}`,
      icon: 'stadium',
      body: 'Historic Craftsman & Colonial mansions along Piedmont Ave fly bright blue-and-gold "BEAT STANFURD!" banners while students cheer before heading up to Memorial Stadium!',
      statsDelta: { vibe: 24, spirit: 12, bucks: bonus, xp: 15 },
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  // Graceful fallback for any other custom landmark/prop
  const fallbackName = locName(target?.data ?? target) || id.replace(/_/g, ' ');
  addVibe(gameState, 10);
  audio?.playPickup?.();
  const questResult = checkQuestProgress(gameState, 'visit', { id });
  finalizeQuestFeedback(questResult, audio);
  saveGameState(gameState);
  return {
    type: 'event',
    id,
    title: fallbackName,
    subtitle: firstVisit ? t('interact.fallback.firstVisit') : t('interact.fallback.visit'),
    icon: 'landmark',
    body: t('interact.fallback.body').replace('{name}', fallbackName),
    statsDelta: { vibe: 10 },
    discovered: firstVisit,
    questResult,
  };
}

export function executeShopPurchase(gameState, itemId, audio) {
  if (!gameState || !itemId) {
    return { ok: false, reason: 'Invalid purchase' };
  }
  const item = ITEM_CATALOG[itemId];
  if (!item) {
    return { ok: false, reason: 'Item not found' };
  }

  const price = item.price || 0;
  const isFreeMode = gameState.mode === 'free';
  if (!isFreeMode && (gameState.bucks || 0) < price) {
    audio?.playClick?.();
    return {
      ok: false,
      reason: `Not enough funds! Need ${formatKoruny(price)} (you have ${formatKoruny(gameState.bucks || 0)}). Attend a class or play Campus Tag to earn more!`,
      item,
    };
  }

  if ((gameState.bucks || 0) >= price) {
    addBucks(gameState, -price);
  }

  const addedRes = addItem(gameState, itemId, 1);
  if (!addedRes.added) {
    return { ok: false, reason: addedRes.reason || 'Inventory full' };
  }

  // Track Berkeley Bowl grocery pickup for dorm cooking flavor
  if (itemId === 'berkeley_bowl_fruit') {
    gameState.hasBerkeleyBowlGroceries = true;
  }

  audio?.playPurchase?.();
  const questResult = checkQuestProgress(gameState, 'buy_item', {
    itemId,
    shopId: item.shopId,
    category: item.category,
  });

  // Check if purchasing from one of the Local Partner Shops wins a Startup Partnership!
  let partnerResult = null;
  if (item.shopId) {
    const pRes = unlockShopPartner(gameState, item.shopId, audio);
    if (pRes?.partner) partnerResult = pRes;
  }
  const milestoneResult = evaluateMilestones(gameState, audio);

  finalizeQuestFeedback(questResult, audio);
  saveGameState(gameState);

  const itemName = item?.nameKey ? t(item.nameKey) : item.name;
  const baseToast = t('shop.purchase.toast').replace('{item}', itemName);
  const toast = partnerResult?.unlocked
    ? `${baseToast} ${partnerResult.toast}`
    : baseToast;

  return {
    ok: true,
    item,
    slotIndex: addedRes.slotIndex,
    bucksRemaining: gameState.bucks,
    questResult,
    partnerResult,
    milestoneResult,
    toast,
  };
}

export function executeTransitTrip(gameState, destId, audio) {
  if (!gameState || !destId) {
    return { ok: false, reason: 'Invalid destination' };
  }
  const dest = TRANSIT_DESTINATIONS.find((d) => d.id === destId);
  if (!dest) {
    return { ok: false, reason: 'Unknown transit stop' };
  }

  // Advance clock gently for the quick East Bay bus/BART hop
  gameState.timeMinutes = (gameState.timeMinutes || 570) + (dest.travelMinutes || 15);
  addVibe(gameState, dest.vibeGain || 15);
  gameState.spirit = (gameState.spirit || 0) + (dest.spiritGain || 5);
  gameState.transitTrips = (gameState.transitTrips || 0) + 1;
  discoverLandmark(gameState, dest.id);

  audio?.playTransitChime?.();
  const questResult = checkQuestProgress(gameState, 'transit', { destId: dest.id });
  const milestoneResult = evaluateMilestones(gameState, audio);
  finalizeQuestFeedback(questResult, audio);
  saveGameState(gameState);

  return {
    ok: true,
    type: 'transit',
    destination: dest,
    questResult,
    milestoneResult,
    toast: t('transit.trip.toast')
      .replace('{name}', dest.nameKey ? t(dest.nameKey) : dest.name)
      .replace('{line}', dest.lineKey ? t(dest.lineKey) : dest.line)
      .replace('{vibe}', String(dest.vibeGain)),
  };
}

// Fuzzy match between roster favoriteFood keys (e.g. 'asha_boba', 'top_dog', 'sliver_pizza')
// and canonical ITEM_CATALOG IDs (e.g. 'asha_matcha', 'top_dog_frank', 'sliver_slice')
function isFavoriteFoodMatch(itemId, npcFavorite) {
  if (!itemId || !npcFavorite) return false;
  const fav = String(npcFavorite).toLowerCase();
  const id = String(itemId).toLowerCase();
  if (fav === id) return true;

  const aliases = {
    top_dog_frank: ['top_dog', 'topdog', 'hotdog', 'frank'],
    asha_matcha: ['asha', 'matcha', 'asha_boba'],
    chicha_boba: ['chicha', 'teapresso', 'boba'],
    strada_latte: ['strada', 'coffee', 'latte', 'mocha', 'espresso'],
    sliver_slice: ['sliver', 'sliver_pizza', 'green_sauce'],
    jupiter_pizza: ['jupiter', 'flatbread'],
    mezzo_salad: ['mezzo', 'salad'],
    gypsys_pasta: ['gypsy', 'pasta'],
    marugame_udon: ['marugame', 'udon'],
    heytea_grape: ['heytea', 'grape'],
    lavals_pizza: ['laval', 'lavals'],
    northside_burrito: ['northside', 'burrito'],
    berkeley_bowl_fruit: ['berkeley_bowl', 'strawberr', 'fruit', 'produce'],
    cheese_board_slice: ['cheese_board', 'cheeseboard'],
  };

  const keys = aliases[id] || [];
  return keys.some((k) => fav.includes(k));
}

export function executeGiftNpc(gameState, npc, slotIndex, audio) {
  if (!gameState || !npc) {
    return { ok: false, reason: 'No recipient selected' };
  }

  const idx = Number.isFinite(slotIndex) ? slotIndex : (gameState.selectedSlot || 0);
  const slot = Array.isArray(gameState.hotbar) ? gameState.hotbar[idx] : null;
  if (!slot || !slot.itemId) {
    audio?.playClick?.();
    return {
      ok: false,
      reason: 'Select a food, boba, or snack in your hotbar first before gifting!',
    };
  }

  const item = ITEM_CATALOG[slot.itemId];
  if (!item || item.isTool || !item.consumable) {
    audio?.playClick?.();
    return {
      ok: false,
      reason: `You can't gift your ${item?.name || 'tool'}! Pick up boba, Top Dog, or Berkeley Bowl berries to share!`,
    };
  }

  // Consume 1 gift item from hotbar
  removeItem(gameState, idx, 1);

  const isLegendary = Boolean(item.isLegendaryGift);
  const isBeloved = Boolean(item.isBelovedGift);
  const isNpcFav = isFavoriteFoodMatch(item.id, npc.favoriteFood);
  const isLoved = isLegendary || isBeloved || isNpcFav;

  const basePts = item.giftPoints || 95;
  const points = isLegendary ? 190 : isLoved ? Math.max(150, basePts + 45) : basePts;

  const friendRes = addFriendship(gameState, npc.id, points);
  addVibe(gameState, isLoved ? 16 : 10);
  gameState.giftsGiven = (gameState.giftsGiven || 0) + 1;
  if (!gameState.giftedToday) gameState.giftedToday = {};
  gameState.giftedToday[npc.id] = (gameState.giftedToday[npc.id] || 0) + 1;

  if (isLoved) {
    audio?.playBlessingChime?.();
  } else {
    audio?.playPickup?.();
  }

  const questResult = checkQuestProgress(gameState, 'gift_npc', {
    npc,
    itemId: item.id,
    item,
    zone: npc.zone,
  });
  finalizeQuestFeedback(questResult, audio);
  saveGameState(gameState);

  const npcName = localNpcName(npc) || 'Friend';
  let reactionLine;
  if (isLegendary) {
    const itemName = item?.nameKey ? t(item.nameKey) : item.name;
    reactionLine = L(`Počkej — je to ${itemName}?! Tohle je víc než jen dárek — jsi můj nejoblíbenější student!`, `Wait — is that ${itemName}?! This is more than a gift — you are my favorite student!`);
  } else if (isNpcFav) {
    reactionLine = L(`OMG!! Jak jsi tušil, že mi ${itemName} je nejoblíbenější v Dejvicích?! Učinil jsi mi tento den skvělým!`, `OMG!! How did you know ${itemName} is my absolute favorite in Dejvice?! You totally made my whole week!`);
  } else if (isBeloved) {
    reactionLine = L(`Koblihy z naší kavárny?! To je radost — děkuji mockrát!!`, `Coffee from our campus cafe?! This is joy — thank you so much!!`);
  } else {
    reactionLine = L(`Wow, ${itemName} pro mě?! Děkuji — je to tolik důležité!`, `Wow, ${itemName} for me?! Thank you — that is so thoughtful!`);
  }

  return {
    ok: true,
    tier: isLoved ? 'loved' : 'liked',
    item,
    points: friendRes.delta,
    totalPoints: friendRes.points,
    hearts: friendRes.hearts,
    leveledUp: friendRes.leveledUp,
    reactionLine,
    toast: friendRes.leveledUp
      ? L(`❤️ ${npcName} miloval: ${item.shortNameKey ? t(item.shortNameKey) : item.shortName}! Přátelství: ${friendRes.hearts}`, `❤️ ${npcName} loved: ${item.shortNameKey ? t(item.shortNameKey) : item.shortName}! Friendship: ${friendRes.hearts}`)
      : L(`💛 Získal ${item.shortNameKey ? t(item.shortNameKey) : item.shortName} od ${npcName} (+${friendRes.delta} přátelství)!`, `💛 ${item.shortNameKey ? t(item.shortNameKey) : item.shortName} given to ${npcName} (+${friendRes.delta} Friendship)!`),
    questResult,
  };
}
