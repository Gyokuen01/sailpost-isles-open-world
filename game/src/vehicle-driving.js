// Sailcart driving and the shifting wind — the heart of Sailpost Isles.
// The wind direction slowly veers around the compass. A sailcart flies when
// it runs with the wind and crawls against it, so the fastest route is often
// the road that bends with the breeze, not the straight line. Gust charge
// (Space) buys a burst anywhere; windmills and wind motes refill it.

import { SAILCART_SPAWNS } from "./world-data.js";
import { isBlockedAt, surfaceSpeedFactor } from "./world-generation.js";

export function createWindSystem() {
  return {
    angle: -0.6, // direction the wind blows toward, radians
    strength: 0.8, // 0.45 calm .. 1.15 fresh gale
    veerPhase: 0,
  };
}

export function updateShiftingWind(wind, deltaSeconds, timeSeconds) {
  wind.veerPhase += deltaSeconds * 0.021;
  wind.angle = -0.6 + Math.sin(wind.veerPhase) * 1.9 + Math.sin(timeSeconds * 0.011) * 0.7;
  wind.strength = 0.82 + Math.sin(timeSeconds * 0.045 + 1.7) * 0.3;
}

export function windAlignment(wind, headingAngle) {
  // 1 = running dead downwind, -1 = straight into the wind.
  return Math.cos(headingAngle - wind.angle);
}

export function createSailcarts() {
  return SAILCART_SPAWNS.map((spawn) => ({
    x: spawn.x,
    y: spawn.y,
    angle: spawn.angle,
    vx: 0,
    vy: 0,
    sailColor: spawn.sail,
    trimColor: spawn.trim,
    gustCharge: 70,
    occupied: false,
  }));
}

export function nearestSailcart(carts, x, y, maxDistance) {
  let best = null;
  let bestDist = maxDistance;
  for (const cart of carts) {
    const dist = Math.hypot(x - cart.x, y - cart.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = cart;
    }
  }
  return best;
}

export function updateSailcartDriving(cart, keys, wind, deltaSeconds) {
  const speed = Math.hypot(cart.vx, cart.vy);
  const forwardX = Math.cos(cart.angle);
  const forwardY = Math.sin(cart.angle);
  const forwardSpeed = cart.vx * forwardX + cart.vy * forwardY;

  // Steering bites harder as the cart gathers way; handbrake (Shift) drifts.
  const steerInput = (keys.has("a") || keys.has("arrowleft") ? -1 : 0) +
    (keys.has("d") || keys.has("arrowright") ? 1 : 0);
  const steerAuthority = Math.min(1, Math.abs(forwardSpeed) / 180) * (forwardSpeed < -4 ? -1 : 1);
  cart.angle += steerInput * 1.85 * steerAuthority * deltaSeconds;

  const alignment = windAlignment(wind, cart.angle);
  const surface = surfaceSpeedFactor(cart.x, cart.y);
  let acceleration = 0;
  if (keys.has("w") || keys.has("arrowup")) {
    // The sail pulls: strong downwind, feeble into the wind.
    acceleration += (150 + 430 * Math.max(0, alignment) * wind.strength + 60 * alignment) * surface;
  }
  if (keys.has("s") || keys.has("arrowdown")) {
    acceleration += forwardSpeed > 30 ? -520 : -190;
  }
  const gusting = keys.has(" ") && cart.gustCharge > 0 && (keys.has("w") || keys.has("arrowup"));
  if (gusting) {
    acceleration += 560;
    cart.gustCharge = Math.max(0, cart.gustCharge - 34 * deltaSeconds);
  }
  if (alignment > 0.55 && speed > 120) {
    cart.gustCharge = Math.min(100, cart.gustCharge + 5.5 * deltaSeconds);
  }

  const newForwardX = Math.cos(cart.angle);
  const newForwardY = Math.sin(cart.angle);
  cart.vx += newForwardX * acceleration * deltaSeconds;
  cart.vy += newForwardY * acceleration * deltaSeconds;

  // Grip: velocity is pulled toward the heading; the handbrake loosens it
  // into a drift that keeps momentum through corners.
  const drifting = keys.has("shift") && speed > 170;
  const grip = drifting ? 1.6 : 5.2;
  const along = cart.vx * newForwardX + cart.vy * newForwardY;
  const sideX = cart.vx - newForwardX * along;
  const sideY = cart.vy - newForwardY * along;
  const sideKeep = Math.exp(-grip * deltaSeconds);
  cart.vx = newForwardX * along + sideX * sideKeep;
  cart.vy = newForwardY * along + sideY * sideKeep;

  // Drag and the wind's own push on the sail.
  const drag = Math.exp(-0.55 * deltaSeconds);
  cart.vx *= drag;
  cart.vy *= drag;
  const windPush = Math.max(0, alignment) * wind.strength * 26;
  cart.vx += Math.cos(wind.angle) * windPush * deltaSeconds;
  cart.vy += Math.sin(wind.angle) * windPush * deltaSeconds;

  const maxSpeed = gusting ? 760 : 620;
  const newSpeed = Math.hypot(cart.vx, cart.vy);
  if (newSpeed > maxSpeed) {
    cart.vx *= maxSpeed / newSpeed;
    cart.vy *= maxSpeed / newSpeed;
  }

  const nextX = cart.x + cart.vx * deltaSeconds;
  const nextY = cart.y + cart.vy * deltaSeconds;
  let crashed = false;
  if (!isBlockedAt(nextX, cart.y)) cart.x = nextX;
  else { cart.vx *= -0.22; crashed = speed > 240; }
  if (!isBlockedAt(cart.x, nextY)) cart.y = nextY;
  else { cart.vy *= -0.22; crashed = crashed || speed > 240; }
  return { speed: Math.hypot(cart.vx, cart.vy), alignment, gusting, drifting, crashed };
}

export function drawSailcart(ctx, screenX, screenY, cart, wind, timeSeconds, withDriver) {
  const speed = Math.hypot(cart.vx, cart.vy);
  const alignment = windAlignment(wind, cart.angle);
  const sailBillow = 0.55 + Math.max(0, alignment) * 0.65 + Math.min(0.35, speed / 1400);
  ctx.save();
  ctx.translate(screenX, screenY);
  ctx.rotate(cart.angle);
  // Ground shadow.
  ctx.fillStyle = "rgba(40,50,30,0.32)";
  ctx.beginPath();
  ctx.ellipse(2, 26, 62, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wheels with spokes, spinning with speed.
  for (const [wheelX, wheelY, wheelR] of [[-38, 24, 17], [40, 24, 15], [-38, -24, 17], [40, -24, 15]]) {
    ctx.fillStyle = "#4a3220";
    ctx.beginPath();
    ctx.arc(wheelX, wheelY, wheelR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c98a4b";
    ctx.beginPath();
    ctx.arc(wheelX, wheelY, wheelR * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#6e4525";
    ctx.lineWidth = 3.4;
    const spin = timeSeconds * speed * 0.02;
    for (let spoke = 0; spoke < 3; spoke += 1) {
      const a = spin + (spoke * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(wheelX - Math.cos(a) * wheelR * 0.58, wheelY - Math.sin(a) * wheelR * 0.58);
      ctx.lineTo(wheelX + Math.cos(a) * wheelR * 0.58, wheelY + Math.sin(a) * wheelR * 0.58);
      ctx.stroke();
    }
  }
  // Wooden hull with painted trim and a parcel crate.
  ctx.fillStyle = "#9a6a3d";
  ctx.beginPath();
  ctx.roundRect(-56, -27, 112, 54, 16);
  ctx.fill();
  ctx.fillStyle = cart.trimColor;
  ctx.beginPath();
  ctx.roundRect(-56, -27, 112, 15, 7);
  ctx.fill();
  ctx.fillRect(-56, 14, 112, 13);
  ctx.fillStyle = "#c98a4b";
  ctx.fillRect(-50, -13, 34, 27);
  ctx.strokeStyle = "#7a4a22";
  ctx.lineWidth = 3;
  ctx.strokeRect(-50, -13, 34, 27);
  ctx.beginPath();
  ctx.moveTo(-50, -13);
  ctx.lineTo(-16, 14);
  ctx.moveTo(-16, -13);
  ctx.lineTo(-50, 14);
  ctx.stroke();
  // Bench and steering tiller.
  ctx.fillStyle = "#6e4525";
  ctx.fillRect(6, -18, 20, 36);
  ctx.strokeStyle = "#4a3220";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.lineTo(52, 0);
  ctx.stroke();
  // Mast and the great billowing sail — the silhouette that sells the game.
  ctx.strokeStyle = "#5b3a22";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(-4, -104);
  ctx.stroke();
  const boomSwing = Math.sin(timeSeconds * 1.7) * 4 + alignment * 10;
  ctx.fillStyle = cart.sailColor;
  ctx.strokeStyle = cart.trimColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-4, -104);
  ctx.quadraticCurveTo(-4 + 66 * sailBillow, -62 + boomSwing * 0.4, -4 + 58 * sailBillow, -16 + boomSwing);
  ctx.quadraticCurveTo(18, -34, -4, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Sail stripes and a post-horn emblem.
  ctx.strokeStyle = cart.trimColor;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(2, -88);
  ctx.quadraticCurveTo(38 * sailBillow, -66, 44 * sailBillow, -34);
  ctx.stroke();
  ctx.fillStyle = cart.trimColor;
  ctx.beginPath();
  ctx.arc(16 * sailBillow, -56, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(16 * sailBillow, -56, 5, 0, Math.PI * 2);
  ctx.fill();
  // Pennant streaming with the wind.
  const pennantFlutter = Math.sin(timeSeconds * 11) * 6;
  ctx.fillStyle = "#e4572e";
  ctx.beginPath();
  ctx.moveTo(-4, -104);
  ctx.lineTo(34 + speed * 0.03, -98 + pennantFlutter);
  ctx.lineTo(-4, -90);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  return { speed, alignment };
}
