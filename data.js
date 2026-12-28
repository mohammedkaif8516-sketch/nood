// ============================================================
// SPACE NOODLE SHOP — SIMPLIFIED RECIPES & UPDATED TUTORIAL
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

  // 4 distinct, easy-to-remember Broths
  broths: [
    { id: 'solar_miso', name: 'Solar Miso', short: 'Miso', color: '#e8a838', icon: '☀️', price: 8, tags: ['yellow', 'savory'] },
    { id: 'void_veggie', name: 'Void Veggie', short: 'Veggie', color: '#3a7d44', icon: '🌿', price: 7, tags: ['green', 'light'] },
    { id: 'comet_chili', name: 'Comet Chili', short: 'Chili', color: '#d93848', icon: '☄️', price: 10, tags: ['red', 'spicy'] },
    { id: 'frostbite_pho', name: 'Frostbite Pho', short: 'Pho', color: '#6ec6e6', icon: '❄️', price: 9, tags: ['blue', 'cold'] }
  ],

  // 3 clear Noodle types
  noodles: [
    { id: 'stardust_ramen', name: 'Stardust Ramen', short: 'Ramen', color: '#ffd166', icon: '🍜', cookTime: 3.0, sweetStart: 0.54, sweetEnd: 0.80, price: 5, tags: ['thin', 'yellow'] },
    { id: 'rocket_udon', name: 'Rocket Udon', short: 'Udon', color: '#f6e7c8', icon: '🍥', cookTime: 4.0, sweetStart: 0.58, sweetEnd: 0.82, price: 6, tags: ['thick', 'white'] },
    { id: 'rainbow_sparkle', name: 'Rainbow Sparkle', short: 'Rainbow', color: '#ff8fc2', icon: '🌈', cookTime: 3.4, sweetStart: 0.56, sweetEnd: 0.80, price: 8, tags: ['rainbow', 'festive'] }
  ],

  // 6 crystal-clear Toppings (clear Red / Yellow / Green / Pink colors & Round / Long / Star shapes)
  toppings: [
    { id: 'plasma_peppers', name: 'Plasma Peppers', short: 'Pepper', icon: '🌶️', shape: 'long', colorName: 'red', color: '#ef476f', price: 4, tags: ['red', 'spicy', 'long'] },
    { id: 'starfruit_slices', name: 'Starfruit', short: 'Starfruit', icon: '⭐', shape: 'star', colorName: 'yellow', color: '#ffd166', price: 4, tags: ['star', 'yellow', 'sweet'] },
    { id: 'space_scallions', name: 'Scallions', short: 'Scallion', icon: '🌱', shape: 'long', colorName: 'green', color: '#06d6a0', price: 2, tags: ['green', 'long'] },
    { id: 'moon_mushrooms', name: 'Mushrooms', short: 'Shroom', icon: '🍄', shape: 'round', colorName: 'brown', color: '#d8c3a5', price: 3, tags: ['round', 'earthy'] },
    { id: 'comet_eggs', name: 'Comet Eggs', short: 'Egg', icon: '🥚', shape: 'round', colorName: 'yellow', color: '#ffe599', price: 3, tags: ['round', 'yellow'] },
    { id: 'nebula_fishcakes', name: 'Fish Cakes', short: 'Fishcake', icon: '🍥', shape: 'round', colorName: 'pink', color: '#ff8fc2', price: 4, tags: ['round', 'pink'] }
  ],

  // Simple 3-step rainbow: Red -> Yellow -> Green
  rainbowOrder: ['red', 'yellow', 'green', 'pink'],

  species: [
    {
      id: 'glorp', name: 'Glorp', color: '#4cc9f0', accent: '#90e0ef', silhouette: 'blob',
      patience: 65, basePay: 22, voicePitch: 240, hintIcon: '❄️', tipType: 'sparkle_credits',
      catchphrase: 'Keep it cold, no steam!', likeLine: 'Ooh, refreshingly chilly!', dislikeLine: 'Too hot! Set Temp to Cool or Frozen!',
      rule: { type: 'all', rules: [{ type: 'temp_in', values: ['frozen', 'cool'] }, { type: 'no_steam' }], summary: 'Temp: Cool or Frozen (no steam).' }
    },
    {
      id: 'zeph', name: 'Zeph', color: '#a8dadc', accent: '#f1faee', silhouette: 'wisp',
      patience: 55, basePay: 24, voicePitch: 420, hintIcon: '🚫⚪', tipType: 'speed_credits',
      catchphrase: 'No round toppings, please!', likeLine: 'Light as a solar wind!', dislikeLine: 'Ew, round toppings! Use Long or Star only.',
      rule: { type: 'no_topping_tag', tag: 'round', summary: 'NO round toppings (use Long or Star).' }
    },
    {
      id: 'bolt9', name: 'Bolt-9', color: '#adb5bd', accent: '#ffd166', silhouette: 'robot',
      patience: 60, basePay: 26, voicePitch: 170, hintIcon: '⚙️3', tipType: 'perfect_credits',
      catchphrase: '3 toppings + Perfect noodles.', likeLine: 'OPTIMAL RATIO ACHIEVED!', dislikeLine: 'Need EXACTLY 3 toppings + Perfect noodles.',
      rule: { type: 'all', rules: [{ type: 'topping_count_exact', count: 3 }, { type: 'doneness_is', value: 'perfect' }], summary: 'EXACTLY 3 toppings + Perfect noodles.' }
    },
    {
      id: 'prismari', name: 'Prismari', color: '#ff8fc2', accent: '#ffd166', silhouette: 'crystal',
      patience: 62, basePay: 28, voicePitch: 510, hintIcon: '🌈', tipType: 'gems',
      catchphrase: 'Red, then Yellow, then Green!', likeLine: 'Dazzling rainbow! Take these gems.', dislikeLine: 'Add toppings in order: Red 🌶️ → Yellow ⭐/🥚 → Green 🌱.',
      rule: { type: 'rainbow_order', minCount: 3, summary: 'Add in order: Red → Yellow → Green.' }
    },
    {
      id: 'moongran', name: 'Moongran', color: '#e0d4f7', accent: '#f6e7c8', silhouette: 'elder',
      patience: 75, basePay: 14, voicePitch: 210, hintIcon: '🌙', tipType: 'postcard',
      catchphrase: 'The usual, dearie...', likeLine: 'Just how I remember it! Here is a postcard.', dislikeLine: 'Check the Almanac for my last bowl!',
      rule: { type: 'match_last_bowl', summary: 'Same bowl as last visit (see Almanac).' }
    },
    {
      id: 'squidling', name: 'Squidling', color: '#7b5ea7', accent: '#06d6a0', silhouette: 'squid',
      patience: 58, basePay: 25, voicePitch: 340, hintIcon: '🦑3', tipType: 'dice_credits',
      catchphrase: 'Mild spice, 3+ different toppings!', likeLine: 'Yum! Rolling my lucky tentacle!', dislikeLine: 'Keep Spice 0–1 and use 3+ different toppings!',
      rule: { type: 'all', rules: [{ type: 'spice_max', value: 1 }, { type: 'unique_toppings_min', count: 3 }], summary: 'Spice 0–1 + 3 different toppings.' }
    },
    {
      id: 'pyrox', name: 'Pyrox', color: '#ef476f', accent: '#ffd166', silhouette: 'lava',
      patience: 52, basePay: 30, voicePitch: 140, hintIcon: '🌋5', tipType: 'bot_buff',
      fixedBroth: 'comet_chili',
      catchphrase: 'Comet Chili, Spice 5, Scorching!', likeLine: 'NOW THAT IS MAGMA! Sous-Bot is fired up!', dislikeLine: 'Must be Comet Chili + Spice 5 + Scorching!',
      rule: { type: 'all', rules: [{ type: 'broth_is', value: 'comet_chili' }, { type: 'spice_exact', value: 5 }, { type: 'temp_in', values: ['scorching'] }], summary: 'Chili broth + Spice 5 + Scorching.' }
    },
    {
      id: 'chrono', name: 'Chrono-Chelo', color: '#06d6a0', accent: '#ffd166', silhouette: 'turtle',
      patience: 65, basePay: 26, voicePitch: 195, hintIcon: '⏳', tipType: 'extra_time',
      catchphrase: 'Serve me fast for extra time!', likeLine: 'Right on time! +15s on the clock!', dislikeLine: 'My timeline is tangled!',
      rule: { type: 'has_broth_and_noodles', summary: 'Any valid bowl—serve fast for +15s!' }
    },
    {
      id: 'hivetwins', name: 'Hive Twins', color: '#ffd166', accent: '#118ab2', silhouette: 'twins',
      patience: 75, basePay: 38, voicePitch: 370, hintIcon: '👯2', tipType: 'double_credits',
      catchphrase: 'Two identical bowls, please.', likeLine: 'Perfect symmetry! Double tip!', dislikeLine: 'Both bowls must be IDENTICAL!',
      rule: { type: 'twin_identical', summary: 'Serve 2 IDENTICAL bowls in a row.' }
    },
    {
      id: 'whisperer', name: 'Whisperer', color: '#cddafd', accent: '#ffffff', silhouette: 'ghost',
      patience: 62, basePay: 24, voicePitch: 490, hintIcon: '💡', tipType: 'recipe_card',
      catchphrase: 'Shh... dim the lights (💡) first...', likeLine: 'So cozy in the dark... take this recipe card.', dislikeLine: 'Too bright! Tap 💡 (or L) to dim lights!',
      rule: { type: 'lights_dimmed', summary: 'Dim the lights (💡 / L) before serving.' }
    },
    {
      id: 'floater', name: 'Floater', color: '#ffafcc', accent: '#bde0fe', silhouette: 'floater',
      patience: 60, basePay: 24, voicePitch: 310, hintIcon: '🚀', tipType: 'ingredients',
      catchphrase: 'Send it up the 🚀 Tube!', likeLine: 'Caught it mid-air! Free stock for you!', dislikeLine: 'Tap 🚀 Tube before pressing Serve!',
      rule: { type: 'via_tube', summary: 'Toggle 🚀 Tube ON before serving.' }
    },
    {
      id: 'zorblax', name: 'Zorblax the Critic', color: '#5c4a3d', accent: '#ef476f', silhouette: 'critic',
      patience: 55, basePay: 34, voicePitch: 160, hintIcon: '🧐', tipType: 'rep_stars',
      catchphrase: 'Follow my special rule today.', likeLine: 'Exquisite! Five stars in the Gazette!', dislikeLine: 'Dreadful! Check my special rule!',
      rule: { type: 'critic_dynamic', summary: 'Special rule changes each visit!' }
    },
    {
      id: 'zorp', name: 'Landlord Zorp', color: '#52b788', accent: '#ffd166', silhouette: 'landlord',
      patience: 60, basePay: 20, voicePitch: 150, hintIcon: '📜', tipType: 'rent_discount',
      catchphrase: 'Keep it Warm or Hot for a rent break.', likeLine: 'Mmm... ◈15 off your rent!', dislikeLine: 'Make it Warm or Hot next time!',
      rule: { type: 'temp_in', values: ['warm', 'hot'], summary: 'Temp: Warm or Hot (lowers rent!).' }
    },
    {
      id: 'queen', name: 'Nebula Queen', color: '#9d4edd', accent: '#ffd166', silhouette: 'queen',
      patience: 68, basePay: 60, voicePitch: 440, hintIcon: '👑', tipType: 'lucky_charm',
      catchphrase: 'Perfect noodles, 3 toppings, no round ones.', likeLine: 'Magnificent! Accept our Lucky Charm!', dislikeLine: 'Needs Perfect noodles + 3 non-round toppings!',
      rule: {
        type: 'all',
        rules: [{ type: 'doneness_is', value: 'perfect' }, { type: 'unique_toppings_min', count: 3 }, { type: 'no_topping_tag', tag: 'round' }],
        summary: 'VIP: Perfect noodles + 3 non-round toppings.'
      }
    }
  ],

  criticRules: [
    { type: 'spice_exact', value: 0, text: 'Critic Rule: Spice 0.' },
    { type: 'doneness_is', value: 'perfect', text: 'Critic Rule: Perfect noodles.' },
    { type: 'temp_in', values: ['hot', 'scorching'], text: 'Critic Rule: Hot or Scorching.' },
    { type: 'no_topping_tag', tag: 'round', text: 'Critic Rule: No round toppings.' }
  ],

  postcards: [
    'Postcard #1: Crater Gardens of Luna-4',
    'Postcard #2: Midnight Soup Ferry at Ring 7',
    'Postcard #3: Uncle Ladle’s First Noodle Cart',
    'Postcard #4: Comet Tail Tea House',
    'Postcard #5: The Great Broth Festival'
  ],

  recipeCards: [
    'Secret Card: Starlight Miso Glaze (+10% Tips)',
    'Secret Card: Whispering Herb Oil (+5% Quality)',
    'Secret Card: Nebula Umami Dust (+10% Tips)'
  ],

  districtSkins: {
    docking_bay: { tint: '#2a2d6e', trim: '#8a7766', label: 'CARGO BAY' },
    market_ring: { tint: '#4a2545', trim: '#ffd166', label: 'MARKET LANTERNS' },
    embassy_row: { tint: '#1b3b6f', trim: '#06d6a0', label: 'EMBASSY FLAGS' },
    lantern_quarter: { tint: '#3c1e4a', trim: '#ff8fc2', label: 'PAPER LIGHTS' },
    grand_concourse: { tint: '#3b325c', trim: '#ffd166', label: 'MARBLE & GOLD' }
  },

  events: [
    { id: 'comet_shower', name: '☄️ Comet Shower Rush', desc: 'Extra guests arrive, +30% tips!' },
    { id: 'zero_gravity', name: '🪐 Zero-Gravity Hour', desc: 'Floating ingredients! Tap orbs on screen to catch bonus credits!' },
    { id: 'power_outage', name: '🏮 Power Outage', desc: 'Running by warm lantern light! Whisperers feel right at home.' },
    { id: 'health_inspector', name: '📋 Health Inspector Visit', desc: 'Keep counter cleanliness above 85% for a ◈ 30 bonus!' },
    { id: 'festival_day', name: '🎉 Nebula Festival Day', desc: 'Festive mood! +35% pay on all bowls today!' }
  ],

  districts: [
    { id: 'docking_bay', name: 'Docking Bay Alley', days: [1, 6], rent: 120, speciesPool: ['glorp', 'zeph', 'bolt9'] },
    { id: 'market_ring', name: 'Market Ring', days: [7, 12], rent: 180, speciesPool: ['glorp', 'zeph', 'bolt9', 'prismari', 'squidling', 'moongran', 'zorp'] },
    { id: 'embassy_row', name: 'Embassy Row', days: [13, 18], rent: 240, speciesPool: ['prismari', 'squidling', 'pyrox', 'chrono', 'hivetwins', 'zorblax'] },
    { id: 'lantern_quarter', name: 'Lantern Quarter', days: [19, 24], rent: 300, speciesPool: ['whisperer', 'floater', 'pyrox', 'chrono', 'zorblax'] },
    { id: 'grand_concourse', name: 'The Grand Concourse', days: [25, 30], rent: 380, speciesPool: ['glorp', 'prismari', 'pyrox', 'hivetwins', 'whisperer', 'floater', 'queen'] }
  ],

  upgrades: [
    { id: 'cooker', name: 'Turbo Noodle Cooker', icon: '⚡', desc: 'Cooks noodles 20% faster per level.', baseCost: 35, maxLevel: 3 },
    { id: 'sweetSpot', name: 'Precision Strainer', icon: '🎯', desc: 'Widens the green Perfect noodle arc.', baseCost: 30, maxLevel: 3 },
    { id: 'seats', name: 'Extra Counter Stool', icon: '🪑', desc: 'Adds +1 customer seat (max 4).', baseCost: 55, maxLevel: 1 },
    { id: 'sousBot', name: 'Sous-Bot 9 Auto-Lift', icon: '🤖', desc: 'Sous-Bot 9 auto-lifts noodles inside the green arc!', baseCost: 65, maxLevel: 2 },
    { id: 'neon', name: 'Deluxe Neon Sign', icon: '✨', desc: '+15% base tip value from happy guests.', baseCost: 45, maxLevel: 2 }
  ],

  storyCutscenes: {
    1: {
      speaker: '💌 Uncle Ladle',
      title: 'A Letter from Uncle Ladle',
      text: '“My dear chef! Nebula Noodles is yours now. Keep Landlord Zorp happy, learn every alien’s secret food rule, and don’t let Chef Vortex from Galactic Ramen Corp steal our cozy corner of the station!”'
    },
    7: {
      speaker: '📜 Landlord Zorp',
      title: 'Welcome to Market Ring!',
      text: '“Not bad! You survived Docking Bay Alley. Market Ring has pickier guests—Prismari crystal folk, Squidlings, and sweet Moongrans. Serve me a Warm or Hot bowl when I drop by and I’ll shave credits off your rent!”'
    },
    13: {
      speaker: '👨‍🍳 Chef Vortex (Rival)',
      title: 'Galactic Ramen Corp Arrives',
      text: '“Still boiling broth by hand? Cute. In Embassy Row you’ll face Zorblax the Critic and fiery Pyrox guests. Let’s see if your tiny stall survives until the Golden Ladle Cook-Off on Day 30!”'
    },
    19: {
      speaker: '🤖 Sous-Bot 9',
      title: 'Lantern Quarter Lights',
      text: '“BEEP! Lantern Quarter is full of shy Whisperers (dim the lights with 💡) and ceiling-booth Floaters (use 🚀 Tube). Stay calm—you’ve got this!”'
    },
    25: {
      speaker: '👑 Station Announcement',
      title: 'The Grand Concourse',
      text: '“Final week! Her Radiance the Nebula Queen is visiting the Grand Concourse. Impress everyone and prepare for Chef Vortex’s Day 30 Golden Ladle Championship!”'
    },
    30: {
      speaker: '👨‍🍳 Chef Vortex — FINAL COOK-OFF',
      title: 'The Golden Ladle Championship!',
      text: '“This is it! Day 30! Every bowl you serve today is judged for the Golden Ladle. Show the whole station what Nebula Noodles is made of!”'
    }
  },

  endings: {
    golden_ladle: {
      title: '🏆 Ending 1: The Golden Ladle',
      text: 'You beat Chef Vortex in a landslide! With a thriving bank account and a 4+ star reputation, you buy the stall outright from Zorp and hang the Golden Ladle above the counter. Uncle Ladle sends a tearful postcard from the Nebula Spa. Endless Mode is now unlocked!'
    },
    heart_of_station: {
      title: '💖 Ending 2: Heart of the Station',
      text: 'Even without corporate millions, your kindness and sky-high reputation won over every species on the station. The neighborhood pools together to keep Nebula Noodles open forever—and even Chef Vortex sneaks in for a midnight bowl. Endless Mode is now unlocked!'
    },
    little_shop: {
      title: '🍜 Ending 3: The Little Shop That Could',
      text: 'Credits were tight and the rush was wild, but you kept the broth warm for all 30 days. Regulars still pack the stools every night, trading stories under the soft neon glow. Your cozy little stall lives on—Endless Mode is now unlocked!'
    }
  },

  achievements: [
    { id: 'perfect_day', name: 'Perfect Day', icon: '🌟', desc: 'Serve 3+ bowls in a day with zero mistakes.' },
    { id: 'met_everyone', name: 'Met Everyone', icon: '👽', desc: 'Discover all 14 alien species in the Almanac.' },
    { id: 'rainbow_bowl', name: 'Rainbow Bowl', icon: '🌈', desc: 'Serve a valid Rainbow-order bowl to a Prismari.' },
    { id: 'zero_complaints', name: 'Zero Complaints', icon: '😊', desc: 'Finish a full service shift with 0 unhappy guests.' },
    { id: 'golden_ladle', name: 'Golden Ladle Champion', icon: '🏆', desc: 'Complete Day 30 and unlock Endless Mode.' }
  ],

  stationNews: [
    'Station News: A tour bus of Glorps just docked—keep the chiller handy!',
    'Station News: Wind-surfing Zephs are passing through. Watch out for round toppings!',
    'Station News: Bolt-9 maintenance crew on lunch break—exact 3 toppings + Perfect noodles.',
    'Station News: Prismari crystal traders spotted in the market—Red → Yellow → Green!',
    'Station News: Pyrox engineers craving Comet Chili at Spice 5 Scorching!',
    'Station News: Landlord Zorp is inspecting stalls today. A Warm or Hot bowl lowers rent!'
  ],

  // Updated Interactive Tutorial (aligned with Live Ticket Checklists & Simplified Recipes)
  tutorialSteps: [
    {
      id: 'ticket',
      title: '1. Read the Tickets',
      goal: 'Tap Glorp’s ticket (Seat 1). We have two guests—let’s prep both bowls at the same time!',
      target: '#ticketRail .ticket',
      keys: ['prevTicket', 'nextTicket'],
      touchHint: 'Tap Glorp’s ticket'
    },
    {
      id: 'broth',
      title: '2. Pour Broth (Bowl 1)',
      goal: 'Tap Solar Miso (☀️) to start Glorp’s bowl in Bowl 1.',
      target: '#brothButtons .item-btn',
      keys: ['ing1'],
      touchHint: 'Tap ☀️ Miso'
    },
    {
      id: 'temp',
      title: '3. Chill Bowl 1 (Cold)',
      goal: 'Glorps hate steam! Tap ❄ Cooler until Temp is Cool or Frozen.',
      target: '#btnTempDown',
      keys: [],
      touchHint: 'Tap ❄ Cooler'
    },
    {
      id: 'cook_start',
      title: '4. Start Noodles Cooking',
      goal: 'Tap Ramen (🍜) in Bowl 1. Don’t wait—let’s prep Bowl 2 while it boils!',
      target: '#noodleButtons .item-btn',
      keys: ['ing4'],
      touchHint: 'Tap 🍜 Ramen'
    },
    {
      id: 'switch_bowl',
      title: '5. Switch to Bowl 2',
      goal: 'Multitask! While Bowl 1 boils on its own timer, tap Bowl 2 (or press B).',
      target: '#bowlSlotsBar .bowl-slot[data-slot="1"]',
      keys: ['switchBowl'],
      touchHint: 'Tap Bowl 2'
    },
    {
      id: 'bowl2_broth',
      title: '6. Prep Bowl 2 Simultaneously',
      goal: 'Bowl 1 is still cooking! Pour Veggie (🌿) into Bowl 2 for the Zeph guest.',
      target: '#brothButtons .item-btn[data-id="void_veggie"]',
      keys: ['ing2'],
      touchHint: 'Tap 🌿 Veggie'
    },
    {
      id: 'lift_bowl1',
      title: '7. Switch Back & Lift Bowl 1',
      goal: 'Switch back to Bowl 1 and tap LIFT NOW! (or Space) inside the green arc!',
      target: '#btnCookLift',
      keys: ['switchBowl', 'lift'],
      touchHint: 'Tap Bowl 1, then LIFT NOW!'
    },
    {
      id: 'toppings',
      title: '8. Add a Topping (Bowl 1)',
      goal: 'Each topping shows a color dot & shape. Tap or drag any topping into Bowl 1!',
      target: '#stationToppings',
      keys: ['ing6'],
      touchHint: 'Tap or drag a topping'
    },
    {
      id: 'serve',
      title: '9. Serve Bowl 1 (Bowl 2 Stays!)',
      goal: 'Press Serve (or Enter) to deliver Glorp’s bowl. Bowl 2 stays waiting on the counter!',
      target: '#btnServe',
      keys: ['serve'],
      touchHint: 'Tap Serve'
    },
    {
      id: 'tip',
      title: '10. Collect the Tip',
      goal: 'Tap the glowing Sparkle Coin tip left on the counter!',
      target: '#tipTray .tip-coin-btn',
      keys: [],
      touchHint: 'Tap the Tip Coin'
    },
    {
      id: 'almanac',
      title: '11. Check the Alien Almanac',
      goal: 'Open the Almanac (📖 or Tab) anytime to see every species rule you discover.',
      target: '#btnAlmanacHud',
      keys: ['almanac'],
      touchHint: 'Tap 📖 Almanac'
    },
    {
      id: 'prep',
      title: '12. Buy Stock in Prep',
      goal: 'Grab a crate of Solar Miso stock to stay ready for tomorrow’s rush.',
      target: '#prepItems .prep-buy-stock',
      keys: [],
      touchHint: 'Tap Buy Stock'
    },
    {
      id: 'upgrade',
      title: '13. Buy an Upgrade',
      goal: 'Pick up the Frost-Boost Chiller upgrade to finish training!',
      target: '#prepItems .prep-buy-upgrade',
      keys: [],
      touchHint: 'Tap Buy Upgrade'
    }
  ]
};
