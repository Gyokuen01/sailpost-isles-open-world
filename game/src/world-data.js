// Sailpost Isles world data: regions, landmarks, roads and the delivery chain.
// The title numbers come straight from these tables: 6 regions, 18 landmarks,
// 12 chained deliveries, 4 sailcarts parked around the isles.

export const WORLD_WIDTH = 4800;
export const WORLD_HEIGHT = 3600;
export const WORLD_SEED = 20261224;

export const REGIONS = [
  { id: "golden-steppe", name: "Golden Steppe", x: 850, y: 2350, ground: "#e6c65e", patch: "#d9b44a", detail: "#c39a35" },
  { id: "verdant-vale", name: "Verdant Vale", x: 1450, y: 1500, ground: "#79c255", patch: "#67ad45", detail: "#4c8a34" },
  { id: "pinefrost-heights", name: "Pinefrost Heights", x: 3950, y: 650, ground: "#d7ecf2", patch: "#bcdde8", detail: "#5d8a7a" },
  { id: "coral-coast", name: "Coral Coast", x: 2650, y: 3000, ground: "#f0d18c", patch: "#e4bd72", detail: "#c99a4e" },
  { id: "mistmarsh", name: "Mistmarsh", x: 700, y: 700, ground: "#77ab8b", patch: "#639475", detail: "#47755a" },
  { id: "ember-dunes", name: "Ember Dunes", x: 3650, y: 2150, ground: "#e59a55", patch: "#d4833f", detail: "#b96a2e" },
];

export const LANDMARKS = [
  { id: "sunpost-town", name: "Sunpost Town", kind: "town", x: 1150, y: 2050, color: "#c94f38" },
  { id: "brinewatch-lighthouse", name: "Brinewatch Lighthouse", kind: "lighthouse", x: 3380, y: 3020, color: "#e8e3d5" },
  { id: "windmill-three-sails", name: "Windmill of Three Sails", kind: "windmill", x: 1780, y: 1720, color: "#f3e5c3" },
  { id: "verdant-market", name: "Verdant Market", kind: "market", x: 1480, y: 1220, color: "#3f9142" },
  { id: "mistmarsh-shrine", name: "Mistmarsh Shrine", kind: "shrine", x: 620, y: 620, color: "#7a5fa0" },
  { id: "frogfen-village", name: "Frogfen Village", kind: "village", x: 980, y: 950, color: "#4e9a8f" },
  { id: "pinefrost-observatory", name: "Pinefrost Observatory", kind: "observatory", x: 3980, y: 520, color: "#41618f" },
  { id: "snowpine-lodge", name: "Snowpine Lodge", kind: "lodge", x: 3420, y: 880, color: "#8a5a33" },
  { id: "ember-oasis", name: "Ember Oasis", kind: "oasis", x: 3620, y: 2180, color: "#2e9db4" },
  { id: "sunstone-ruins", name: "Sunstone Ruins", kind: "ruins", x: 4140, y: 2480, color: "#d9a441" },
  { id: "coral-harbor", name: "Coral Harbor", kind: "harbor", x: 2520, y: 2920, color: "#d96c4f" },
  { id: "gullrock-pier", name: "Gullrock Pier", kind: "pier", x: 3020, y: 2980, color: "#5b7d99" },
  { id: "golden-wheat-farm", name: "Golden Wheat Farm", kind: "farm", x: 680, y: 2580, color: "#c9972f" },
  { id: "steppe-standing-stones", name: "Steppe Standing Stones", kind: "stones", x: 480, y: 1880, color: "#8d8577" },
  { id: "riverbend-bridge", name: "Riverbend Bridge", kind: "bridge", x: 2620, y: 1480, color: "#9a6a3d" },
  { id: "lake-miren-chapel", name: "Lake Miren Chapel", kind: "chapel", x: 1520, y: 680, color: "#e5ddc8" },
  { id: "cinderpeak-lookout", name: "Cinderpeak Lookout", kind: "tower", x: 4240, y: 1320, color: "#6e4a3a" },
  { id: "willowmere-inn", name: "Willowmere Inn", kind: "inn", x: 2080, y: 2380, color: "#a85b7c" },
];

// Bridge decks where roads cross the river; walking and driving are allowed here.
export const BRIDGES = [
  { id: "riverbend-deck", x: 2620, y: 1480, radius: 150 },
  { id: "willow-deck", x: 1980, y: 2380, radius: 150 },
];

// Road graph nodes: landmark ids plus the two bridge decks.
export const ROAD_EDGES = [
  ["sunpost-town", "windmill-three-sails"],
  ["sunpost-town", "golden-wheat-farm"],
  ["sunpost-town", "steppe-standing-stones"],
  ["sunpost-town", "willowmere-inn"],
  ["sunpost-town", "frogfen-village"],
  ["windmill-three-sails", "verdant-market"],
  ["windmill-three-sails", "riverbend-bridge"],
  ["verdant-market", "frogfen-village"],
  ["verdant-market", "lake-miren-chapel"],
  ["frogfen-village", "mistmarsh-shrine"],
  ["mistmarsh-shrine", "lake-miren-chapel"],
  ["lake-miren-chapel", "snowpine-lodge"],
  ["snowpine-lodge", "pinefrost-observatory"],
  ["snowpine-lodge", "riverbend-bridge"],
  ["riverbend-bridge", "cinderpeak-lookout"],
  ["riverbend-bridge", "ember-oasis"],
  ["cinderpeak-lookout", "sunstone-ruins"],
  ["ember-oasis", "sunstone-ruins"],
  ["ember-oasis", "brinewatch-lighthouse"],
  ["willowmere-inn", "willow-deck"],
  ["willow-deck", "coral-harbor"],
  ["willowmere-inn", "ember-oasis"],
  ["coral-harbor", "gullrock-pier"],
  ["gullrock-pier", "brinewatch-lighthouse"],
  ["golden-wheat-farm", "willowmere-inn"],
  ["steppe-standing-stones", "mistmarsh-shrine"],
];

export const RIVER_POINTS = [
  { x: 3650, y: 240 },
  { x: 3080, y: 820 },
  { x: 2620, y: 1480 },
  { x: 2280, y: 1980 },
  { x: 1980, y: 2380 },
  { x: 1700, y: 2880 },
  { x: 1560, y: 3380 },
];

export const LAKE = { x: 1500, y: 1020, rx: 430, ry: 250 };
export const SEA_LINE_Y = 3240;

export const MOUNTAINS = [
  { x: 3750, y: 420, r: 170 },
  { x: 4080, y: 760, r: 150 },
  { x: 4380, y: 480, r: 180 },
  { x: 4320, y: 1050, r: 140 },
  { x: 4480, y: 1600, r: 160 },
  { x: 4550, y: 2200, r: 150 },
  { x: 330, y: 420, r: 130 },
  { x: 420, y: 3100, r: 150 },
];

// Four sailcarts wait at settlements; any of them can be driven.
export const SAILCART_SPAWNS = [
  { x: 1265, y: 2135, angle: -0.5, sail: "#f4f1e6", trim: "#e4572e" },
  { x: 2440, y: 2840, angle: 0.4, sail: "#fdf6d8", trim: "#1d7874" },
  { x: 3540, y: 2260, angle: 2.6, sail: "#fdeeda", trim: "#7a5fa0" },
  { x: 3340, y: 960, angle: 1.2, sail: "#eef6fb", trim: "#41618f" },
];

// The chained post run: pick a parcel up, carry it across the isles, repeat.
export const DELIVERY_CHAIN = [
  { from: "sunpost-town", to: "brinewatch-lighthouse", parcel: "lamp oil and a birthday cake", reward: 40 },
  { from: "brinewatch-lighthouse", to: "coral-harbor", parcel: "a crate of bottled sea songs", reward: 35 },
  { from: "coral-harbor", to: "willowmere-inn", parcel: "fresh coral trout on ice", reward: 45 },
  { from: "willowmere-inn", to: "windmill-three-sails", parcel: "a sack of golden flour", reward: 40 },
  { from: "windmill-three-sails", to: "verdant-market", parcel: "three sails, neatly folded", reward: 35 },
  { from: "verdant-market", to: "frogfen-village", parcel: "a jar of singing frogs", reward: 45 },
  { from: "frogfen-village", to: "mistmarsh-shrine", parcel: "lantern candles for the shrine", reward: 50 },
  { from: "mistmarsh-shrine", to: "lake-miren-chapel", parcel: "a bell rope and dried herbs", reward: 50 },
  { from: "lake-miren-chapel", to: "snowpine-lodge", parcel: "wool blankets and cocoa", reward: 60 },
  { from: "snowpine-lodge", to: "pinefrost-observatory", parcel: "a polished star lens", reward: 65 },
  { from: "pinefrost-observatory", to: "ember-oasis", parcel: "a map of tomorrow's wind", reward: 80 },
  { from: "ember-oasis", to: "sunstone-ruins", parcel: "the Sunstone Postmaster's seal", reward: 100 },
];

export function landmarkById(id) {
  return LANDMARKS.find((place) => place.id === id);
}

export function nodePosition(id) {
  const landmark = landmarkById(id);
  if (landmark) return landmark;
  return BRIDGES.find((bridge) => bridge.id === id);
}
