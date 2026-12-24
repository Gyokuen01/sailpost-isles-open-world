// The courier on foot: WASD or arrow keys, Shift to sprint, mouse aims the
// lantern. Walking is slower than the sailcart but ignores the wind, crosses
// marsh and dunes better, and slips through forests the cart must go around.

import { isBlockedAt, surfaceSpeedFactor } from "./world-generation.js";

export function createCourier(startX, startY) {
  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    facing: 1,
    walkPhase: 0,
    moving: false,
    sprinting: false,
    carryingParcel: false,
  };
}

export function updateCourierOnFoot(player, keys, deltaSeconds) {
  let inputX = 0;
  let inputY = 0;
  if (keys.has("a") || keys.has("arrowleft")) inputX -= 1;
  if (keys.has("d") || keys.has("arrowright")) inputX += 1;
  if (keys.has("w") || keys.has("arrowup")) inputY -= 1;
  if (keys.has("s") || keys.has("arrowdown")) inputY += 1;
  const length = Math.hypot(inputX, inputY);
  player.moving = length > 0;
  player.sprinting = keys.has("shift") && player.moving;
  if (player.moving) {
    inputX /= length;
    inputY /= length;
    if (inputX !== 0) player.facing = inputX > 0 ? 1 : -1;
    const baseSpeed = player.sprinting ? 395 : 262;
    const speed = baseSpeed * surfaceSpeedFactor(player.x, player.y);
    player.vx = inputX * speed;
    player.vy = inputY * speed;
    player.walkPhase += deltaSeconds * (player.sprinting ? 13 : 9.5);
  } else {
    player.vx *= 0.72;
    player.vy *= 0.72;
  }
  const nextX = player.x + player.vx * deltaSeconds;
  const nextY = player.y + player.vy * deltaSeconds;
  if (!isBlockedAt(nextX, player.y)) player.x = nextX;
  if (!isBlockedAt(player.x, nextY)) player.y = nextY;
}

export function drawCourier(ctx, screenX, screenY, player, timeSeconds, scale = 1) {
  const bob = player.moving ? Math.abs(Math.sin(player.walkPhase)) * 5 : Math.sin(timeSeconds * 2) * 1.6;
  const legSwing = player.moving ? Math.sin(player.walkPhase) * 13 : 0;
  ctx.save();
  ctx.translate(screenX, screenY);
  ctx.scale(scale * player.facing, scale);
  // Soft shadow anchors the character to the ground.
  ctx.fillStyle = "rgba(40,50,30,0.32)";
  ctx.beginPath();
  ctx.ellipse(0, 30, 27, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots and legs.
  ctx.strokeStyle = "#4a3220";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-6, 8 - bob * 0.4);
  ctx.lineTo(-8 + legSwing, 29);
  ctx.moveTo(7, 8 - bob * 0.4);
  ctx.lineTo(9 - legSwing, 29);
  ctx.stroke();
  // Teal courier coat.
  ctx.fillStyle = "#177e89";
  ctx.beginPath();
  ctx.roundRect(-17, -26 - bob, 34, 40, 12);
  ctx.fill();
  ctx.fillStyle = "#12616b";
  ctx.fillRect(-17, 2 - bob, 34, 7);
  // Brass buttons and belt buckle.
  ctx.fillStyle = "#ffd93d";
  ctx.beginPath();
  ctx.arc(0, -14 - bob, 3.2, 0, Math.PI * 2);
  ctx.arc(0, -4 - bob, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-5, 1 - bob, 10, 9);
  // Parcel backpack, fuller while a delivery is being carried.
  ctx.fillStyle = player.carryingParcel ? "#c98a4b" : "#a87444";
  ctx.beginPath();
  ctx.roundRect(-30, -24 - bob, 17, player.carryingParcel ? 34 : 26, 5);
  ctx.fill();
  ctx.strokeStyle = "#7a4a22";
  ctx.lineWidth = 3;
  ctx.strokeRect(-30, -24 - bob, 17, player.carryingParcel ? 34 : 26);
  if (player.carryingParcel) {
    ctx.fillStyle = "#e4572e";
    ctx.beginPath();
    ctx.arc(-21, -28 - bob, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Arm swinging with the stride, holding a brass lantern.
  const armSwing = player.moving ? Math.sin(player.walkPhase) * 9 : 2;
  ctx.strokeStyle = "#177e89";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(13, -18 - bob);
  ctx.lineTo(24 + armSwing * 0.5, 2 - bob);
  ctx.stroke();
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath();
  ctx.roundRect(19 + armSwing * 0.5, 0 - bob, 13, 17, 3);
  ctx.fill();
  ctx.fillStyle = "#fff3b0";
  ctx.fillRect(22 + armSwing * 0.5, 4 - bob, 7, 9);
  // Head, hair and the red courier cap.
  ctx.fillStyle = "#f2c094";
  ctx.beginPath();
  ctx.arc(1, -40 - bob, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5b3a22";
  ctx.beginPath();
  ctx.arc(-2, -46 - bob, 15, Math.PI * 0.95, Math.PI * 1.95);
  ctx.fill();
  ctx.fillStyle = "#e4572e";
  ctx.beginPath();
  ctx.arc(1, -50 - bob, 16, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(2, -52 - bob, 24, 6);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(1, -58 - bob, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Face: eye and a determined smile.
  ctx.fillStyle = "#263238";
  ctx.beginPath();
  ctx.arc(8, -40 - bob, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8a4b2a";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(7, -33 - bob, 5, 0.15 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
  // Red scarf streaming behind, longer when sprinting.
  const scarfLength = player.sprinting ? 44 : player.moving ? 32 : 20;
  const flutter = Math.sin(timeSeconds * 9) * 5;
  ctx.fillStyle = "#d93a2b";
  ctx.beginPath();
  ctx.moveTo(-8, -30 - bob);
  ctx.quadraticCurveTo(-8 - scarfLength * 0.6, -34 - bob + flutter, -8 - scarfLength, -26 - bob + flutter * 1.6);
  ctx.quadraticCurveTo(-8 - scarfLength * 0.55, -20 - bob + flutter, -6, -18 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
