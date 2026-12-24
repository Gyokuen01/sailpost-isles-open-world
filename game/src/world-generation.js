// Procedural world generation for Sailpost Isles.
// A fixed seed builds the same isles every run: six painted regions, a river
// with two bridge decks, a lake, a southern sea, roads between landmarks,
// forests, fields, settlements and hidden collectibles.

import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  WORLD_SEED,
  REGIONS,
  LANDMARKS,
  ROAD_EDGES,
  RIVER_POINTS,
  LAKE,
  SEA_LINE_Y,
  MOUNTAINS,
  BRIDGES,
  nodePosition,
} from "./world-data.js";

export const TERRAIN_SCALE = 0.5;

export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function hashNoise(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

export function regionAt(x, y) {
  let best = REGIONS[0];
  let bestScore = Infinity;
  for (const region of REGIONS) {
    const dx = x - region.x;
    const dy = y - region.y;
    const wobble = Math.sin(x * 0.0016 + region.x) * 260 + Math.cos(y * 0.0019 + region.y) * 260;
    const score = dx * dx + dy * dy + wobble * 900;
    if (score < bestScore) {
      bestScore = score;
      best = region;
    }
  }
  return best;
}

function distanceToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lengthSq = abx * abx + aby * aby || 1;
  let t = ((px - ax) * abx + (py - ay) * aby) / lengthSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  return Math.hypot(px - cx, py - cy);
}

export function distanceToRiver(x, y) {
  let best = Infinity;
  for (let i = 0; i < RIVER_POINTS.length - 1; i += 1) {
    const a = RIVER_POINTS[i];
    const b = RIVER_POINTS[i + 1];
    best = Math.min(best, distanceToSegment(x, y, a.x, a.y, b.x, b.y));
  }
  return best;
}

export function isOnBridgeDeck(x, y) {
  return BRIDGES.some((bridge) => Math.hypot(x - bridge.x, y - bridge.y) < bridge.radius);
}

export function isWaterAt(x, y) {
  if (isOnBridgeDeck(x, y)) return false;
  const lakeDx = (x - LAKE.x) / LAKE.rx;
  const lakeDy = (y - LAKE.y) / LAKE.ry;
  if (lakeDx * lakeDx + lakeDy * lakeDy < 1) return true;
  if (y > SEA_LINE_Y + Math.sin(x * 0.004) * 55) return true;
  if (distanceToRiver(x, y) < 58) return true;
  return false;
}

export function isMountainAt(x, y) {
  return MOUNTAINS.some((peak) => Math.hypot(x - peak.x, y - peak.y) < peak.r * 0.72);
}

export function isBlockedAt(x, y) {
  if (x < 46 || y < 46 || x > WORLD_WIDTH - 46 || y > WORLD_HEIGHT - 46) return true;
  return isWaterAt(x, y) || isMountainAt(x, y);
}

export function distanceToNearestRoad(x, y) {
  let best = Infinity;
  for (const [fromId, toId] of ROAD_EDGES) {
    const a = nodePosition(fromId);
    const b = nodePosition(toId);
    best = Math.min(best, distanceToSegment(x, y, a.x, a.y, b.x, b.y));
  }
  return best;
}

export function surfaceSpeedFactor(x, y) {
  if (isOnBridgeDeck(x, y)) return 1;
  if (distanceToNearestRoad(x, y) < 52) return 1.18;
  const region = regionAt(x, y);
  if (region.id === "mistmarsh") return 0.62;
  if (region.id === "ember-dunes") return 0.74;
  if (region.id === "pinefrost-heights") return 0.8;
  return 0.92;
}

function paintRegionGround(ctx) {
  const tile = 90;
  for (let y = 0; y < WORLD_HEIGHT; y += tile) {
    for (let x = 0; x < WORLD_WIDTH; x += tile) {
      const region = regionAt(x + tile / 2, y + tile / 2);
      const n = hashNoise(x / tile, y / tile);
      ctx.fillStyle = n > 0.84 ? region.patch : region.ground;
      ctx.fillRect(x, y, tile + 1, tile + 1);
      if (n > 0.9) {
        ctx.fillStyle = region.detail;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.ellipse(x + tile * n, y + tile * (1 - n), 22, 10, n * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
}

function paintSeaAndLake(ctx) {
  const seaGradient = ctx.createLinearGradient(0, SEA_LINE_Y - 160, 0, WORLD_HEIGHT);
  seaGradient.addColorStop(0, "#39b5c4");
  seaGradient.addColorStop(1, "#1668a0");
  ctx.fillStyle = seaGradient;
  ctx.beginPath();
  ctx.moveTo(0, WORLD_HEIGHT);
  for (let x = 0; x <= WORLD_WIDTH; x += 80) {
    ctx.lineTo(x, SEA_LINE_Y + Math.sin(x * 0.004) * 55);
  }
  ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let x = 0; x <= WORLD_WIDTH; x += 80) {
    const y = SEA_LINE_Y + Math.sin(x * 0.004) * 55 + 16;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const lakeGradient = ctx.createRadialGradient(LAKE.x, LAKE.y, 60, LAKE.x, LAKE.y, LAKE.rx);
  lakeGradient.addColorStop(0, "#4fc3cf");
  lakeGradient.addColorStop(1, "#1d7fa8");
  ctx.fillStyle = lakeGradient;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f0dcae";
  ctx.lineWidth = 16;
  ctx.stroke();
}

function paintRiver(ctx) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#e8d9a8";
  ctx.lineWidth = 138;
  ctx.beginPath();
  RIVER_POINTS.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.stroke();
  ctx.strokeStyle = "#2f9ec4";
  ctx.lineWidth = 112;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 10;
  ctx.setLineDash([46, 70]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function paintRoads(ctx) {
  ctx.lineCap = "round";
  for (const pass of [
    { color: "#b98d54", width: 76 },
    { color: "#e7cd97", width: 62 },
    { color: "#f2dfae", width: 40 },
  ]) {
    ctx.strokeStyle = pass.color;
    ctx.lineWidth = pass.width;
    for (const [fromId, toId] of ROAD_EDGES) {
      const a = nodePosition(fromId);
      const b = nodePosition(toId);
      const midX = (a.x + b.x) / 2 + Math.sin(a.x * 0.01 + b.y * 0.01) * 90;
      const midY = (a.y + b.y) / 2 + Math.cos(a.y * 0.01 + b.x * 0.01) * 90;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(midX, midY, b.x, b.y);
      ctx.stroke();
    }
  }
}

function paintBridgeDecks(ctx) {
  for (const bridge of BRIDGES) {
    ctx.save();
    ctx.translate(bridge.x, bridge.y);
    ctx.rotate(-0.62);
    ctx.fillStyle = "#8a5a33";
    ctx.fillRect(-150, -52, 300, 104);
    ctx.fillStyle = "#a87444";
    for (let x = -144; x < 144; x += 24) ctx.fillRect(x, -48, 16, 96);
    ctx.fillStyle = "#6e4525";
    ctx.fillRect(-150, -58, 300, 12);
    ctx.fillRect(-150, 46, 300, 12);
    ctx.restore();
  }
}

function paintFarmFields(ctx, random) {
  const farm = LANDMARKS.find((place) => place.id === "golden-wheat-farm");
  const fieldColors = ["#d9a441", "#c9972f", "#8fbf4d", "#e6c65e"];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const x = farm.x - 330 + col * 165;
      const y = farm.y + 120 + row * 120;
      ctx.fillStyle = fieldColors[(row + col) % fieldColors.length];
      ctx.fillRect(x, y, 150, 104);
      ctx.strokeStyle = "rgba(90,60,20,0.35)";
      ctx.lineWidth = 3;
      for (let line = 12; line < 104; line += 16) {
        ctx.beginPath();
        ctx.moveTo(x + 6, y + line);
        ctx.lineTo(x + 144, y + line + (random() - 0.5) * 6);
        ctx.stroke();
      }
    }
  }
}

function paintSettlementHouses(ctx, random) {
  const settlements = [
    { id: "sunpost-town", count: 16, spread: 300 },
    { id: "frogfen-village", count: 10, spread: 230 },
    { id: "coral-harbor", count: 12, spread: 260 },
    { id: "verdant-market", count: 9, spread: 220 },
    { id: "willowmere-inn", count: 7, spread: 190 },
    { id: "golden-wheat-farm", count: 6, spread: 200 },
  ];
  const roofColors = ["#c94f38", "#41618f", "#3f9142", "#a85b7c", "#d9832e", "#1d7874"];
  for (const settlement of settlements) {
    const center = LANDMARKS.find((place) => place.id === settlement.id);
    for (let i = 0; i < settlement.count; i += 1) {
      const angle = random() * Math.PI * 2;
      const dist = 120 + random() * settlement.spread;
      const x = center.x + Math.cos(angle) * dist;
      const y = center.y + Math.sin(angle) * dist * 0.78;
      if (isWaterAt(x, y) || distanceToNearestRoad(x, y) < 66) continue;
      const w = 58 + random() * 34;
      const h = 46 + random() * 26;
      ctx.fillStyle = "rgba(60,40,20,0.25)";
      ctx.fillRect(x - w / 2 + 7, y - h / 2 + 9, w, h);
      ctx.fillStyle = "#f6ead2";
      ctx.fillRect(x - w / 2, y - h / 2, w, h);
      ctx.fillStyle = roofColors[Math.floor(random() * roofColors.length)];
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 8, y - h / 2 + 6);
      ctx.lineTo(x, y - h / 2 - 30);
      ctx.lineTo(x + w / 2 + 8, y - h / 2 + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#5b3a22";
      ctx.fillRect(x - 8, y + h / 2 - 24, 16, 24);
      ctx.fillStyle = "#ffe9a3";
      ctx.fillRect(x - w / 2 + 10, y - 8, 13, 13);
      ctx.fillRect(x + w / 2 - 23, y - 8, 13, 13);
    }
  }
}

function paintMountains(ctx) {
  for (const peak of MOUNTAINS) {
    ctx.fillStyle = "rgba(50,60,80,0.28)";
    ctx.beginPath();
    ctx.ellipse(peak.x + 26, peak.y + peak.r * 0.62, peak.r * 1.05, peak.r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7d8aa0";
    ctx.beginPath();
    ctx.moveTo(peak.x - peak.r, peak.y + peak.r * 0.66);
    ctx.lineTo(peak.x, peak.y - peak.r);
    ctx.lineTo(peak.x + peak.r, peak.y + peak.r * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#5d6b82";
    ctx.beginPath();
    ctx.moveTo(peak.x, peak.y - peak.r);
    ctx.lineTo(peak.x + peak.r, peak.y + peak.r * 0.66);
    ctx.lineTo(peak.x + peak.r * 0.18, peak.y + peak.r * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(peak.x - peak.r * 0.34, peak.y - peak.r * 0.42);
    ctx.lineTo(peak.x, peak.y - peak.r);
    ctx.lineTo(peak.x + peak.r * 0.34, peak.y - peak.r * 0.42);
    ctx.lineTo(peak.x + peak.r * 0.12, peak.y - peak.r * 0.3);
    ctx.lineTo(peak.x - peak.r * 0.1, peak.y - peak.r * 0.36);
    ctx.closePath();
    ctx.fill();
  }
}

function scatterNature(ctx, random) {
  const treeSpots = [];
  for (let i = 0; i < 2600; i += 1) {
    const x = 60 + random() * (WORLD_WIDTH - 120);
    const y = 60 + random() * (WORLD_HEIGHT - 120);
    const region = regionAt(x, y);
    const density =
      region.id === "verdant-vale" ? 0.9 :
      region.id === "pinefrost-heights" ? 0.85 :
      region.id === "mistmarsh" ? 0.8 :
      region.id === "golden-steppe" ? 0.32 :
      region.id === "coral-coast" ? 0.28 : 0.1;
    if (random() > density) continue;
    if (isWaterAt(x, y) || isMountainAt(x, y)) continue;
    if (distanceToNearestRoad(x, y) < 58) continue;
    if (LANDMARKS.some((place) => Math.hypot(x - place.x, y - place.y) < 130)) continue;
    treeSpots.push({ x, y, region: region.id, size: 0.75 + random() * 0.8, tint: random() });
  }
  treeSpots.sort((a, b) => a.y - b.y);
  for (const tree of treeSpots) {
    const s = tree.size;
    ctx.fillStyle = "rgba(40,60,30,0.28)";
    ctx.beginPath();
    ctx.ellipse(tree.x + 10 * s, tree.y + 16 * s, 30 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    if (tree.region === "pinefrost-heights" || tree.region === "mistmarsh") {
      ctx.fillStyle = tree.region === "pinefrost-heights" ? "#2f6b57" : "#3d7a52";
      for (let layer = 0; layer < 3; layer += 1) {
        const w = (44 - layer * 10) * s;
        const topY = tree.y - (18 + layer * 24) * s;
        ctx.beginPath();
        ctx.moveTo(tree.x - w / 2, topY + 34 * s);
        ctx.lineTo(tree.x, topY);
        ctx.lineTo(tree.x + w / 2, topY + 34 * s);
        ctx.closePath();
        ctx.fill();
      }
      if (tree.region === "pinefrost-heights") {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.beginPath();
        ctx.moveTo(tree.x - 9 * s, tree.y - 58 * s);
        ctx.lineTo(tree.x, tree.y - 74 * s);
        ctx.lineTo(tree.x + 9 * s, tree.y - 58 * s);
        ctx.closePath();
        ctx.fill();
      }
    } else if (tree.region === "coral-coast" || tree.region === "ember-dunes") {
      ctx.strokeStyle = "#8a5a33";
      ctx.lineWidth = 7 * s;
      ctx.beginPath();
      ctx.moveTo(tree.x, tree.y + 18 * s);
      ctx.quadraticCurveTo(tree.x + 8 * s, tree.y - 16 * s, tree.x + 20 * s, tree.y - 34 * s);
      ctx.stroke();
      ctx.strokeStyle = "#2e9e5b";
      ctx.lineWidth = 6 * s;
      for (let frond = 0; frond < 6; frond += 1) {
        const angle = (frond / 6) * Math.PI * 2 + tree.tint;
        ctx.beginPath();
        ctx.moveTo(tree.x + 20 * s, tree.y - 34 * s);
        ctx.quadraticCurveTo(
          tree.x + 20 * s + Math.cos(angle) * 30 * s,
          tree.y - 34 * s + Math.sin(angle) * 16 * s - 12 * s,
          tree.x + 20 * s + Math.cos(angle) * 46 * s,
          tree.y - 34 * s + Math.sin(angle) * 30 * s + 8 * s,
        );
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#6e4525";
      ctx.fillRect(tree.x - 5 * s, tree.y, 10 * s, 22 * s);
      const greens = ["#3f9142", "#57a639", "#2e7d46", "#74b72e"];
      ctx.fillStyle = greens[Math.floor(tree.tint * greens.length)];
      ctx.beginPath();
      ctx.arc(tree.x, tree.y - 22 * s, 30 * s, 0, Math.PI * 2);
      ctx.arc(tree.x - 22 * s, tree.y - 8 * s, 21 * s, 0, Math.PI * 2);
      ctx.arc(tree.x + 22 * s, tree.y - 8 * s, 21 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.arc(tree.x - 10 * s, tree.y - 34 * s, 13 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Flower and grass speckles for texture at walking scale.
  const speckleColors = ["#ffffff", "#ffd93d", "#ff8fab", "#c77dff"];
  for (let i = 0; i < 1500; i += 1) {
    const x = random() * WORLD_WIDTH;
    const y = random() * WORLD_HEIGHT;
    if (isWaterAt(x, y) || distanceToNearestRoad(x, y) < 44) continue;
    ctx.fillStyle = speckleColors[Math.floor(random() * speckleColors.length)];
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function buildTerrainCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(WORLD_WIDTH * TERRAIN_SCALE);
  canvas.height = Math.round(WORLD_HEIGHT * TERRAIN_SCALE);
  const ctx = canvas.getContext("2d");
  ctx.scale(TERRAIN_SCALE, TERRAIN_SCALE);
  const random = makeSeededRandom(WORLD_SEED);
  paintRegionGround(ctx);
  paintFarmFields(ctx, random);
  paintSeaAndLake(ctx);
  paintRiver(ctx);
  paintRoads(ctx);
  paintBridgeDecks(ctx);
  paintSettlementHouses(ctx, random);
  scatterNature(ctx, random);
  paintMountains(ctx);
  return canvas;
}

export function scatterCollectibles() {
  const random = makeSeededRandom(WORLD_SEED + 77);
  const windMotes = [];
  let guard = 0;
  while (windMotes.length < 36 && guard < 4000) {
    guard += 1;
    const x = 140 + random() * (WORLD_WIDTH - 280);
    const y = 140 + random() * (WORLD_HEIGHT - 420);
    if (isBlockedAt(x, y)) continue;
    windMotes.push({ x, y, taken: false, phase: random() * Math.PI * 2 });
  }
  const hiddenStamps = LANDMARKS.slice(0, 12).map((place, index) => {
    const angle = index * 2.39996;
    return {
      x: place.x + Math.cos(angle) * 210,
      y: place.y + Math.sin(angle) * 170,
      taken: false,
      near: place.name,
    };
  }).filter((stamp) => !isBlockedAt(stamp.x, stamp.y));
  return { windMotes, hiddenStamps };
}
