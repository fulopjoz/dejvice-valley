// Berkeley Valley — Iconic Stardew Valley HUD, Pixel Item Icons & Touch Controls
// Top-right wooden Clock/Weather/GPA/Credits/Bucks plaque, bottom-right vertical E/V bars,
// bottom-center 9-slot wooden hotbar, top-left quest scroll + Oski Bear Radar,
// sliding neighborhood zone banner, toasts, floating world text, photo mode & mobile stick.

import { ITEM_CATALOG, getTimeOfDayInfo } from '../gameplay/state.js';
import { getActiveQuests } from '../gameplay/quests.js';
import { t, onChange, formatDayLabel, formatTagBanner } from '../i18n.js';

// ============================================================================
// Crisp 16x16 Pixel-Art Item Icons (cached onto offscreen canvases)
// ============================================================================

const itemIconCache = new Map();

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function buildItemIconBuffer(iconKey) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const OUT = '#3b1e0e';

  switch (iconKey) {
    case 'hotdog': {
      // Top Dog Garlic Frank in golden bun + mustard squiggle
      px(ctx, 2, 7, 12, 6, OUT);
      px(ctx, 3, 8, 10, 4, '#e5a952');
      px(ctx, 3, 8, 10, 1, '#f8cc7c');
      // Frankfurter sausage
      px(ctx, 1, 5, 14, 5, OUT);
      px(ctx, 2, 6, 12, 3, '#b84228');
      px(ctx, 3, 6, 10, 1, '#df6b46');
      // Mustard squiggle
      px(ctx, 4, 7, 2, 1, '#ffd23f');
      px(ctx, 7, 6, 2, 1, '#ffd23f');
      px(ctx, 10, 7, 2, 1, '#ffd23f');
      // Lower bun rim
      px(ctx, 3, 10, 10, 2, '#d4903e');
      px(ctx, 4, 11, 8, 1, '#f2be6b');
      break;
    }

    case 'matcha_boba': {
      // Straw
      px(ctx, 8, 1, 2, 4, '#246632');
      px(ctx, 9, 1, 1, 3, '#52a85a');
      // Cup lid
      px(ctx, 3, 4, 10, 2, OUT);
      px(ctx, 4, 4, 8, 1, '#f4f0e6');
      // Cup body
      px(ctx, 4, 6, 8, 9, OUT);
      px(ctx, 5, 6, 6, 8, '#f6eedc');
      // Matcha green upper layer
      px(ctx, 5, 6, 6, 4, '#5fa83d');
      px(ctx, 5, 6, 2, 3, '#88cf5f');
      // Milk middle + boba pearls
      px(ctx, 5, 10, 6, 4, '#f0e2c4');
      px(ctx, 5, 12, 2, 2, '#301d14');
      px(ctx, 8, 12, 2, 2, '#301d14');
      px(ctx, 6, 11, 2, 1, '#4a2e20');
      break;
    }

    case 'teapresso_boba': {
      // Gold-striped straw
      px(ctx, 7, 1, 2, 4, '#b87616');
      px(ctx, 8, 1, 1, 3, '#fdb515');
      // Cup lid
      px(ctx, 3, 4, 10, 2, OUT);
      px(ctx, 4, 4, 8, 1, '#fff6e0');
      // Cup body
      px(ctx, 4, 6, 8, 9, OUT);
      px(ctx, 5, 6, 6, 2, '#fff0cc'); // crema foam
      px(ctx, 5, 8, 6, 6, '#c78344'); // oolong milk tea
      px(ctx, 5, 8, 2, 5, '#df9e5c'); // highlight
      // Pearls
      px(ctx, 5, 12, 2, 2, '#2d180e');
      px(ctx, 8, 12, 2, 2, '#2d180e');
      px(ctx, 7, 11, 2, 1, '#3d2215');
      break;
    }

    case 'coffee_latte': {
      // Steam wisps
      px(ctx, 6, 1, 1, 2, '#e8e0d0');
      px(ctx, 9, 2, 1, 2, '#e8e0d0');
      // Lid
      px(ctx, 3, 4, 10, 2, OUT);
      px(ctx, 4, 4, 8, 1, '#f4efe6');
      // Cup + kraft sleeve
      px(ctx, 4, 6, 8, 9, OUT);
      px(ctx, 5, 6, 6, 8, '#efe5d1');
      px(ctx, 5, 8, 6, 4, '#9e6234');
      px(ctx, 6, 9, 4, 2, '#c4834b');
      px(ctx, 7, 9, 2, 2, '#fdb515'); // tiny Strada emblem
      break;
    }

    case 'pizza_green': {
      // Sliver sourdough slice + iconic bright-green sauce
      px(ctx, 2, 2, 12, 3, OUT);
      px(ctx, 3, 3, 10, 2, '#cf8844'); // sourdough crust
      px(ctx, 4, 3, 8, 1, '#eab167');
      // Triangle body
      for (let row = 0; row < 9; row++) {
        const inset = Math.floor(row * 0.5);
        const w = Math.max(2, 10 - inset * 2);
        px(ctx, 3 + inset - 1, 5 + row, w + 2, 1, OUT);
        px(ctx, 3 + inset, 5 + row, w, 1, '#f7cd54');
      }
      // Bright green sauce & veggies
      px(ctx, 5, 6, 2, 2, '#4cc443');
      px(ctx, 9, 6, 2, 1, '#4cc443');
      px(ctx, 7, 8, 2, 2, '#39a834');
      px(ctx, 6, 10, 2, 1, '#68de59');
      px(ctx, 8, 6, 1, 1, '#d94c38');
      break;
    }

    case 'woodfire_pizza': {
      // Round Jupiter wood-fired flatbread
      px(ctx, 3, 2, 10, 12, OUT);
      px(ctx, 2, 3, 12, 10, OUT);
      px(ctx, 3, 3, 10, 10, '#c2793a');
      px(ctx, 4, 4, 8, 8, '#f0bc4d');
      // Charred wood-fire spots
      px(ctx, 3, 5, 1, 2, '#5c331a');
      px(ctx, 11, 9, 1, 2, '#5c331a');
      // Tomato + basil
      px(ctx, 5, 5, 2, 2, '#d43f2d');
      px(ctx, 9, 6, 2, 2, '#d43f2d');
      px(ctx, 6, 9, 2, 2, '#d43f2d');
      px(ctx, 8, 8, 2, 2, '#3d993b');
      px(ctx, 5, 8, 1, 1, '#5bc454');
      break;
    }

    case 'salad_bowl': {
      // Mountainous emerald greens
      px(ctx, 3, 3, 10, 5, OUT);
      px(ctx, 4, 4, 8, 4, '#59b543');
      px(ctx, 5, 3, 6, 2, '#7fd95b');
      px(ctx, 5, 5, 2, 1, '#e8483c'); // cherry tomato
      px(ctx, 9, 4, 2, 1, '#ffd052'); // crouton
      px(ctx, 7, 6, 2, 1, '#e8483c');
      // Wooden bowl
      px(ctx, 2, 8, 12, 5, OUT);
      px(ctx, 3, 9, 10, 3, '#a86434');
      px(ctx, 4, 9, 8, 1, '#cf884a');
      px(ctx, 4, 12, 8, 2, OUT);
      px(ctx, 5, 12, 6, 1, '#854922');
      break;
    }

    case 'pasta_bowl': {
      // Creamy garlic-tomato pasta dome
      px(ctx, 3, 4, 10, 5, OUT);
      px(ctx, 4, 5, 8, 4, '#f2c166');
      px(ctx, 5, 4, 6, 2, '#e3643b'); // marinara blush
      px(ctx, 7, 4, 2, 1, '#4db046'); // basil
      // White ceramic bowl
      px(ctx, 2, 8, 12, 5, OUT);
      px(ctx, 3, 9, 10, 3, '#f7f2e8');
      px(ctx, 4, 11, 8, 1, '#d6cfc2');
      px(ctx, 4, 12, 8, 2, OUT);
      px(ctx, 5, 12, 6, 1, '#003262');
      break;
    }

    case 'udon_bowl': {
      // Chopsticks across top
      px(ctx, 2, 2, 12, 1, '#c98842');
      px(ctx, 3, 4, 11, 1, '#b57431');
      // Steaming noodles + egg + beef
      px(ctx, 3, 5, 10, 4, OUT);
      px(ctx, 4, 6, 8, 3, '#c98c44'); // broth
      px(ctx, 5, 6, 4, 2, '#fff5db'); // udon
      px(ctx, 9, 6, 2, 2, '#ffbc2e'); // yolk
      px(ctx, 6, 7, 2, 1, '#4ca846'); // scallion
      // Dark lacquer bowl
      px(ctx, 2, 8, 12, 6, OUT);
      px(ctx, 3, 9, 10, 4, '#36272b');
      px(ctx, 3, 9, 10, 1, '#c73a2c'); // red rim
      px(ctx, 4, 13, 8, 2, OUT);
      break;
    }

    case 'grape_tea': {
      // Straw
      px(ctx, 8, 1, 2, 4, '#242228');
      // Cup
      px(ctx, 3, 4, 10, 2, OUT);
      px(ctx, 4, 4, 8, 1, '#ffffff');
      px(ctx, 4, 6, 8, 9, OUT);
      // Cheese foam top
      px(ctx, 5, 6, 6, 3, '#fff9eb');
      // Kyoho purple grape slush
      px(ctx, 5, 9, 6, 5, '#8642a8');
      px(ctx, 5, 9, 2, 4, '#ad66cf');
      px(ctx, 8, 12, 2, 2, '#542170');
      break;
    }

    case 'pizza_slice': {
      // Classic La Val's pepperoni slice
      px(ctx, 2, 2, 12, 3, OUT);
      px(ctx, 3, 3, 10, 2, '#d4873b');
      for (let row = 0; row < 9; row++) {
        const inset = Math.floor(row * 0.5);
        const w = Math.max(2, 10 - inset * 2);
        px(ctx, 3 + inset - 1, 5 + row, w + 2, 1, OUT);
        px(ctx, 3 + inset, 5 + row, w, 1, '#f7c548');
      }
      px(ctx, 5, 6, 2, 2, '#c93228');
      px(ctx, 9, 6, 2, 2, '#c93228');
      px(ctx, 7, 9, 2, 2, '#c93228');
      break;
    }

    case 'burrito': {
      // Diagonal foil-wrapped Northside burrito
      px(ctx, 2, 6, 12, 7, OUT);
      px(ctx, 3, 7, 10, 5, '#e6be83'); // tortilla
      px(ctx, 3, 7, 10, 1, '#f7d8a6');
      // Foil bottom half
      px(ctx, 3, 10, 10, 2, '#bcc6cf');
      px(ctx, 4, 11, 8, 1, '#929ea8');
      // Filling peek on right
      px(ctx, 11, 7, 2, 3, '#ffe066'); // egg
      px(ctx, 11, 8, 1, 2, '#57b849'); // avocado
      px(ctx, 12, 9, 1, 1, '#d94534'); // salsa
      break;
    }

    case 'strawberries': {
      // Two plump heirloom Berkeley Bowl strawberries
      // Back berry
      px(ctx, 7, 3, 6, 7, OUT);
      px(ctx, 8, 4, 4, 5, '#d92b3a');
      px(ctx, 8, 3, 4, 2, '#44a83b');
      // Front berry
      px(ctx, 3, 5, 8, 9, OUT);
      px(ctx, 4, 7, 6, 6, '#e83444');
      px(ctx, 5, 12, 4, 1, '#c21f2e');
      px(ctx, 4, 6, 6, 2, '#4ec244');
      px(ctx, 6, 5, 2, 1, '#2f8228');
      // Golden seeds & sheen
      px(ctx, 5, 8, 1, 1, '#ffe37a');
      px(ctx, 8, 8, 1, 1, '#ffe37a');
      px(ctx, 6, 10, 1, 1, '#ffe37a');
      px(ctx, 8, 11, 1, 1, '#ffe37a');
      px(ctx, 5, 9, 1, 1, '#ff9aa3');
      break;
    }

    case 'cheese_board': {
      // Legendary Cheese Board slice + sparkle
      px(ctx, 2, 3, 11, 3, OUT);
      px(ctx, 3, 4, 9, 2, '#d48d42');
      for (let row = 0; row < 8; row++) {
        const inset = Math.floor(row * 0.5);
        const w = Math.max(2, 9 - inset * 2);
        px(ctx, 3 + inset - 1, 6 + row, w + 2, 1, OUT);
        px(ctx, 3 + inset, 6 + row, w, 1, '#ffd24d');
      }
      px(ctx, 5, 7, 2, 1, '#54c447'); // herb/jalapeno
      px(ctx, 8, 7, 2, 2, '#fff4b8'); // corn/feta
      px(ctx, 6, 9, 2, 1, '#54c447');
      // Golden star sparkle
      px(ctx, 13, 1, 1, 3, '#ffe46b');
      px(ctx, 12, 2, 3, 1, '#ffe46b');
      break;
    }

    case 'notebook': {
      // Cal Blue spiral notebook with Gold C
      px(ctx, 3, 1, 11, 14, OUT);
      px(ctx, 4, 2, 9, 12, '#003262');
      px(ctx, 4, 2, 2, 12, '#0b4780');
      // Spiral binding rings
      px(ctx, 2, 3, 2, 1, '#d8e0e8');
      px(ctx, 2, 6, 2, 1, '#d8e0e8');
      px(ctx, 2, 9, 2, 1, '#d8e0e8');
      px(ctx, 2, 12, 2, 1, '#d8e0e8');
      // Gold "C" badge
      px(ctx, 7, 5, 4, 1, '#fdb515');
      px(ctx, 7, 6, 1, 4, '#fdb515');
      px(ctx, 7, 10, 4, 1, '#fdb515');
      break;
    }

    case 'scooter': {
      // Cal Blue & Gold electric campus scooter
      // Handlebar & stem
      px(ctx, 10, 2, 3, 2, OUT);
      px(ctx, 11, 2, 2, 1, '#fdb515');
      px(ctx, 10, 4, 2, 7, OUT);
      px(ctx, 10, 4, 1, 6, '#1a5a96');
      // Headlamp
      px(ctx, 12, 4, 2, 2, '#ffe878');
      // Deck
      px(ctx, 3, 10, 9, 2, OUT);
      px(ctx, 4, 10, 7, 1, '#fdb515');
      // Wheels
      px(ctx, 2, 11, 3, 3, OUT);
      px(ctx, 3, 12, 1, 1, '#d8e2eb');
      px(ctx, 10, 11, 3, 3, OUT);
      px(ctx, 11, 12, 1, 1, '#d8e2eb');
      break;
    }

    // 8 Cozy Berkeley Startup Craft Blueprint Pixel Icons
    case 'riso_zine': {
      // Berkeley Indie Risograph Zine booklet (coral/cyan print + Cal gold star)
      px(ctx, 2, 2, 12, 12, OUT);
      px(ctx, 3, 3, 10, 10, '#f7ebd2');
      px(ctx, 3, 3, 3, 10, '#e35d52'); // coral spine print
      px(ctx, 6, 3, 7, 4, '#44a8c7');  // cyan riso sky header
      px(ctx, 8, 5, 3, 3, '#fdb515');  // golden starburst
      px(ctx, 7, 9, 5, 1, '#003262');
      px(ctx, 7, 11, 4, 1, '#6e4528');
      break;
    }

    case 'boba_coaster': {
      // Smart Boba Coaster (glowing Cal Blue LED ring + gold pearl center)
      px(ctx, 3, 4, 10, 9, OUT);
      px(ctx, 2, 5, 12, 7, OUT);
      px(ctx, 3, 5, 10, 7, '#003262');
      px(ctx, 4, 6, 8, 5, '#1c65a8');
      px(ctx, 5, 7, 6, 3, '#fdb515'); // glowing LED ring
      px(ctx, 6, 8, 4, 1, '#fff3b8');
      // Tiny wifi/heat pulse arcs above
      px(ctx, 6, 2, 4, 1, '#75e2ff');
      px(ctx, 7, 1, 2, 1, '#ffe67a');
      break;
    }

    case 'solar_lamp': {
      // Campanile Solar Study Lamp (solar base + granite shaft + warm amber glow)
      px(ctx, 5, 1, 6, 6, OUT);
      px(ctx, 6, 2, 4, 4, '#ffe57a'); // warm lantern shade
      px(ctx, 7, 3, 2, 2, '#fffbe0');
      px(ctx, 6, 7, 4, 5, OUT);
      px(ctx, 7, 7, 2, 5, '#e6dfd0'); // granite tower stem
      px(ctx, 3, 11, 10, 4, OUT);
      px(ctx, 4, 12, 8, 2, '#1d568c'); // solar cell base
      px(ctx, 6, 12, 1, 2, '#62b3f5');
      px(ctx, 9, 12, 1, 2, '#62b3f5');
      break;
    }

    case 'bearmap_app': {
      // BearMap & TopDog Radar Smartphone App
      px(ctx, 4, 1, 8, 14, OUT);
      px(ctx, 5, 2, 6, 12, '#1e2c3d');
      px(ctx, 5, 3, 6, 9, '#62b350'); // Memorial Glade map screen
      px(ctx, 5, 6, 6, 2, '#d6b078'); // Sather Rd
      px(ctx, 7, 4, 2, 2, '#fdb515'); // golden pin
      px(ctx, 8, 9, 2, 2, '#e3493b'); // Top Dog blip
      px(ctx, 7, 13, 2, 1, '#9fb6cc');
      break;
    }

    case 'matcha_kit': {
      // Artisan Matcha Brew Kit (chawan bowl + bamboo whisk)
      px(ctx, 9, 1, 4, 7, OUT);
      px(ctx, 10, 2, 2, 5, '#dfb062'); // bamboo whisk
      px(ctx, 2, 6, 11, 8, OUT);
      px(ctx, 3, 7, 9, 2, '#68bd44');  // frothy Uji matcha
      px(ctx, 4, 7, 4, 1, '#9ae86b');
      px(ctx, 3, 9, 9, 4, '#594a42');  // stoneware chawan
      px(ctx, 4, 10, 7, 1, '#8c7466');
      break;
    }

    case 'squirrel_box': {
      // Anti-Squirrel Titanium Bento Lunchbox
      px(ctx, 2, 4, 12, 10, OUT);
      px(ctx, 3, 5, 10, 8, '#003262');
      px(ctx, 3, 5, 10, 3, '#1e5c99'); // lid
      px(ctx, 6, 3, 4, 2, OUT);        // handle
      px(ctx, 7, 4, 2, 1, '#fdb515');
      px(ctx, 6, 7, 4, 3, '#fdb515'); // steel latch
      px(ctx, 7, 8, 2, 1, '#fff3b8');
      px(ctx, 4, 10, 8, 1, '#4b8ac7');
      break;
    }

    case 'lofi_synth': {
      // Doe Stacks Lo-Fi Pocket Synth (wood cheeks + glowing pads + keys)
      px(ctx, 1, 4, 14, 9, OUT);
      px(ctx, 2, 5, 2, 7, '#a86434');  // left wood cheek
      px(ctx, 12, 5, 2, 7, '#a86434'); // right wood cheek
      px(ctx, 4, 5, 8, 7, '#2d3748');  // synth body
      px(ctx, 5, 6, 2, 2, '#ff8e3c');  // glowing pad 1
      px(ctx, 8, 6, 3, 2, '#6be072');  // mini OLED waveform
      // Ivory keys
      px(ctx, 4, 9, 8, 3, '#faf4e6');
      px(ctx, 5, 9, 1, 2, '#2d3748');
      px(ctx, 8, 9, 1, 2, '#2d3748');
      px(ctx, 10, 9, 1, 2, '#2d3748');
      // Floating note
      px(ctx, 11, 1, 2, 2, '#fdb515');
      break;
    }

    case 'golden_carillon': {
      // Mini Campanile Carillon Speaker (golden bell tower + soundwaves)
      px(ctx, 6, 1, 4, 3, OUT);
      px(ctx, 7, 2, 2, 1, '#ffe87a'); // spire
      px(ctx, 4, 4, 8, 10, OUT);
      px(ctx, 5, 5, 6, 8, '#fdb515'); // golden carillon body
      px(ctx, 6, 5, 2, 8, '#ffe680');
      px(ctx, 6, 7, 4, 3, '#003262'); // speaker belfry grill
      px(ctx, 7, 8, 2, 1, '#fff6cc');
      // Soundwave sparkles
      px(ctx, 2, 6, 1, 4, '#ffe67a');
      px(ctx, 13, 6, 1, 4, '#ffe67a');
      px(ctx, 1, 7, 1, 2, '#73d6ff');
      px(ctx, 14, 7, 1, 2, '#73d6ff');
      break;
    }

    // Mega-Expansion 3D-Printed Blueprints & New Berkeley Food Icons
    case 'oski_figurine': {
      // Articulated 3D-Printed Oski Figurine
      px(ctx, 4, 2, 3, 3, OUT);
      px(ctx, 9, 2, 3, 3, OUT);
      px(ctx, 5, 3, 1, 1, '#c98848');
      px(ctx, 10, 3, 1, 1, '#c98848');
      px(ctx, 4, 4, 8, 5, OUT);
      px(ctx, 5, 5, 6, 3, '#c98848');
      px(ctx, 6, 6, 4, 2, '#f0d3a8');
      px(ctx, 4, 9, 8, 6, OUT);
      px(ctx, 5, 10, 6, 4, '#fdb515'); // Cal cardigan
      px(ctx, 7, 10, 2, 4, '#003262');
      break;
    }

    case 'cal_keycaps': {
      // Custom 3D-Printed Cal Blue & Gold Mechanical Keycaps
      px(ctx, 1, 5, 6, 7, OUT);
      px(ctx, 2, 6, 4, 5, '#003262');
      px(ctx, 3, 7, 2, 2, '#fdb515');
      px(ctx, 8, 4, 7, 8, OUT);
      px(ctx, 9, 5, 5, 6, '#fdb515');
      px(ctx, 10, 6, 3, 3, '#003262');
      px(ctx, 11, 7, 1, 1, '#ffe680');
      break;
    }

    case 'carbon_drone':
    case 'drone_frame':
    case 'daydream_cad': {
      // Carbon Cal Quad-Drone Frame
      px(ctx, 2, 3, 4, 2, '#62b3f5');
      px(ctx, 10, 3, 4, 2, '#62b3f5');
      px(ctx, 2, 11, 4, 2, '#62b3f5');
      px(ctx, 10, 11, 4, 2, '#62b3f5');
      px(ctx, 3, 4, 10, 8, OUT);
      px(ctx, 4, 5, 8, 6, '#2d3748');
      px(ctx, 6, 6, 4, 4, '#fdb515');
      px(ctx, 7, 7, 2, 2, '#003262');
      break;
    }

    case 'pretzel': {
      // Freehouse Garlic Pretzel
      px(ctx, 2, 3, 12, 10, OUT);
      px(ctx, 3, 4, 10, 8, '#c77a32');
      px(ctx, 5, 6, 2, 3, '#f8e7c4');
      px(ctx, 9, 6, 2, 3, '#f8e7c4');
      px(ctx, 7, 9, 2, 2, '#f8e7c4');
      // Coarse salt flakes
      px(ctx, 4, 5, 1, 1, '#fffaf0');
      px(ctx, 8, 5, 1, 1, '#fffaf0');
      px(ctx, 11, 7, 1, 1, '#fffaf0');
      break;
    }

    case 'ramen': {
      // Bear's / BanSho / Ippudo Ramen Bowl
      px(ctx, 3, 4, 10, 4, OUT);
      px(ctx, 4, 5, 8, 3, '#e8bc66');
      px(ctx, 5, 5, 2, 2, '#fff5e0'); // naruto/egg
      px(ctx, 8, 5, 3, 2, '#b84b34'); // chashu
      px(ctx, 2, 8, 12, 6, OUT);
      px(ctx, 3, 9, 10, 4, '#b83228');
      px(ctx, 3, 9, 10, 1, '#fdb515');
      break;
    }

    case 'cheesesteak':
    case 'gyro': {
      // IB's Cheesesteak / Cal Gyro
      px(ctx, 1, 5, 14, 7, OUT);
      px(ctx, 2, 6, 12, 5, '#e8be76');
      px(ctx, 3, 6, 10, 2, '#7d4426');
      px(ctx, 4, 7, 8, 2, '#ffd65c');
      px(ctx, 6, 6, 2, 1, '#58b849');
      break;
    }

    default: {
      // Cozy golden star pouch fallback
      px(ctx, 4, 3, 8, 10, OUT);
      px(ctx, 5, 4, 6, 8, '#fdb515');
      px(ctx, 6, 5, 4, 4, '#ffe68c');
      break;
    }
  }

  return c;
}

export function drawItemIconToCanvas(targetCanvas, iconKey) {
  if (!targetCanvas) return;
  const key = iconKey || 'default';
  let buf = itemIconCache.get(key);
  if (!buf) {
    buf = buildItemIconBuffer(key);
    itemIconCache.set(key, buf);
  }
  const ctx = targetCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  ctx.drawImage(buf, 0, 0, targetCanvas.width, targetCanvas.height);
}

// ============================================================================
// Crisp 16x16 Pixel-Art Weather Icons
// ============================================================================

export function drawWeatherIconToCanvas(targetCanvas, weather = 'sunny', isNight = false) {
  if (!targetCanvas) return;
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  if (weather === 'fog') {
    // Karl the Fog — silvery coastal mist
    px(ctx, 0, 0, 16, 16, '#8ea9bd');
    px(ctx, 0, 10, 16, 6, '#b8cad6');
    // Tiny Golden Gate/Bay tower peek
    px(ctx, 4, 4, 1, 7, '#c75a42');
    px(ctx, 11, 5, 1, 6, '#c75a42');
    px(ctx, 4, 6, 8, 1, '#c75a42');
    // Billowing mist clouds
    px(ctx, 2, 8, 12, 4, '#eef4f7');
    px(ctx, 4, 6, 7, 3, '#f7fafc');
    px(ctx, 1, 11, 14, 3, '#dbe6ed');
  } else if (weather === 'drizzle') {
    px(ctx, 0, 0, 16, 16, '#5a7896');
    // Rain cloud
    px(ctx, 3, 3, 10, 5, '#cbd8e6');
    px(ctx, 5, 2, 6, 2, '#e3edf5');
    px(ctx, 4, 7, 8, 1, '#8ea5bd');
    // Diagonal raindrops
    px(ctx, 4, 10, 1, 2, '#9ce2ff');
    px(ctx, 7, 11, 1, 2, '#9ce2ff');
    px(ctx, 10, 9, 1, 2, '#9ce2ff');
    px(ctx, 12, 12, 1, 2, '#9ce2ff');
    px(ctx, 5, 13, 1, 2, '#73ccf5');
  } else if (weather === 'golden') {
    // California Golden Hour sunset over hills
    px(ctx, 0, 0, 16, 6, '#f2994a');
    px(ctx, 0, 6, 16, 5, '#ffd06b');
    // Glowing sun disc
    px(ctx, 5, 4, 6, 6, '#fff4b8');
    px(ctx, 6, 3, 4, 1, '#ffe48a');
    // Berkeley Hills silhouette
    px(ctx, 0, 11, 16, 5, '#593b4f');
    px(ctx, 1, 10, 6, 2, '#754c5e');
    px(ctx, 9, 9, 7, 3, '#694156');
  } else if (isNight) {
    // Starry Berkeley night moon
    px(ctx, 0, 0, 16, 16, '#182b4d');
    px(ctx, 5, 3, 6, 8, '#ffe680');
    px(ctx, 8, 3, 4, 6, '#182b4d'); // crescent cutout
    px(ctx, 2, 3, 1, 1, '#fff6cc');
    px(ctx, 13, 4, 1, 1, '#fff6cc');
    px(ctx, 11, 11, 1, 1, '#ffe082');
    px(ctx, 3, 12, 1, 1, '#ffffff');
  } else {
    // Bright sunny California sky
    px(ctx, 0, 0, 16, 16, '#69b8e8');
    px(ctx, 0, 11, 16, 5, '#8fd0f5');
    // Sun core
    px(ctx, 5, 5, 6, 6, '#fdb515');
    px(ctx, 6, 6, 4, 4, '#ffe570');
    // Sun rays
    px(ctx, 7, 2, 2, 2, '#ffda57');
    px(ctx, 7, 12, 2, 2, '#ffda57');
    px(ctx, 2, 7, 2, 2, '#ffda57');
    px(ctx, 12, 7, 2, 2, '#ffda57');
    px(ctx, 3, 3, 2, 2, '#fdb515');
    px(ctx, 11, 3, 2, 2, '#fdb515');
    px(ctx, 3, 11, 2, 2, '#fdb515');
    px(ctx, 11, 11, 2, 2, '#fdb515');
  }

  const out = targetCanvas.getContext('2d');
  out.imageSmoothingEnabled = false;
  out.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  out.drawImage(c, 0, 0, targetCanvas.width, targetCanvas.height);
}

// ============================================================================
// Crisp Pixel Friendship Hearts HTML (5 Stardew Hearts)
// ============================================================================

function heartSvg(mode) {
  // mode: 'full' | 'half' | 'empty'
  const fillLeft = mode === 'empty' ? '#dfcaa0' : '#d93848';
  const fillRight = mode === 'full' ? '#d93848' : '#dfcaa0';
  const shine = mode === 'empty' ? '#efe0bf' : '#ff8a94';
  return `<svg class="sv-heart" viewBox="0 0 11 10" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
    <path d="M2 0h2v1h1v1h1V1h1V0h2v1h1v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V2h1V1h1V0z" fill="#4a2511"/>
    <path d="M2 1h2v1h1v1h1v6H5V8H4V7H3V6H2V5H1V2h1V1z" fill="${fillLeft}"/>
    <path d="M7 1h2v1h1v3H9v1H8v1H7v1H6V3h1V2h0V1z" fill="${fillRight}"/>
    <rect x="2" y="2" width="1" height="2" fill="${shine}"/>
    <rect x="3" y="2" width="1" height="1" fill="${shine}"/>
  </svg>`;
}

export function renderHeartsHTML(pointsOrHearts = 0, isAlreadyHearts = false) {
  const pts = isAlreadyHearts ? Number(pointsOrHearts) * 100 : Number(pointsOrHearts) || 0;
  let html = `<span class="sv-hearts" aria-label="${t('hud.hearts')}">`;
  for (let i = 0; i < 5; i++) {
    const threshold = (i + 1) * 100;
    if (pts >= threshold) {
      html += heartSvg('full');
    } else if (pts >= threshold - 50) {
      html += heartSvg('half');
    } else {
      html += heartSvg('empty');
    }
  }
  html += '</span>';
  return html;
}

// ============================================================================
// Main HUD Factory
// ============================================================================

const PHASE_KEYS = {
  morning: 'hud.phase.morning',
  day: 'hud.phase.midday',
  golden: 'hud.phase.golden',
  night: 'hud.phase.night',
};

function compassDirection(dx, dy) {
  const angle = Math.atan2(dy, dx);
  const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const idx = Math.round(((angle / (Math.PI / 4)) + 8)) % 8;
  return dirs[idx];
}

export function createHud(container, callbacks = {}) {
  const mount = container || document.body;

  const root = document.createElement('div');
  root.className = 'sv-hud-root';

  // Floating text layer lives outside photo-mode opacity fade only when active
  const floatingLayer = document.createElement('div');
  floatingLayer.className = 'sv-floating-layer';

  // --------------------------------------------------------------------------
  // Top-Left: Active Quest Scroll + Oski Bear Radar + Curse/Tag badges
  // --------------------------------------------------------------------------
  const topLeft = document.createElement('div');
  topLeft.className = 'sv-hud-topleft';

  const questScroll = document.createElement('div');
  questScroll.className = 'sv-panel sv-quest-scroll';
  questScroll.title = t('hud.quest.openJournal');
  questScroll.innerHTML = `
    <div class="sv-quest-header">
      <span class="sv-quest-badge" data-i18n="hud.quest.badge"></span>
      <span class="sv-quest-count"></span>
    </div>
    <div class="sv-quest-title"></div>
    <div class="sv-quest-desc"></div>
  `;
  questScroll.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onToggleJournal?.('quests');
  });

  const oskiRadar = document.createElement('div');
  oskiRadar.className = 'sv-oski-radar';
  oskiRadar.innerHTML = `<span class="sv-oski-icon">🐻</span><span class="sv-oski-text">${t('hud.oski.roaming')}</span>`;

  const curseBadge = document.createElement('div');
  curseBadge.className = 'sv-curse-badge hidden';
  curseBadge.textContent = t('hud.curse');

  const tagBanner = document.createElement('div');
  tagBanner.className = 'sv-tag-banner hidden';
  tagBanner.textContent = t('hud.tag');

  const flowBadge = document.createElement('div');
  flowBadge.className = 'sv-flow-badge hidden';
  flowBadge.textContent = t('hud.flow');

  const studioBadge = document.createElement('div');
  studioBadge.className = 'sv-studio-badge hidden';
  studioBadge.title = t('hud.studio.title');
  studioBadge.textContent = `🏠 ${t('hud.studio.hq')} · ${t('hud.studio.exit')}`;
  studioBadge.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onExitStudio?.();
  });

  topLeft.appendChild(questScroll);
  topLeft.appendChild(studioBadge);
  topLeft.appendChild(oskiRadar);
  topLeft.appendChild(flowBadge);
  topLeft.appendChild(curseBadge);
  topLeft.appendChild(tagBanner);
  root.appendChild(topLeft);

  // --------------------------------------------------------------------------
  // Top-Center: Sliding Neighborhood Ribbon Banner + Toast Stack
  // --------------------------------------------------------------------------
  const zoneBanner = document.createElement('div');
  zoneBanner.className = 'sv-wood-plaque sv-zone-banner';
  zoneBanner.innerHTML = `
    <div class="sv-zone-name"></div>
    <div class="sv-zone-sub"></div>
  `;
  root.appendChild(zoneBanner);

  const toastStack = document.createElement('div');
  toastStack.className = 'sv-toast-stack';
  root.appendChild(toastStack);

  // Top-Center Live Online Tag / Capture the Flag Match HUD Banner
  const arenaBanner = document.createElement('div');
  arenaBanner.className = 'sv-arena-banner hidden';
  arenaBanner.innerHTML = `
    <div class="sv-arena-bar">
      <span class="sv-arena-mode">${t('hud.arena.tag')}</span>
      <span class="sv-arena-status"></span>
      <span class="sv-arena-timer"></span>
      <button type="button" class="sv-arena-room-btn" title="${t('hud.arena.copyTitle')}">📋</button>
      <button type="button" class="sv-arena-room-btn sv-arena-leave-btn" style="border-color:#ff8a80;color:#ffccc7;">${t('hud.arena.exit')}</button>
    </div>
    <div class="sv-low-energy-alert hidden">${t('hud.lowEnergy')}</div>
  `;
  root.appendChild(arenaBanner);

  // --------------------------------------------------------------------------
  // Top-Right: Stardew Wooden Clock & Stats Plaque + Compact Action Icons
  // --------------------------------------------------------------------------
  const topRight = document.createElement('div');
  topRight.className = 'sv-hud-topright';

  const clockPlaque = document.createElement('div');
  clockPlaque.className = 'sv-panel sv-clock-plaque';
  clockPlaque.innerHTML = `
    <div class="sv-clock-top">
      <div class="sv-day-text"></div>
      <canvas class="sv-weather-icon sv-pixel" width="32" height="32" title="${t('hud.weather.tooltip')}"></canvas>
    </div>
    <div class="sv-clock-mid">
      <div class="sv-time-readout"></div>
      <div class="sv-phase-tag">${t('hud.phase.morning')}</div>
    </div>
    <div class="sv-stats-grid">
      <div class="sv-inset-box sv-stat-chip"><span data-i18n="hud.stat.gpa"></span><strong class="sv-gpa-val">3.20</strong></div>
      <div class="sv-inset-box sv-stat-chip"><span data-i18n="hud.stat.credits"></span><strong class="sv-cr-val">0/120</strong></div>
    </div>
    <div class="sv-credits-track"><div class="sv-credits-fill" style="width:0%"></div></div>
    <div class="sv-bucks-row">
      <span class="sv-bucks-label" data-i18n="hud.bucks"></span>
      <span class="sv-bucks-val">$45</span>
    </div>
    <div class="sv-startup-row" title="${t('hud.startup.title')}">
      <span class="sv-startup-major-tag"></span>
      <span class="sv-startup-val"></span>
    </div>
    <button type="button" class="sv-btn sv-btn-gold sv-btn-sm sv-grad-ready-btn hidden">🎓 ${t('hud.diploma.cta')}</button>
  `;

  const actionsBar = document.createElement('div');
  actionsBar.className = 'sv-hud-actions';

  const mapBtn = document.createElement('button');
  mapBtn.type = 'button';
  mapBtn.className = 'sv-icon-btn';
  mapBtn.title = t('hud.actions.map.title');
  mapBtn.setAttribute('aria-label', t('hud.actions.map.aria'));
  mapBtn.textContent = '🗺';

  const journalBtn = document.createElement('button');
  journalBtn.type = 'button';
  journalBtn.className = 'sv-icon-btn';
  journalBtn.title = t('hud.actions.journal.title');
  journalBtn.setAttribute('aria-label', t('hud.actions.journal.aria'));
  journalBtn.textContent = '📖';

  const skillsBtn = document.createElement('button');
  skillsBtn.type = 'button';
  skillsBtn.className = 'sv-icon-btn';
  skillsBtn.title = t('hud.actions.skills.title');
  skillsBtn.setAttribute('aria-label', t('hud.actions.skills.aria'));
  skillsBtn.textContent = '⚡';

  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'sv-icon-btn';
  muteBtn.title = t('hud.actions.audio.title');
  muteBtn.setAttribute('aria-label', t('hud.actions.audio.aria'));
  muteBtn.textContent = '🔊';

  const photoBtn = document.createElement('button');
  photoBtn.type = 'button';
  photoBtn.className = 'sv-icon-btn';
  photoBtn.title = t('hud.actions.photo.title');
  photoBtn.setAttribute('aria-label', t('hud.actions.photo.aria'));
  photoBtn.textContent = '📷';

  actionsBar.appendChild(mapBtn);
  actionsBar.appendChild(journalBtn);
  actionsBar.appendChild(skillsBtn);
  actionsBar.appendChild(muteBtn);
  actionsBar.appendChild(photoBtn);

  const arenaPillBtn = document.createElement('button');
  arenaPillBtn.type = 'button';
  arenaPillBtn.className = 'sv-arena-pill';
  arenaPillBtn.title = t('hud.arena.pillTitle');
  arenaPillBtn.textContent = t('hud.arena.pill');

  topRight.appendChild(clockPlaque);
  topRight.appendChild(actionsBar);
  topRight.appendChild(arenaPillBtn);
  root.appendChild(topRight);

  // --------------------------------------------------------------------------
  // Bottom-Right: Vertical Energy (E) & Vibe (V) Stardew Glass-and-Wood Bars
  // --------------------------------------------------------------------------
  const metersWrap = document.createElement('div');
  metersWrap.className = 'sv-hud-meters';
  metersWrap.innerHTML = `
    <div class="sv-vbar" title="${t('hud.meters.energyTitle')}">
      <div class="sv-vbar-badge energy" data-i18n="hud.meters.energyBadge"></div>
      <div class="sv-vbar-tube"><div class="sv-vbar-fill sv-energy-fill" style="height:92%"></div></div>
      <div class="sv-vbar-num sv-energy-num">92</div>
    </div>
    <div class="sv-vbar" title="${t('hud.meters.vibeTitle')}">
      <div class="sv-vbar-badge vibe" data-i18n="hud.meters.vibeBadge"></div>
      <div class="sv-vbar-tube"><div class="sv-vbar-fill sv-vibe-fill" style="height:84%"></div></div>
      <div class="sv-vbar-num sv-vibe-num">84</div>
    </div>
  `;
  root.appendChild(metersWrap);

  // --------------------------------------------------------------------------
  // Bottom-Center: 9-Slot Wooden Hotbar + Tooltip
  // --------------------------------------------------------------------------
  const hotbarWrap = document.createElement('div');
  hotbarWrap.className = 'sv-hotbar-wrap';

  const hotbarTooltip = document.createElement('div');
  hotbarTooltip.className = 'sv-hotbar-tooltip';

  const hotbarEl = document.createElement('div');
  hotbarEl.className = 'sv-wood-plaque sv-hotbar';

  const slotEls = [];
  const slotCanvases = [];
  const slotQtyEls = [];
  const slotCachedItemIds = Array(9).fill('__init__');
  let hoveredSlot = -1;
  let tooltipFlashTimer = null;
  let lastGameState = null;

  for (let i = 0; i < 9; i++) {
    const slotBtn = document.createElement('button');
    slotBtn.type = 'button';
    slotBtn.className = `sv-slot${i === 0 ? ' selected' : ''}`;
    slotBtn.dataset.slot = String(i);

    const keyTag = document.createElement('span');
    keyTag.className = 'sv-slot-key';
    keyTag.textContent = String(i + 1);

    const itemCanvas = document.createElement('canvas');
    itemCanvas.className = 'sv-item-canvas sv-pixel';
    itemCanvas.width = 32;
    itemCanvas.height = 32;

    const qtyTag = document.createElement('span');
    qtyTag.className = 'sv-slot-qty';

    slotBtn.appendChild(keyTag);
    slotBtn.appendChild(itemCanvas);
    slotBtn.appendChild(qtyTag);

    slotBtn.addEventListener('mouseenter', () => {
      hoveredSlot = i;
      renderTooltip(i, true);
    });
    slotBtn.addEventListener('mouseleave', () => {
      if (hoveredSlot === i) hoveredSlot = -1;
      hotbarTooltip.classList.remove('visible');
    });
    slotBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const gs = lastGameState;
      const slot = gs?.hotbar?.[i];
      const item = slot ? ITEM_CATALOG[slot.itemId] : null;
      const wasSelected = gs ? gs.selectedSlot === i : false;

      callbacks.onSelectSlot?.(i);
      if (item?.id === 'scooter_pass') {
        callbacks.onToggleScooter?.();
      } else if (wasSelected && item?.consumable) {
        callbacks.onUseSlot?.(i);
      } else {
        flashTooltip(i);
      }
    });

    slotEls.push(slotBtn);
    slotCanvases.push(itemCanvas);
    slotQtyEls.push(qtyTag);
    hotbarEl.appendChild(slotBtn);
  }

  // --------------------------------------------------------------------------
  // 6-Mode Wooden Mobility Bar (Walk · Scooter · Bike · Pogo · Glider · Spider)
  // --------------------------------------------------------------------------
  const MOBILITY_DEFS = [
    { id: 'walk', icon: '🚶' },
    { id: 'scooter', icon: '🛴' },
    { id: 'bike', icon: '🚲' },
    { id: 'pogo', icon: '🦘' },
    { id: 'glider', icon: '🪂' },
    { id: 'spider', icon: '🕷' },
  ];

  const mobHintPill = document.createElement('div');
  mobHintPill.className = 'sv-mob-hint-pill hidden';

  const mobilityBar = document.createElement('div');
  mobilityBar.className = 'sv-wood-plaque sv-mobility-bar';
  const mobButtons = {};

  for (const m of MOBILITY_DEFS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `sv-mob-btn${m.id === 'walk' ? ' active' : ''}`;
    btn.dataset.mode = m.id;
    btn.title = `${t(`hud.mobility.${m.id}`)} (${t(`hud.mobility.${m.id}.hint`)})`;
    btn.innerHTML = `<span>${m.icon}</span><span class="sv-mob-label">${t(`hud.mobility.${m.id}`)}</span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof callbacks.onSelectMobility === 'function') {
        callbacks.onSelectMobility(m.id);
      } else if (m.id === 'scooter') {
        callbacks.onToggleScooter?.();
      }
      setMobility(m.id);
    });
    mobButtons[m.id] = btn;
    mobilityBar.appendChild(btn);
  }

  hotbarWrap.appendChild(hotbarTooltip);
  hotbarWrap.appendChild(mobHintPill);
  hotbarWrap.appendChild(mobilityBar);
  hotbarWrap.appendChild(hotbarEl);
  root.appendChild(hotbarWrap);

  // --------------------------------------------------------------------------
  // Bottom-Left: Keybind Hint + Auto-Shown Mobile Touch Controls
  // --------------------------------------------------------------------------
  const keybindHint = document.createElement('div');
  keybindHint.className = 'sv-keybind-hint';
  keybindHint.innerHTML = t('hud.keybind.overworld');
  root.appendChild(keybindHint);

  const touchControls = document.createElement('div');
  touchControls.className = 'sv-touch-controls';
  touchControls.innerHTML = `
    <div class="sv-joystick-base" aria-label="${t('hud.touch.joystick')}">
      <div class="sv-joystick-knob"></div>
    </div>
    <div class="sv-touch-btns">
      <button type="button" class="sv-touch-btn interact">${t('hud.touch.act')}</button>
      <button type="button" class="sv-touch-btn scooter"></button>
    </div>
  `;
  root.appendChild(touchControls);

  // Subtle Photo Mode Exit Pill (hidden unless photoMode is active)
  const photoExitPill = document.createElement('button');
  photoExitPill.type = 'button';
  photoExitPill.className = 'sv-photo-pill hidden';
  photoExitPill.textContent = t('hud.photo.exit');
  photoExitPill.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onTogglePhoto?.();
  });

  mount.appendChild(root);
  mount.appendChild(floatingLayer);
  mount.appendChild(photoExitPill);

  // Cache DOM refs for zero-GC 60fps updates
  const dayTextEl = clockPlaque.querySelector('.sv-day-text');
  const weatherCanvas = clockPlaque.querySelector('.sv-weather-icon');
  const timeReadoutEl = clockPlaque.querySelector('.sv-time-readout');
  const phaseTagEl = clockPlaque.querySelector('.sv-phase-tag');
  const gpaValEl = clockPlaque.querySelector('.sv-gpa-val');
  const crValEl = clockPlaque.querySelector('.sv-cr-val');
  const crFillEl = clockPlaque.querySelector('.sv-credits-fill');
  const bucksValEl = clockPlaque.querySelector('.sv-bucks-val');
  const startupRowEl = clockPlaque.querySelector('.sv-startup-row');
  const startupMajorEl = clockPlaque.querySelector('.sv-startup-major-tag');
  const startupValEl = clockPlaque.querySelector('.sv-startup-val');
  const gradReadyBtn = clockPlaque.querySelector('.sv-grad-ready-btn');

  const energyFillEl = metersWrap.querySelector('.sv-energy-fill');
  const energyNumEl = metersWrap.querySelector('.sv-energy-num');
  const vibeFillEl = metersWrap.querySelector('.sv-vibe-fill');
  const vibeNumEl = metersWrap.querySelector('.sv-vibe-num');

  const questCountEl = questScroll.querySelector('.sv-quest-count');
  const questTitleEl = questScroll.querySelector('.sv-quest-title');
  const questDescEl = questScroll.querySelector('.sv-quest-desc');
  const oskiTextEl = oskiRadar.querySelector('.sv-oski-text');

  const zoneNameEl = zoneBanner.querySelector('.sv-zone-name');
  const zoneSubEl = zoneBanner.querySelector('.sv-zone-sub');

  const arenaModeEl = arenaBanner.querySelector('.sv-arena-mode');
  const arenaStatusEl = arenaBanner.querySelector('.sv-arena-status');
  const arenaTimerEl = arenaBanner.querySelector('.sv-arena-timer');
  const arenaRoomBtn = arenaBanner.querySelector('.sv-arena-room-btn');
  const arenaLeaveBtn = arenaBanner.querySelector('.sv-arena-leave-btn');
  const lowEnergyAlertEl = arenaBanner.querySelector('.sv-low-energy-alert');

  let lastArenaShareUrl = '';
  let lastMobility = 'walk';
  let isArenaActive = false;

  // Wire button events
  weatherCanvas.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onCycleWeather?.();
  });
  mapBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onToggleMap?.();
  });
  journalBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onToggleJournal?.();
  });
  skillsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (typeof callbacks.onOpenSkillTree === 'function') {
      callbacks.onOpenSkillTree();
    } else {
      callbacks.onToggleJournal?.('skills');
    }
  });
  arenaPillBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onOpenOnlineLobby?.();
  });
  arenaRoomBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (typeof callbacks.onCopyRoomLink === 'function') {
      callbacks.onCopyRoomLink();
      return;
    }
    if (lastArenaShareUrl) {
      try {
        await navigator.clipboard.writeText(lastArenaShareUrl);
        showToast('📋 Copied Online Room Invite Link!', '🔗');
      } catch {
        showToast(`Room URL: ${lastArenaShareUrl}`, '🔗');
      }
    }
  });
  arenaLeaveBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onStopOnlineMatch?.();
  });
  muteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onToggleMute?.();
  });
  photoBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onTogglePhoto?.();
  });
  gradReadyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onOpenDiploma?.();
  });
  startupRowEl.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onToggleJournal?.('milestones');
  });

  // Mobile Touch Detection & Virtual Joystick Wiring
  const isTouchDevice =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)')?.matches ||
      ('ontouchstart' in window && navigator.maxTouchPoints > 0));

  if (isTouchDevice) {
    touchControls.classList.add('active');
  }

  const joyBase = touchControls.querySelector('.sv-joystick-base');
  const joyKnob = touchControls.querySelector('.sv-joystick-knob');
  const touchActBtn = touchControls.querySelector('.sv-touch-btn.interact');
  const touchRideBtn = touchControls.querySelector('.sv-touch-btn.scooter');

  let joyPointerId = null;
  let joyOrigin = { x: 0, y: 0 };
  const MAX_JOY_RADIUS = 34;

  joyBase.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    joyPointerId = e.pointerId;
    const rect = joyBase.getBoundingClientRect();
    joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    joyBase.setPointerCapture?.(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  });

  joyBase.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  });

  function resetJoystick(e) {
    if (e && e.pointerId !== joyPointerId) return;
    joyPointerId = null;
    joyKnob.style.transform = 'translate(0px, 0px)';
    callbacks.onMobileMove?.(0, 0);
  }

  joyBase.addEventListener('pointerup', resetJoystick);
  joyBase.addEventListener('pointercancel', resetJoystick);

  function updateJoystick(cx, cy) {
    const dx = cx - joyOrigin.x;
    const dy = cy - joyOrigin.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_JOY_RADIUS);
    const nx = dist > 2 ? (dx / dist) * (clamped / MAX_JOY_RADIUS) : 0;
    const ny = dist > 2 ? (dy / dist) * (clamped / MAX_JOY_RADIUS) : 0;
    joyKnob.style.transform = `translate(${(nx * MAX_JOY_RADIUS).toFixed(1)}px, ${(ny * MAX_JOY_RADIUS).toFixed(1)}px)`;
    callbacks.onMobileMove?.(nx, ny);
  }

  touchActBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    callbacks.onMobileInteract?.();
  });
  touchRideBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (lastMobility === 'pogo' || lastMobility === 'spider' || lastMobility === 'glider') {
      if (typeof callbacks.onMobileJumpAction === 'function') {
        callbacks.onMobileJumpAction();
        return;
      }
    }
    callbacks.onToggleScooter?.();
  });

  // Tooltip helper
  function renderTooltip(slotIdx, show) {
    if (!show || !lastGameState?.hotbar) {
      hotbarTooltip.classList.remove('visible');
      return;
    }
    const slot = lastGameState.hotbar[slotIdx];
    if (!slot || !ITEM_CATALOG[slot.itemId]) {
      hotbarTooltip.classList.remove('visible');
      return;
    }
    const item = ITEM_CATALOG[slot.itemId];
    const buffs = [];
    if (item.energy) buffs.push(`+${item.energy}E`);
    if (item.vibe) buffs.push(`+${item.vibe}V`);
    if (item.gpa) buffs.push(`+${item.gpa.toFixed(2)} GPA`);
    if (item.id === 'scooter_pass') buffs.push('[B] Toggle Scooter');
    else if (item.consumable) buffs.push('Click again to enjoy');

    hotbarTooltip.innerHTML = `${item.name}${
      buffs.length ? `<span class="sv-tip-sub">${buffs.join(' · ')}</span>` : ''
    }`;
    hotbarTooltip.classList.add('visible');
  }

  function flashTooltip(slotIdx) {
    renderTooltip(slotIdx, true);
    if (tooltipFlashTimer) clearTimeout(tooltipFlashTimer);
    tooltipFlashTimer = setTimeout(() => {
      if (hoveredSlot === -1) hotbarTooltip.classList.remove('visible');
    }, 1800);
  }

  // Track last rendered values to avoid redundant canvas redraws
  let lastWeatherKey = '';
  let lastPlaqueInfo = null;
  let lastSelectedSlot = -1;
  let zoneHideTimer = null;
  let isPhotoMode = false;

  function showZoneBanner(name, subtitle = '') {
    if (!name || isArenaActive) return;
    zoneNameEl.textContent = name;
    zoneSubEl.textContent = subtitle || '';
    zoneSubEl.classList.toggle('hidden', !subtitle);
    zoneBanner.classList.add('visible');
    if (zoneHideTimer) clearTimeout(zoneHideTimer);
    zoneHideTimer = setTimeout(() => {
      zoneBanner.classList.remove('visible');
    }, 3200);
  }

  function showToast(text, icon = '✨') {
    if (!text) return;
    while (toastStack.children.length >= 3) {
      toastStack.firstElementChild?.remove();
    }
    const toast = document.createElement('div');
    toast.className = 'sv-toast';
    toast.innerHTML = `<span aria-hidden="true">${icon || '✨'}</span><span></span>`;
    toast.lastElementChild.textContent = String(text);
    toastStack.appendChild(toast);

    setTimeout(() => toast.classList.add('fading'), 2900);
    setTimeout(() => toast.remove(), 3250);
  }

  function showFloatingText(screenX, screenY, text, color = '#ffe570') {
    if (!text) return;
    const el = document.createElement('div');
    el.className = 'sv-floating-text';
    el.textContent = String(text);
    el.style.left = `${Math.round(screenX)}px`;
    el.style.top = `${Math.round(screenY)}px`;
    el.style.color = color;
    floatingLayer.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }

  function setPhotoMode(on) {
    isPhotoMode = Boolean(on);
    root.classList.toggle('photo-mode', isPhotoMode);
    photoBtn.classList.toggle('active', isPhotoMode);
    // Keep photo mode completely clean; no blocking chrome
    photoExitPill.classList.add('hidden');
  }

  function setMutedState(muted) {
    muteBtn.textContent = muted ? '🔇' : '🔊';
    muteBtn.classList.toggle('active', Boolean(muted));
  }

  function setActiveTag(tagState) {
    if (tagState && tagState.active) {
      const secs = Math.max(0, Math.ceil(tagState.timeLeft || 0));
      const targetName = tagState.npc?.name || 'Student';
      tagBanner.textContent = formatTagBanner(targetName, secs);
      tagBanner.classList.remove('hidden');
    } else {
      tagBanner.classList.add('hidden');
    }
  }

  let currentSceneMode = 'overworld';

  function formatCompactMoney(val) {
    const n = Math.floor(Number(val) || 0);
    if (n >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
    if (n >= 10000) return `$${Math.round(n / 1000)}k`;
    if (n >= 1000) return `$${(n / 1000).toFixed(1)}k`;
    return `$${n}`;
  }

  function setMobility(mode = 'walk') {
    const m = MOBILITY_DEFS.find((d) => d.id === mode) ? mode : 'walk';
    lastMobility = m;
    for (const [id, btn] of Object.entries(mobButtons)) {
      btn.classList.toggle('active', id === m);
    }
    const def = MOBILITY_DEFS.find((d) => d.id === m);
    const inStudio = currentSceneMode === 'studio';
    const hint = def ? t(`hud.mobility.${def.id}.hint`) : '';
    if (!inStudio && hint) {
      mobHintPill.textContent = hint;
      mobHintPill.classList.remove('hidden');
    } else {
      mobHintPill.classList.add('hidden');
    }
    if (touchRideBtn) {
      touchRideBtn.textContent =
        m === 'spider' ? 'WEB' : m === 'pogo' ? 'HOP' : m === 'glider' ? 'FLY' : 'RIDE';
    }
  }

  function setArenaSummary(summary) {
    const active = Boolean(summary && summary.active);
    isArenaActive = active;
    arenaBanner.classList.toggle('hidden', !active);
    zoneBanner.classList.toggle('hidden', active);
    zoneBanner.style.top = '';
    if (!active) {
      return;
    }
    zoneBanner.classList.remove('visible');
    if (zoneHideTimer) {
      clearTimeout(zoneHideTimer);
      zoneHideTimer = null;
    }
    const isCtf = summary.mode === 'ctf';
    arenaModeEl.textContent = isCtf ? t('hud.arena.ctf') : t('hud.arena.tag');
    const secs = Math.max(0, Math.ceil(Number(summary.timeLeft) || 0));
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    arenaTimerEl.textContent = `${mins}:${String(rem).padStart(2, '0')}`;

    if (isCtf) {
      const b = summary.blueScore ?? 0;
      const g = summary.goldScore ?? 0;
      const flagTxt = summary.localHasFlag || summary.carryingFlag ? ' · 🚩 CARRYING!' : '';
      arenaStatusEl.innerHTML = `<span class="sv-arena-score">🔵 ${b} — ${g} 🟡${flagTxt}</span>`;
    } else if (summary.isLocalIt || summary.isIt) {
      arenaStatusEl.innerHTML = `<span class="sv-arena-it-badge">🔥 ${t('hud.arena.it')}</span>`;
    } else {
      const itTxt = summary.itName ? `DODGE ${summary.itName}` : 'RUNNER';
      arenaStatusEl.innerHTML = `<span class="sv-arena-score">🛡 ${itTxt}</span>`;
    }

    const code = summary.roomCode || 'BEAR-1868';
    lastArenaShareUrl = summary.shareUrl || '';
    arenaRoomBtn.textContent = `${code} 📋`;

    const lowEnergy = Boolean(
      summary.lowEnergyWarning || summary.tiredSlow || (lastGameState && Number(lastGameState.energy) < 20)
    );
    if (lowEnergy && summary.lowEnergyPrompt) {
      lowEnergyAlertEl.textContent = `⚡ ${summary.lowEnergyPrompt}`;
    }
    lowEnergyAlertEl.classList.toggle('hidden', !lowEnergy);
  }

  function setSceneMode(scene = 'overworld', hqTier = 1) {
    currentSceneMode = scene === 'studio' ? 'studio' : 'overworld';
    const inStudio = currentSceneMode === 'studio';
    studioBadge.classList.toggle('hidden', !inStudio);
    oskiRadar.classList.toggle('hidden', inStudio);
    mobilityBar.classList.toggle('hidden', inStudio);
    if (inStudio) mobHintPill.classList.add('hidden');
    else setMobility(lastMobility);
    if (inStudio) {
      const tierNames = { 1: 'Dorm Desk', 2: 'Jacobs Studio', 3: 'SkyDeck HQ' };
      studioBadge.textContent = `🏠 ${t('hud.studio.hq')} (${t('hud.studio.tierPrefix')}${hqTier} · ${tierNames[hqTier] || t('hud.studio.tierFallback')}) · ${t('hud.studio.exit')}`;
      keybindHint.innerHTML = t('hud.keybind.studio');
    } else {
      keybindHint.innerHTML = t('hud.keybind.overworld');
    }
  }

  function update(gameState, player, wildlife, worldMap, arenaSummary = null) {
    if (!gameState) return;
    lastGameState = gameState;

    if (player && player.mobility && player.mobility !== lastMobility) {
      setMobility(player.mobility);
    }
    if (arenaSummary !== undefined && arenaSummary !== null) {
      setArenaSummary(arenaSummary);
    } else if (isArenaActive && Number(gameState.energy) >= 0) {
      lowEnergyAlertEl.classList.toggle('hidden', Number(gameState.energy) >= 20);
    }

    // 1. Clock & Weather Plaque
    const timeInfo = getTimeOfDayInfo(gameState);
    lastPlaqueInfo = timeInfo;
    dayTextEl.textContent = formatDayLabel(timeInfo);
    timeReadoutEl.textContent = timeInfo.formatted;
    phaseTagEl.textContent = t(PHASE_KEYS[timeInfo.phase] || 'hud.phase.fallback');

    const wKey = `${gameState.weather || 'sunny'}:${timeInfo.isNight ? 'n' : 'd'}`;
    if (wKey !== lastWeatherKey) {
      lastWeatherKey = wKey;
      drawWeatherIconToCanvas(weatherCanvas, gameState.weather || 'sunny', timeInfo.isNight);
    }

    const gpa = Number(gameState.gpa) || 0;
    const credits = Math.floor(Number(gameState.credits) || 0);
    const gradGoal = Number(gameState.graduationCredits) || 120;
    gpaValEl.textContent = gpa.toFixed(2);
    crValEl.textContent = `${credits}/${gradGoal}`;
    crFillEl.style.width = `${Math.min(100, Math.round((credits / gradGoal) * 100))}%`;
    bucksValEl.textContent = `$${Math.floor(Number(gameState.bucks) || 0)}`;

    // Major & Startup Valuation compact strip
    const startup = gameState.startup || null;
    if (startup) {
      const majorMap = { haas: '💼 HAAS', engineering: '⚙️ EECS', met: '⚡ M.E.T.' };
      startupMajorEl.textContent = majorMap[startup.major] || '⚡ M.E.T.';
      startupValEl.textContent = `${t('hud.valuation')} ${formatCompactMoney(startup.valuation ?? 100)}`;
      startupRowEl.classList.remove('hidden');
    } else {
      startupRowEl.classList.add('hidden');
    }

    // Sync scene badge if gameState tracks activeScene
    if (gameState.activeScene && gameState.activeScene !== currentSceneMode) {
      setSceneMode(gameState.activeScene, startup?.hqTier || 1);
    } else if (currentSceneMode === 'studio' && startup?.hqTier) {
      const tierNames = { 1: 'Dorm Desk', 2: 'Jacobs Studio', 3: 'SkyDeck HQ' };
      studioBadge.textContent = `🏠 ${t('hud.studio.hq')} (${t('hud.studio.tierPrefix')}${startup.hqTier} · ${tierNames[startup.hqTier] || t('hud.studio.tierFallback')}) · ${t('hud.studio.exit')}`;
    }

    // Active Founder Flow Buff badge
    const fBuff = gameState.founderBuff;
    const buffActive =
      fBuff &&
      (fBuff.expiresAt == null || fBuff.expiresAt > Date.now() || (fBuff.remainingSec || 0) > 0);
    if (buffActive) {
      const parts = [];
      if (fBuff.qualityBonus) parts.push(`+${Math.round(fBuff.qualityBonus * 100)}% 4.0`);
      if (fBuff.speedBonus) parts.push(`+Speed`);
      if (fBuff.saleBonus) parts.push(`+${Math.round(fBuff.saleBonus * 100)}% Sales`);
      flowBadge.textContent = `${fBuff.icon || '⚡'} ${fBuff.name || t('hud.flow.fallback')}${parts.length ? ` · ${parts.join(' ')}` : ''}`;
      flowBadge.classList.remove('hidden');
    } else {
      flowBadge.classList.add('hidden');
    }

    const canGrad = credits >= gradGoal || Boolean(gameState.graduationReady) || Boolean(startup?.demoDayCompleted);
    gradReadyBtn.classList.toggle('hidden', !canGrad || Boolean(gameState.graduated));

    // 2. Vertical Energy & Vibe Bars
    const energyPct = Math.max(0, Math.min(100, Math.round(Number(gameState.energy) || 0)));
    const vibePct = Math.max(0, Math.min(100, Math.round(Number(gameState.vibe) || 0)));
    energyFillEl.style.height = `${energyPct}%`;
    energyNumEl.textContent = String(energyPct);
    if (energyPct >= 55) {
      energyFillEl.style.background = 'linear-gradient(180deg, #7be05a 0%, #3fb038 100%)';
    } else if (energyPct >= 26) {
      energyFillEl.style.background = 'linear-gradient(180deg, #ffe066 0%, #e69d20 100%)';
    } else {
      energyFillEl.style.background = 'linear-gradient(180deg, #ff6b5c 0%, #c92c28 100%)';
    }

    vibeFillEl.style.height = `${vibePct}%`;
    vibeNumEl.textContent = String(vibePct);
    vibeFillEl.style.background =
      vibePct >= 30
        ? 'linear-gradient(180deg, #ffda66 0%, #f08b26 100%)'
        : 'linear-gradient(180deg, #e0826c 0%, #b5453d 100%)';

    // 3. Top-Left Active Quest Scroll
    const activeQuests = getActiveQuests(gameState);
    const totalQuests = 10;
    const completedCount = Math.max(0, totalQuests - activeQuests.length);
    questCountEl.textContent = `${completedCount}/${totalQuests}`;
    if (activeQuests.length > 0) {
      const q = activeQuests[0];
      questTitleEl.textContent = q.title;
      questDescEl.textContent = q.nextStepLabel || q.shortHint;
    } else {
      questTitleEl.textContent = t('hud.quest.completeTitle');
      questDescEl.textContent = t('hud.quest.completeDesc');
    }

    // 4. Oski Bear Radar
    if (wildlife && player && wildlife.oski) {
      const distPx =
        typeof wildlife.getOskiDistance === 'function'
          ? wildlife.getOskiDistance(player.x, player.y)
          : Math.hypot((wildlife.oski.x || 0) - player.x, (wildlife.oski.y || 0) - player.y);
      const distTiles = Math.round(distPx / 16);
      const dirStr = compassDirection(
        (wildlife.oski.x || 0) - player.x,
        (wildlife.oski.y || 0) - player.y
      );
      if (distTiles <= 18) {
        oskiRadar.classList.add('nearby');
        oskiTextEl.textContent =
          distTiles <= 4
            ? 'Oski Right Here! [E]'
            : `Oski Nearby! (${distTiles}t ${dirStr})`;
      } else {
        oskiRadar.classList.remove('nearby');
        oskiTextEl.textContent = `${t('hud.oski.name')} · ${dirStr} (${distTiles}${t('hud.oski.tileSuffix')})`;
      }
    }

    // UC Seal Curse indicator
    curseBadge.classList.toggle('hidden', !gameState.ucSealCursed);

    // 5. 9-Slot Wooden Hotbar
    const sel = Number(gameState.selectedSlot) || 0;
    if (sel !== lastSelectedSlot) {
      lastSelectedSlot = sel;
      slotEls.forEach((btn, i) => btn.classList.toggle('selected', i === sel));
    }

    const hotbar = Array.isArray(gameState.hotbar) ? gameState.hotbar : [];
    for (let i = 0; i < 9; i++) {
      const slot = hotbar[i];
      const itemId = slot?.itemId || '';
      if (slotCachedItemIds[i] !== itemId) {
        slotCachedItemIds[i] = itemId;
        const canvas = slotCanvases[i];
        if (itemId && ITEM_CATALOG[itemId]) {
          drawItemIconToCanvas(canvas, ITEM_CATALOG[itemId].icon);
          canvas.style.opacity = '1';
        } else {
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          canvas.style.opacity = '0';
        }
      }
      if (slot && slot.qty > 1) {
        slotQtyEls[i].textContent = String(slot.qty);
      } else {
        slotQtyEls[i].textContent = '';
      }
    }
  }

  // --------------------------------------------------------------------------
  // Live label re-apply on language change
  // --------------------------------------------------------------------------
  const vbars = metersWrap.querySelectorAll('.sv-vbar');
  function applyStaticLabels() {
    if (lastPlaqueInfo) {
      dayTextEl.textContent = formatDayLabel(lastPlaqueInfo);
      timeReadoutEl.textContent = lastPlaqueInfo.formatted;
    }
    weatherCanvas.title = t('hud.weather.tooltip');
    startupRowEl.title = t('hud.startup.title');
    root.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    mapBtn.title = t('hud.actions.map.title');
    mapBtn.setAttribute('aria-label', t('hud.actions.map.aria'));
    journalBtn.title = t('hud.actions.journal.title');
    journalBtn.setAttribute('aria-label', t('hud.actions.journal.aria'));
    skillsBtn.title = t('hud.actions.skills.title');
    skillsBtn.setAttribute('aria-label', t('hud.actions.skills.aria'));
    muteBtn.title = t('hud.actions.audio.title');
    muteBtn.setAttribute('aria-label', t('hud.actions.audio.aria'));
    photoBtn.title = t('hud.actions.photo.title');
    photoBtn.setAttribute('aria-label', t('hud.actions.photo.aria'));
    arenaPillBtn.title = t('hud.arena.pillTitle');
    arenaPillBtn.textContent = t('hud.arena.pill');
    gradReadyBtn.textContent = `🎓 ${t('hud.diploma.cta')}`;
    keybindHint.innerHTML = t(currentSceneMode === 'studio' ? 'hud.keybind.studio' : 'hud.keybind.overworld');
    photoExitPill.textContent = t('hud.photo.exit');
    curseBadge.textContent = t('hud.curse');
    tagBanner.textContent = t('hud.tag');
    studioBadge.title = t('hud.studio.title');
    questScroll.title = t('hud.quest.openJournal');
    arenaRoomBtn.title = t('hud.arena.copyTitle');
    arenaLeaveBtn.textContent = t('hud.arena.exit');
    if (vbars[0]) vbars[0].title = t('hud.meters.energyTitle');
    if (vbars[1]) vbars[1].title = t('hud.meters.vibeTitle');
    joyBase.setAttribute('aria-label', t('hud.touch.joystick'));
    if (touchActBtn) touchActBtn.textContent = t('hud.touch.act');
    for (const m of MOBILITY_DEFS) {
      const btn = mobButtons[m.id];
      if (!btn) continue;
      btn.title = `${t(`hud.mobility.${m.id}`)} (${t(`hud.mobility.${m.id}.hint`)})`;
      btn.innerHTML = `<span>${m.icon}</span><span class="sv-mob-label">${t(`hud.mobility.${m.id}`)}</span>`;
    }
    if (lastMobility && mobHintPill && !mobHintPill.classList.contains('hidden')) {
      mobHintPill.textContent = t(`hud.mobility.${lastMobility}.hint`);
    }
  }

  applyStaticLabels();
  onChange(applyStaticLabels);

  return {
    update,
    showZoneBanner,
    showToast,
    showFloatingText,
    setPhotoMode,
    setMutedState,
    setActiveTag,
    setSceneMode,
    setMobility,
    setArenaSummary,
    isPhotoMode: () => isPhotoMode,
    element: root,
  };
}
