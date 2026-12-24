// Sailpost Isles main game: input, camera, the frame loop and render order.
// Open world courier game — walk or ride a wind-powered sailcart between
// 18 landmarks across 6 regions, following the road route and the shifting
// wind, delivering a chain of 12 parcels.

import { WORLD_WIDTH, WORLD_HEIGHT, LANDMARKS, landmarkById } from "./world-data.js";
import { buildTerrainCanvas, scatterCollectibles, TERRAIN_SCALE, makeSeededRandom } from "./world-generation.js";
import { createCourier, updateCourierOnFoot, drawCourier } from "./player-on-foot.js";
import {
  createWindSystem,
  updateShiftingWind,
  createSailcarts,
  nearestSailcart,
  updateSailcartDriving,
  drawSailcart,
} from "./vehicle-driving.js";
import {
  createQuestState,
  questTargetId,
  updateQuestProgress,
} from "./quest-tasks.js";
import { findRoadRoute, drawWorldRouteLine, drawMinimap, drawFullMap } from "./route-and-map.js";
import {
  createTownsfolk,
  updateTownsfolk,
  drawTownsfolk,
  drawAllLandmarks,
  drawCollectibles,
  createAmbientLife,
  drawAmbientLife,
} from "./landmark-rendering.js";
import {
  createAudioEngine,
  ensureAudioStarted,
  setWindAudioLevel,
  playPickupChime,
  playDeliveryArpeggio,
  playCartBell,
  playMoteSparkle,
  toggleMute,
} from "./procedural-audio.js";
import {
  drawTaskPanel,
  drawWindCompass,
  drawBottomBar,
  drawControlsHint,
  drawInteractPrompt,
  drawQuestBanner,
  drawDayNightTint,
  drawStartScreen,
  drawPauseScreen,
  drawVictoryScreen,
} from "./hud-and-screens.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const VIEW_WIDTH = canvas.width;
const VIEW_HEIGHT = canvas.height;
const note = document.getElementById("fallback-note");
if (note) note.remove();

const terrainCanvas = buildTerrainCanvas();
const folkRandom = makeSeededRandom(31337);

function createGameState() {
  const start = landmarkById("sunpost-town");
  return {
    time: 0,
    dayPhase: 0.42,
    started: false,
    paused: false,
    mapOpen: false,
    victoryShown: false,
    victoryDismissed: false,
    player: createCourier(start.x + 40, start.y + 150),
    carts: createSailcarts(),
    drivingCart: null,
    nearbyCart: null,
    wind: createWindSystem(),
    quests: createQuestState(),
    collectibles: scatterCollectibles(),
    townsfolk: createTownsfolk(),
    ambient: createAmbientLife(),
    camera: { x: start.x - VIEW_WIDTH / 2, y: start.y - VIEW_HEIGHT / 2 },
    routePoints: [],
    routeTimer: 0,
    taskTargetId: null,
    lastAlignment: null,
    stampsFound: 0,
    motesFound: 0,
    keys: new Set(),
  };
}

let state = createGameState();
const audio = createAudioEngine();

function refreshRoute() {
  state.taskTargetId = questTargetId(state.quests);
  if (state.taskTargetId) {
    state.routePoints = findRoadRoute(state.player.x, state.player.y, state.taskTargetId);
  } else {
    state.routePoints = [];
  }
}
refreshRoute();

function toggleSailcartRiding() {
  if (state.drivingCart) {
    const cart = state.drivingCart;
    cart.occupied = false;
    state.drivingCart = null;
    state.player.x = cart.x + Math.cos(cart.angle + Math.PI / 2) * 74;
    state.player.y = cart.y + Math.sin(cart.angle + Math.PI / 2) * 74;
    state.lastAlignment = null;
    playCartBell(audio);
  } else if (state.nearbyCart) {
    state.drivingCart = state.nearbyCart;
    state.drivingCart.occupied = true;
    playCartBell(audio);
  }
  refreshRoute();
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  ensureAudioStarted(audio);
  if (!state.started && (key === "enter" || key === " ")) {
    state.started = true;
    return;
  }
  if (key === "r" && state.started) {
    const wasStarted = state.started;
    state = createGameState();
    state.started = wasStarted;
    refreshRoute();
    return;
  }
  if (!state.started) return;
  if (key === "e") toggleSailcartRiding();
  if (key === "m") state.mapOpen = !state.mapOpen;
  if (key === "p" || key === "escape") {
    if (state.victoryShown && !state.victoryDismissed) state.victoryDismissed = true;
    else state.paused = !state.paused;
  }
  if (key === "n") toggleMute(audio);
  if (key === "enter" && state.victoryShown) state.victoryDismissed = true;
  state.keys.add(key === "shift" ? "shift" : key);
}

function handleKeyUp(event) {
  state.keys.delete(event.key.toLowerCase());
}

window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
canvas.addEventListener("pointerdown", () => {
  ensureAudioStarted(audio);
  if (!state.started) state.started = true;
  else if (state.drivingCart) playCartBell(audio);
});

function collectNearbyItems() {
  for (const mote of state.collectibles.windMotes) {
    if (mote.taken) continue;
    if (Math.hypot(state.player.x - mote.x, state.player.y - mote.y) < 56) {
      mote.taken = true;
      state.motesFound += 1;
      const cart = state.drivingCart || state.nearbyCart;
      if (cart) cart.gustCharge = Math.min(100, cart.gustCharge + 30);
      playMoteSparkle(audio);
    }
  }
  for (const stamp of state.collectibles.hiddenStamps) {
    if (stamp.taken) continue;
    if (Math.hypot(state.player.x - stamp.x, state.player.y - stamp.y) < 52) {
      stamp.taken = true;
      state.stampsFound += 1;
      state.quests.bannerText = `Hidden stamp found near ${stamp.near}! ★`;
      state.quests.bannerUntil = state.time + 3.2;
      playPickupChime(audio);
    }
  }
}

function refillGustAtWindmill(deltaSeconds) {
  const windmill = landmarkById("windmill-three-sails");
  const cart = state.drivingCart || state.nearbyCart;
  if (!cart) return;
  if (Math.hypot(state.player.x - windmill.x, state.player.y - windmill.y) < 260) {
    cart.gustCharge = Math.min(100, cart.gustCharge + 26 * deltaSeconds);
  }
}

function updateGame(deltaSeconds) {
  state.time += deltaSeconds;
  state.dayPhase = (state.dayPhase + deltaSeconds / 300) % 1;
  updateShiftingWind(state.wind, deltaSeconds, state.time);
  updateTownsfolk(state.townsfolk, deltaSeconds, folkRandom);

  if (state.drivingCart) {
    const result = updateSailcartDriving(state.drivingCart, state.keys, state.wind, deltaSeconds);
    state.lastAlignment = result.alignment;
    state.player.x = state.drivingCart.x;
    state.player.y = state.drivingCart.y;
    state.player.facing = Math.cos(state.drivingCart.angle) >= 0 ? 1 : -1;
    state.player.moving = result.speed > 24;
    setWindAudioLevel(audio, result.speed / 620);
  } else {
    updateCourierOnFoot(state.player, state.keys, deltaSeconds);
    setWindAudioLevel(audio, state.player.sprinting ? 0.22 : 0.05);
  }
  state.nearbyCart = state.drivingCart
    ? null
    : nearestSailcart(state.carts, state.player.x, state.player.y, 118);
  state.player.carryingParcel = state.quests.stage === "deliver";

  const questEvent = updateQuestProgress(state.quests, state.player.x, state.player.y, state.time);
  if (questEvent === "pickup") playPickupChime(audio);
  if (questEvent === "delivered" || questEvent === "finished") playDeliveryArpeggio(audio);
  if (questEvent === "finished") state.victoryShown = true;
  if (questEvent) refreshRoute();

  collectNearbyItems();
  refillGustAtWindmill(deltaSeconds);

  state.routeTimer -= deltaSeconds;
  if (state.routeTimer <= 0) {
    state.routeTimer = 0.45;
    refreshRoute();
  }

  // Camera follows with lookahead in the direction of travel.
  const velocityX = state.drivingCart ? state.drivingCart.vx : state.player.vx;
  const velocityY = state.drivingCart ? state.drivingCart.vy : state.player.vy;
  const targetX = state.player.x + velocityX * 0.34 - VIEW_WIDTH / 2;
  const targetY = state.player.y + velocityY * 0.34 - VIEW_HEIGHT / 2;
  const follow = 1 - Math.exp(-4.2 * deltaSeconds);
  state.camera.x += (targetX - state.camera.x) * follow;
  state.camera.y += (targetY - state.camera.y) * follow;
  state.camera.x = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, state.camera.x));
  state.camera.y = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, state.camera.y));
}

function drawLanternGlows(darkness) {
  if (darkness < 0.12) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const glowAt = (x, y, radius, alpha) => {
    const gradient = ctx.createRadialGradient(x, y, 4, x, y, radius);
    gradient.addColorStop(0, `rgba(255,205,90,${alpha})`);
    gradient.addColorStop(1, "rgba(255,205,90,0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  glowAt(state.player.x - state.camera.x, state.player.y - state.camera.y - 14, 210, 0.34 * darkness + 0.1);
  for (const place of LANDMARKS) {
    const sx = place.x - state.camera.x;
    const sy = place.y - state.camera.y;
    if (sx < -220 || sy < -220 || sx > VIEW_WIDTH + 220 || sy > VIEW_HEIGHT + 220) continue;
    glowAt(sx, sy - 30, 190, 0.3 * darkness + 0.07);
  }
  ctx.restore();
}

function renderGame(deltaSeconds) {
  const camera = state.camera;
  ctx.drawImage(
    terrainCanvas,
    camera.x * TERRAIN_SCALE,
    camera.y * TERRAIN_SCALE,
    VIEW_WIDTH * TERRAIN_SCALE,
    VIEW_HEIGHT * TERRAIN_SCALE,
    0,
    0,
    VIEW_WIDTH,
    VIEW_HEIGHT,
  );
  drawWorldRouteLine(ctx, camera, state.routePoints, state.time);
  drawCollectibles(ctx, camera, state.collectibles, state.time, VIEW_WIDTH, VIEW_HEIGHT);
  drawAllLandmarks(ctx, camera, VIEW_WIDTH, VIEW_HEIGHT, state.time, state.taskTargetId);
  drawTownsfolk(ctx, camera, state.townsfolk, VIEW_WIDTH, VIEW_HEIGHT);

  const sortedCarts = [...state.carts].sort((a, b) => a.y - b.y);
  for (const cart of sortedCarts) {
    const sx = cart.x - camera.x;
    const sy = cart.y - camera.y;
    if (sx < -220 || sy < -260 || sx > VIEW_WIDTH + 220 || sy > VIEW_HEIGHT + 220) continue;
    drawSailcart(ctx, sx, sy, cart, state.wind, state.time, cart === state.drivingCart);
    if (cart === state.drivingCart) {
      drawCourier(ctx, sx + 16, sy - 2, state.player, state.time, 0.88);
    }
  }
  if (!state.drivingCart) {
    drawCourier(
      ctx,
      state.player.x - camera.x,
      state.player.y - camera.y,
      state.player,
      state.time,
      1.24,
    );
  }

  drawAmbientLife(ctx, camera, state.ambient, state.wind, state.time, VIEW_WIDTH, VIEW_HEIGHT, deltaSeconds);
  const darkness = drawDayNightTint(ctx, state, VIEW_WIDTH, VIEW_HEIGHT);
  drawLanternGlows(darkness);

  if (!state.mapOpen) {
    drawTaskPanel(ctx, state);
    drawMinimap(ctx, state, VIEW_WIDTH - 292, 48, 272, 204);
    drawWindCompass(ctx, state, VIEW_WIDTH - 292, 302);
    drawBottomBar(ctx, state, VIEW_WIDTH, VIEW_HEIGHT);
    drawControlsHint(ctx, state, VIEW_WIDTH, VIEW_HEIGHT);
    drawInteractPrompt(ctx, state, VIEW_WIDTH, VIEW_HEIGHT);
    drawQuestBanner(ctx, state, VIEW_WIDTH);
  }

  if (state.mapOpen) drawFullMap(ctx, state, VIEW_WIDTH, VIEW_HEIGHT);
  if (!state.started) drawStartScreen(ctx, VIEW_WIDTH, VIEW_HEIGHT, state.time);
  if (state.paused) drawPauseScreen(ctx, VIEW_WIDTH, VIEW_HEIGHT);
  if (state.victoryShown && !state.victoryDismissed) drawVictoryScreen(ctx, state, VIEW_WIDTH, VIEW_HEIGHT);
}

let lastTimestamp = performance.now();
function frameLoop(timestamp) {
  const deltaSeconds = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  if (state.demoScene) {
    // Staged screenshot scene: render the frozen moment exactly as set.
    renderGame(0);
    requestAnimationFrame(frameLoop);
    return;
  }
  if (state.started && !state.paused && !state.mapOpen) updateGame(deltaSeconds);
  else state.time += deltaSeconds * 0.35;
  renderGame(state.started && !state.paused ? deltaSeconds : 0);
  requestAnimationFrame(frameLoop);
}

// Screenshot staging and self-test hooks: deterministic scenes of the real
// game, used by the maker to take the entry screenshots and verify quests.
function stageScreenshotScene(name) {
  state.started = true;
  state.demoScene = true;
  const sunpost = landmarkById("sunpost-town");
  if (name === "cover") {
    // Verdant Vale road below the windmill: green and gold regions, the
    // courier and sailcart large in frame, route dashed to the windmill.
    state.quests.index = 3;
    state.quests.stage = "deliver";
    state.quests.delivered = 3;
    state.quests.coins = 120;
    state.player.x = 1680;
    state.player.y = 2060;
    state.player.facing = 1;
    state.player.moving = true;
    state.player.walkPhase = 2.1;
    state.carts[0].x = 1870;
    state.carts[0].y = 2115;
    state.carts[0].angle = -0.55;
    state.wind.angle = -0.5;
    state.dayPhase = 0.46;
    state.time = 42;
  } else if (name === "map") {
    state.quests.stage = "deliver";
    state.player.x = sunpost.x + 30;
    state.player.y = sunpost.y + 196;
    state.mapOpen = true;
    state.dayPhase = 0.46;
    state.time = 42;
  } else if (name === "drive") {
    state.quests.stage = "deliver";
    const cart = state.carts[1];
    cart.x = 2820;
    cart.y = 2962;
    cart.angle = -0.12;
    cart.vx = 520;
    cart.vy = -40;
    cart.gustCharge = 82;
    state.drivingCart = cart;
    cart.occupied = true;
    state.player.x = cart.x;
    state.player.y = cart.y;
    state.wind.angle = -0.1;
    state.wind.strength = 1.05;
    state.lastAlignment = 0.98;
    state.dayPhase = 0.5;
    state.time = 96;
  } else if (name === "dusk") {
    const inn = landmarkById("willowmere-inn");
    state.quests.index = 3;
    state.quests.stage = "pickup";
    state.quests.delivered = 3;
    state.quests.coins = 120;
    state.quests.bannerText = "Delivered to Willowmere Inn! +45 coins";
    state.quests.bannerUntil = 1000;
    state.player.x = inn.x + 46;
    state.player.y = inn.y + 205;
    state.player.facing = 1;
    state.carts[0].x = inn.x + 238;
    state.carts[0].y = inn.y + 232;
    state.carts[0].angle = 0.35;
    state.wind.angle = 0.5;
    state.dayPhase = 0.8;
    state.time = 210;
  } else if (name === "start") {
    state.started = false;
    state.player.x = sunpost.x + 30;
    state.player.y = sunpost.y + 196;
    state.dayPhase = 0.46;
    state.time = 12;
  }
  state.nearbyCart = state.drivingCart
    ? null
    : nearestSailcart(state.carts, state.player.x, state.player.y, 118);
  state.player.carryingParcel = state.quests.stage === "deliver";
  state.camera.x = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, state.player.x - VIEW_WIDTH / 2 + 60));
  state.camera.y = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, state.player.y - VIEW_HEIGHT / 2 + 40));
  if (name === "cover") {
    // Frame the windmill whole at the top, courier and cart centre-frame.
    state.camera.x = 1080;
    state.camera.y = 1470;
  }
  refreshRoute();
}

function runSelfTest() {
  const results = [];
  const first = landmarkById("sunpost-town");
  state.started = true;
  state.player.x = first.x;
  state.player.y = first.y;
  const pickupEvent = updateQuestProgress(state.quests, state.player.x, state.player.y, 1);
  results.push(`pickup=${pickupEvent}`);
  refreshRoute();
  const routePointCount = state.routePoints.length;
  const lighthouse = landmarkById("brinewatch-lighthouse");
  state.player.x = lighthouse.x;
  state.player.y = lighthouse.y;
  const deliverEvent = updateQuestProgress(state.quests, state.player.x, state.player.y, 2);
  results.push(`deliver=${deliverEvent}`);
  results.push(`coins=${state.quests.coins}`);
  results.push(`routePoints=${routePointCount}`);
  const cart = state.carts[0];
  const startX = cart.x;
  const startY = cart.y;
  state.wind.angle = cart.angle;
  for (let step = 0; step < 180; step += 1) {
    updateSailcartDriving(cart, new Set(["w"]), state.wind, 1 / 60);
  }
  results.push(`cartMoved=${Math.round(Math.hypot(cart.x - startX, cart.y - startY))}`);
  const passed = pickupEvent === "pickup" && deliverEvent === "delivered" &&
    state.quests.coins > 0 && routePointCount > 2 &&
    Math.hypot(cart.x - startX, cart.y - startY) > 200;
  document.title = `SELFTEST ${passed ? "PASS" : "FAIL"} ${results.join(" ")}`;
  window.__sailpostSelftest = { passed, results };
}

const params = new URLSearchParams(window.location.search);
if (params.has("shot")) stageScreenshotScene(params.get("shot"));
if (params.has("selftest")) runSelfTest();
requestAnimationFrame(frameLoop);
