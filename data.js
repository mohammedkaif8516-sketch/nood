// ============================================================
// SPACE NOODLE SHOP — GAME DATA (Editable Objects)
// ============================================================

const GAME_DATA = {
  temperatures: [
    { id: 'frozen', label: 'Frozen', icon: '🧊', steam: false, color: '#8be9fd' },
    { id: 'cool', label: 'Cool', icon: '❄️', steam: false, color: '#5bc0eb' },
    { id: 'warm', label: 'Warm', icon: '♨️', steam: true, color: '#ffd166' },
    { id: 'hot', label: 'Hot', icon: '🔥', steam: true, color: '#ff9f1c' },
    { id: 'scorching', label: 'Scorching', icon: '🌋', steam: true, color: '#ef476f' }
  ],

  doneness: [
    { id: 'raw', label: 'Raw', score: 25 },
    { id: 'al_dente', label: 'Al Dente', score: 75 },
    { id: 'perfect', label: 'Perfect', score: 100 },
    { id: 'soft', label: 'Soft', score: 65 }
  ],

  // Stage 1-2: 3 Broths
  broths: [
    {
      id: 'solar_miso',
      name: 'Solar Miso',
      short: 'Miso',
      color: '#e8a838',
      icon: '☀️',
      price: 8,
      tags: ['yellow', 'savory']
    },
    {
      id: 'void_veggie',
      name: 'Void Veggie',
      short: 'Veggie',
      color: '#3a7d44',
      icon: '🌿',
      price: 7,
      tags: ['green', 'light']
    },
    {
      id: 'comet_chili',
      name: 'Comet Chili',
      short: 'Chili',
      color: '#d93848',
      icon: '☄️',
      price: 10,
      tags: ['red', 'spicy']
    }
  ],

  // Stage 1-2: 2 Noodles
  noodles: [
    {
      id: 'stardust_ramen',
      name: 'Stardust Ramen',
      short: 'Ramen',
      color: '#ffd166',
      icon: '🍜',
      cookTime: 3.2,
      sweetStart: 0.56,
      sweetEnd: 0.78,
      price: 5,
      tags: ['thin', 'yellow']
    },
    {
      id: 'rocket_udon',
      name: 'Rocket Udon',
      short: 'Udon',
      color: '#f6e7c8',
      icon: '🍥',
      cookTime: 4.5,
      sweetStart: 0.60,
      sweetEnd: 0.80,
      price: 6,
      tags: ['thick', 'white']
    }
  ],

  // Stage 1-2: 5 Toppings
  toppings: [
    {
      id: 'moon_mushrooms',
      name: 'Moon Mushrooms',
      short: 'Shroom',
      icon: '🍄',
      shape: 'round',
      color: '#d8c3a5',
      price: 3,
      tags: ['round', 'earthy']
    },
    {
      id: 'comet_eggs',
      name: 'Comet Eggs',
      short: 'Egg',
      icon: '🥚',
      shape: 'round',
      color: '#ffe599',
      price: 3,
      tags: ['round', 'yellow']
    },
    {
      id: 'space_scallions',
      name: 'Space Scallions',
      short: 'Scallion',
      icon: '🌱',
      shape: 'long',
      color: '#06d6a0',
      price: 2,
      tags: ['green', 'long']
    },
    {
      id: 'plasma_peppers',
      name: 'Plasma Peppers',
      short: 'Pepper',
      icon: '🌶️',
      shape: 'long',
      color: '#ef476f',
      price: 4,
      tags: ['red', 'spicy', 'long']
    },
    {
      id: 'starfruit_slices',
      name: 'Starfruit Slices',
      short: 'Starfruit',
      icon: '⭐',
      shape: 'star',
      color: '#ffd166',
      price: 4,
      tags: ['star', 'yellow', 'sweet']
    }
  ],

  // Stage 1-2: 3 Species
  species: [
    {
      id: 'glorp',
      name: 'Glorp',
      plural: 'Glorps',
      color: '#4cc9f0',
      accent: '#90e0ef',
      silhouette: 'blob',
      patience: 62,
      basePay: 22,
      catchphrase: 'Blub... keep it frosty!',
      likeLine: 'Ooh, refreshingly chilly!',
      dislikeLine: 'Yikes! Too steamy for my jelly!',
      hintIcon: '❄️',
      tipStyle: 'sparkle_cold',
      voicePitch: 240,
      rule: {
        type: 'all',
        rules: [
          { type: 'temp_in', values: ['frozen', 'cool'] },
          { type: 'no_steam' }
        ],
        summary: 'Only COLD food (Frozen or Cool), no steam.'
      }
    },
    {
      id: 'zeph',
      name: 'Zeph',
      plural: 'Zephs',
      color: '#a8dadc',
      accent: '#f1faee',
      silhouette: 'wisp',
      patience: 50,
      basePay: 24,
      catchphrase: 'Breezy bowls only, quick!',
      likeLine: 'Light as a solar wind!',
      dislikeLine: 'Ew, spheres! Too heavy!',
      hintIcon: '🚫⚪',
      tipStyle: 'speed',
      voicePitch: 420,
      rule: {
        type: 'no_topping_tag',
        tag: 'round',
        summary: 'NO round toppings.'
      }
    },
    {
      id: 'bolt9',
      name: 'Bolt-9',
      plural: 'Bolt-9s',
      color: '#adb5bd',
      accent: '#ffd166',
      silhouette: 'robot',
      patience: 56,
      basePay: 26,
      catchphrase: 'CALIBRATING NOODLE PRECISION.',
      likeLine: 'OPTIMAL RATIO ACHIEVED. BEEP!',
      dislikeLine: 'ERROR: REQUIRE 3 TOPPINGS + PERFECT NOODLES.',
      hintIcon: '⚙️3',
      tipStyle: 'perfectionist',
      voicePitch: 170,
      rule: {
        type: 'all',
        rules: [
          { type: 'topping_count_exact', count: 3 },
          { type: 'doneness_is', value: 'perfect' }
        ],
        summary: 'EXACTLY 3 toppings and PERFECT noodle doneness.'
      }
    }
  ],

  districts: [
    {
      id: 'docking_bay',
      name: 'Docking Bay Alley',
      days: [1, 6],
      rent: 120,
      speciesPool: ['glorp', 'zeph', 'bolt9']
    }
  ],

  // Stage 2: 11-Step Interactive Tutorial
  tutorialSteps: [
    {
      id: 'ticket',
      title: '1. Select the Order Ticket',
      goal: 'Tap the Glorp’s ticket at the top (or press Q / E) to focus on their order.',
      target: '#ticketRail .ticket',
      keys: ['prevTicket', 'nextTicket'],
      touchHint: 'Tap the paper ticket'
    },
    {
      id: 'broth',
      title: '2. Pick a Broth',
      goal: 'Choose Solar Miso broth for the Glorp’s bowl.',
      target: '#brothButtons .item-btn',
      keys: ['ing1'],
      touchHint: 'Tap Miso button'
    },
    {
      id: 'temp',
      title: '3. Chill the Broth',
      goal: 'Glorps hate steam! Tap ❄ to set Temperature to Cool or Frozen.',
      target: '#btnTempDown',
      keys: [],
      touchHint: 'Tap ❄ Cooler'
    },
    {
      id: 'noodles',
      title: '4. Cook & Lift Noodles',
      goal: 'Start Stardust Ramen, then press Lift when the pointer hits the green arc!',
      target: '#stationNoodle',
      keys: ['ing4', 'lift'],
      touchHint: 'Tap Ramen, then LIFT NOW!'
    },
    {
      id: 'toppings',
      title: '5. Add a Topping',
      goal: 'Tap or drag any topping from the shelf into the bowl.',
      target: '#stationToppings',
      keys: ['ing6'],
      touchHint: 'Tap or drag a topping'
    },
    {
      id: 'spice',
      title: '6. Adjust the Spice Dial',
      goal: 'Tap + on the Spice Dial to add a kick of flavor.',
      target: '#btnSpiceUp',
      keys: [],
      touchHint: 'Tap + Spice'
    },
    {
      id: 'serve',
      title: '7. Serve the Bowl',
      goal: 'Press Serve (or Enter) to slide the bowl to your guest!',
      target: '#btnServe',
      keys: ['serve'],
      touchHint: 'Tap Serve'
    },
    {
      id: 'tip',
      title: '8. Collect the Tip',
      goal: 'Tap the glowing Sparkle Coin tip left on the counter!',
      target: '#tipTray .tip-coin-btn',
      keys: [],
      touchHint: 'Tap the Tip Coin'
    },
    {
      id: 'almanac',
      title: '9. Open the Alien Almanac',
      goal: 'Open the Almanac (📖 or Tab) to read the Glorp rule you just learned.',
      target: '#btnAlmanacHud',
      keys: ['almanac'],
      touchHint: 'Tap 📖 Almanac'
    },
    {
      id: 'prep',
      title: '10. Buy Stock in Prep',
      goal: 'Buy a crate of Solar Miso stock to prepare for tomorrow’s rush.',
      target: '#prepItems .prep-buy-stock',
      keys: [],
      touchHint: 'Tap Buy Stock'
    },
    {
      id: 'upgrade',
      title: '11. Buy an Upgrade',
      goal: 'Upgrade your Chiller Dial to make serving cold bowls even smoother!',
      target: '#prepItems .prep-buy-upgrade',
      keys: [],
      touchHint: 'Tap Buy Upgrade'
    }
  ]
};