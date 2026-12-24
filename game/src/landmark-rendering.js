// Landmark rendering and ambient life for Sailpost Isles.
// Every one of the 18 landmarks is drawn as a big, distinct building with a
// name label readable from far away, so the horizon always pulls the courier
// forward. Townsfolk wander the settlements, gulls circle the coast, clouds
// drag soft shadows and wind streaks show which way the breeze is blowing.

import { LANDMARKS } from "./world-data.js";
import { makeSeededRandom } from "./world-generation.js";

const TOWNSFOLK_COLORS = ["#c94f38", "#41618f", "#3f9142", "#a85b7c", "#d9832e", "#1d7874", "#7a5fa0"];

export function createTownsfolk() {
  const random = makeSeededRandom(99173);
  const homes = LANDMARKS.filter((place) =>
    ["town", "village", "harbor", "market", "inn", "farm"].includes(place.kind));
  const folk = [];
  for (const home of homes) {
    for (let i = 0; i < 5; i += 1) {
      folk.push({
        homeX: home.x,
        homeY: home.y,
        x: home.x + (random() - 0.5) * 380,
        y: home.y + (random() - 0.5) * 300,
        targetX: home.x,
        targetY: home.y,
        wait: random() * 4,
        speed: 42 + random() * 36,
        color: TOWNSFOLK_COLORS[Math.floor(random() * TOWNSFOLK_COLORS.length)],
        phase: random() * Math.PI * 2,
        facing: 1,
      });
    }
  }
  return folk;
}

export function updateTownsfolk(folk, deltaSeconds, random) {
  for (const person of folk) {
    if (person.wait > 0) {
      person.wait -= deltaSeconds;
      continue;
    }
    const dx = person.targetX - person.x;
    const dy = person.targetY - person.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 14) {
      person.targetX = person.homeX + (random() - 0.5) * 460;
      person.targetY = person.homeY + (random() - 0.5) * 360;
      person.wait = 1 + random() * 4;
    } else {
      person.x += (dx / dist) * person.speed * deltaSeconds;
      person.y += (dy / dist) * person.speed * deltaSeconds;
      person.facing = dx >= 0 ? 1 : -1;
      person.phase += deltaSeconds * 8;
    }
  }
}

export function drawTownsfolk(ctx, camera, folk, viewWidth, viewHeight) {
  for (const person of folk) {
    const sx = person.x - camera.x;
    const sy = person.y - camera.y;
    if (sx < -60 || sy < -80 || sx > viewWidth + 60 || sy > viewHeight + 60) continue;
    const bob = Math.abs(Math.sin(person.phase)) * 3;
    ctx.fillStyle = "rgba(40,50,30,0.3)";
    ctx.beginPath();
    ctx.ellipse(sx, sy + 20, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = person.color;
    ctx.beginPath();
    ctx.roundRect(sx - 11, sy - 16 - bob, 22, 30, 9);
    ctx.fill();
    ctx.fillStyle = "#f2c094";
    ctx.beginPath();
    ctx.arc(sx, sy - 26 - bob, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5b3a22";
    ctx.beginPath();
    ctx.arc(sx, sy - 30 - bob, 10.5, Math.PI, Math.PI * 2);
    ctx.fill();
  }
}

function drawHouseBase(ctx, width, height, wallColor, roofColor) {
  ctx.fillStyle = "rgba(60,40,20,0.28)";
  ctx.beginPath();
  ctx.ellipse(10, height * 0.52, width * 0.62, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = wallColor;
  ctx.fillRect(-width / 2, -height / 2, width, height);
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(-width / 2 - 14, -height / 2 + 8);
  ctx.lineTo(0, -height / 2 - 52);
  ctx.lineTo(width / 2 + 14, -height / 2 + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5b3a22";
  ctx.fillRect(-13, height / 2 - 42, 26, 42);
  ctx.fillStyle = "#ffe9a3";
  ctx.fillRect(-width / 2 + 14, -12, 20, 20);
  ctx.fillRect(width / 2 - 34, -12, 20, 20);
}

function drawLandmarkBuilding(ctx, place, timeSeconds, isTarget) {
  const kind = place.kind;
  if (kind === "lighthouse") {
    ctx.fillStyle = "rgba(60,40,20,0.28)";
    ctx.beginPath();
    ctx.ellipse(12, 66, 62, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let band = 0; band < 5; band += 1) {
      ctx.fillStyle = band % 2 === 0 ? "#f4f1e6" : "#d93a2b";
      const w = 64 - band * 7;
      ctx.fillRect(-w / 2, 58 - (band + 1) * 34, w, 34);
    }
    ctx.fillStyle = "#263238";
    ctx.fillRect(-24, -142, 48, 32);
    const beamAngle = timeSeconds * 0.7;
    ctx.fillStyle = "rgba(255,233,163,0.4)";
    ctx.beginPath();
    ctx.moveTo(0, -126);
    ctx.lineTo(Math.cos(beamAngle) * 340, -126 + Math.sin(beamAngle) * 90 - 44);
    ctx.lineTo(Math.cos(beamAngle) * 340, -126 + Math.sin(beamAngle) * 90 + 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffd93d";
    ctx.beginPath();
    ctx.arc(0, -126, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#263238";
    ctx.beginPath();
    ctx.moveTo(-30, -142);
    ctx.lineTo(0, -172);
    ctx.lineTo(30, -142);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "windmill") {
    ctx.fillStyle = "#f3e5c3";
    ctx.beginPath();
    ctx.moveTo(-42, 66);
    ctx.lineTo(-24, -84);
    ctx.lineTo(24, -84);
    ctx.lineTo(42, 66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c94f38";
    ctx.beginPath();
    ctx.moveTo(-34, -84);
    ctx.lineTo(0, -124);
    ctx.lineTo(34, -84);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#5b3a22";
    ctx.fillRect(-13, 24, 26, 42);
    const spin = timeSeconds * 0.9;
    for (let blade = 0; blade < 3; blade += 1) {
      const angle = spin + (blade * Math.PI * 2) / 3;
      ctx.save();
      ctx.translate(0, -78);
      ctx.rotate(angle);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#b98d54";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(96, -15);
      ctx.lineTo(96, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#8a5a33";
    ctx.beginPath();
    ctx.arc(0, -78, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "observatory") {
    drawHouseBase(ctx, 118, 92, "#e8eef4", "#41618f");
    ctx.fillStyle = "#41618f";
    ctx.beginPath();
    ctx.arc(0, -86, 46, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-46, -88, 92, 12);
    ctx.save();
    ctx.translate(8, -104);
    ctx.rotate(-0.65);
    ctx.fillStyle = "#d9a441";
    ctx.fillRect(0, -11, 92, 22);
    ctx.fillStyle = "#8a5a33";
    ctx.fillRect(78, -14, 18, 28);
    ctx.restore();
    ctx.fillStyle = "#ffffff";
    for (const [starX, starY] of [[-70, -130], [62, -146], [86, -96]]) {
      ctx.beginPath();
      ctx.arc(starX, starY + Math.sin(timeSeconds * 3 + starX) * 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === "shrine" || kind === "chapel") {
    drawHouseBase(ctx, 104, 96, kind === "shrine" ? "#e6ddf2" : "#f6ead2", place.color);
    ctx.strokeStyle = "#d9a441";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -148);
    ctx.lineTo(0, -104);
    ctx.moveTo(-17, -132);
    ctx.lineTo(17, -132);
    ctx.stroke();
    const glow = 0.55 + Math.sin(timeSeconds * 2.4) * 0.2;
    ctx.fillStyle = `rgba(255,217,61,${glow})`;
    ctx.beginPath();
    ctx.arc(0, -126, 26, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "oasis") {
    ctx.fillStyle = "#2e9db4";
    ctx.beginPath();
    ctx.ellipse(0, 26, 104, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7fd4e8";
    ctx.beginPath();
    ctx.ellipse(-18, 16, 62, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const palmX of [-96, 92, 44]) {
      ctx.strokeStyle = "#8a5a33";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(palmX, 34);
      ctx.quadraticCurveTo(palmX + 12, -34, palmX + 30, -72);
      ctx.stroke();
      ctx.strokeStyle = "#2e9e5b";
      ctx.lineWidth = 8;
      for (let frond = 0; frond < 6; frond += 1) {
        const angle = (frond / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(palmX + 30, -72);
        ctx.quadraticCurveTo(
          palmX + 30 + Math.cos(angle) * 40, -72 + Math.sin(angle) * 20 - 18,
          palmX + 30 + Math.cos(angle) * 64, -72 + Math.sin(angle) * 38 + 10,
        );
        ctx.stroke();
      }
    }
  } else if (kind === "ruins" || kind === "stones") {
    const pillarHeights = kind === "ruins" ? [118, 76, 132, 58, 98] : [96, 128, 84, 112];
    pillarHeights.forEach((height, index) => {
      const x = -88 + index * 44;
      ctx.fillStyle = "rgba(60,40,20,0.25)";
      ctx.fillRect(x - 12, 56, 34, 12);
      ctx.fillStyle = index % 2 === 0 ? "#d9c9a3" : "#c4b28a";
      ctx.fillRect(x - 15, 62 - height, 30, height);
      ctx.fillStyle = "#a8946e";
      ctx.fillRect(x - 19, 62 - height - 10, 38, 12);
    });
    if (kind === "ruins") {
      ctx.fillStyle = "#d9a441";
      ctx.beginPath();
      ctx.arc(0, -88 + Math.sin(timeSeconds * 2) * 5, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath();
      ctx.arc(0, -88 + Math.sin(timeSeconds * 2) * 5, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === "tower") {
    ctx.fillStyle = "#8d8577";
    ctx.beginPath();
    ctx.moveTo(-36, 68);
    ctx.lineTo(-26, -118);
    ctx.lineTo(26, -118);
    ctx.lineTo(36, 68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#6e4a3a";
    ctx.fillRect(-42, -140, 84, 26);
    ctx.beginPath();
    ctx.moveTo(-48, -140);
    ctx.lineTo(0, -182);
    ctx.lineTo(48, -140);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffe9a3";
    ctx.fillRect(-11, -96, 22, 28);
    ctx.fillStyle = "#e4572e";
    const flutter = Math.sin(timeSeconds * 8) * 5;
    ctx.beginPath();
    ctx.moveTo(0, -182);
    ctx.lineTo(46, -174 + flutter);
    ctx.lineTo(0, -164);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "harbor" || kind === "pier") {
    drawHouseBase(ctx, 122, 88, "#f6ead2", place.color);
    ctx.fillStyle = "#8a5a33";
    ctx.fillRect(-110, 58, 220, 20);
    for (let post = -100; post <= 100; post += 40) ctx.fillRect(post, 74, 12, 34);
    for (const boatX of [-128, 118]) {
      const bobY = Math.sin(timeSeconds * 1.8 + boatX) * 5;
      ctx.fillStyle = boatX < 0 ? "#1d7874" : "#c94f38";
      ctx.beginPath();
      ctx.moveTo(boatX - 44, 96 + bobY);
      ctx.lineTo(boatX + 44, 96 + bobY);
      ctx.lineTo(boatX + 28, 122 + bobY);
      ctx.lineTo(boatX - 28, 122 + bobY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#5b3a22";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(boatX, 96 + bobY);
      ctx.lineTo(boatX, 34 + bobY);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(boatX, 36 + bobY);
      ctx.lineTo(boatX + 36, 90 + bobY);
      ctx.lineTo(boatX, 90 + bobY);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === "bridge") {
    ctx.fillStyle = "#8a5a33";
    ctx.fillRect(-104, 30, 208, 26);
    ctx.fillStyle = "#a87444";
    for (let x = -100; x < 100; x += 22) ctx.fillRect(x, 33, 15, 20);
    ctx.strokeStyle = "#6e4525";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-104, 30);
    ctx.quadraticCurveTo(0, -34, 104, 30);
    ctx.stroke();
    for (const postX of [-88, -44, 0, 44, 88]) {
      ctx.fillStyle = "#6e4525";
      ctx.fillRect(postX - 5, 2 - Math.abs(postX) * -0.18, 10, 34);
    }
    ctx.fillStyle = "#f2c14e";
    ctx.beginPath();
    ctx.arc(-104, 18, 10, 0, Math.PI * 2);
    ctx.arc(104, 18, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "market") {
    for (const [stallX, awning] of [[-86, "#e4572e"], [0, "#3f9142"], [86, "#d9a441"]]) {
      ctx.fillStyle = "#a87444";
      ctx.fillRect(stallX - 40, 6, 80, 48);
      ctx.fillStyle = awning;
      ctx.beginPath();
      ctx.moveTo(stallX - 52, 10);
      ctx.lineTo(stallX, -42);
      ctx.lineTo(stallX + 52, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      for (let stripe = -36; stripe <= 36; stripe += 24) {
        ctx.fillRect(stallX + stripe - 5, -26 + Math.abs(stripe) * 0.42, 10, 26);
      }
      const goods = ["#e4572e", "#ffd93d", "#57a639", "#c77dff"];
      goods.forEach((color, index) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(stallX - 27 + index * 18, 24, 8.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (kind === "farm") {
    drawHouseBase(ctx, 128, 96, "#c94f38", "#7a3b2a");
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-30, 48);
    ctx.lineTo(0, 6);
    ctx.lineTo(30, 48);
    ctx.closePath();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = "#d9d9d9";
    ctx.fillRect(78, -118, 40, 166);
    ctx.fillStyle = "#8d8577";
    ctx.beginPath();
    ctx.arc(98, -118, 24, Math.PI, Math.PI * 2);
    ctx.fill();
  } else {
    // town, village, lodge, inn: a proud hall with a sign and bunting.
    drawHouseBase(ctx, 138, 104, "#f6ead2", place.color);
    ctx.fillStyle = "#5b3a22";
    ctx.fillRect(-7, -118, 14, 44);
    ctx.fillStyle = "#f2c14e";
    ctx.beginPath();
    ctx.roundRect(-44, -142, 88, 30, 7);
    ctx.fill();
    ctx.fillStyle = "#5b3a22";
    ctx.font = "bold 19px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(kind === "inn" ? "INN" : kind === "lodge" ? "LODGE" : "POST", 0, -120);
    const bunting = ["#e4572e", "#ffd93d", "#3f9142", "#41618f", "#a85b7c"];
    for (let i = 0; i < 9; i += 1) {
      const bx = -92 + i * 23;
      const by = -58 + Math.sin((i / 8) * Math.PI) * 16;
      ctx.fillStyle = bunting[i % bunting.length];
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 16, by);
      ctx.lineTo(bx + 8, by + 18);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (isTarget) {
    const bounce = Math.sin(timeSeconds * 5) * 7;
    ctx.fillStyle = "#e4572e";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -196 + bounce, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 30px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", 0, -185 + bounce);
  }
}

export function drawAllLandmarks(ctx, camera, viewWidth, viewHeight, timeSeconds, targetId) {
  const sorted = [...LANDMARKS].sort((a, b) => a.y - b.y);
  for (const place of sorted) {
    const sx = place.x - camera.x;
    const sy = place.y - camera.y;
    if (sx < -260 || sy < -300 || sx > viewWidth + 260 || sy > viewHeight + 220) continue;
    ctx.save();
    ctx.translate(sx, sy);
    drawLandmarkBuilding(ctx, place, timeSeconds, place.id === targetId);
    ctx.restore();
    // Name label with a white halo: readable even on the contact sheet.
    ctx.font = "bold 24px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 7;
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    const labelY = sy + 104;
    ctx.strokeText(place.name, sx, labelY);
    ctx.fillStyle = place.id === targetId ? "#c23a17" : "#17384a";
    ctx.fillText(place.name, sx, labelY);
  }
}

export function drawCollectibles(ctx, camera, collectibles, timeSeconds, viewWidth, viewHeight) {
  for (const mote of collectibles.windMotes) {
    if (mote.taken) continue;
    const sx = mote.x - camera.x;
    const sy = mote.y - camera.y + Math.sin(timeSeconds * 2.6 + mote.phase) * 7;
    if (sx < -50 || sy < -50 || sx > viewWidth + 50 || sy > viewHeight + 50) continue;
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 4.4;
    ctx.lineCap = "round";
    for (let arc = 0; arc < 3; arc += 1) {
      const start = timeSeconds * 3.4 + mote.phase + (arc * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 15 - arc * 3.4, start, start + 2.1);
      ctx.stroke();
    }
    ctx.fillStyle = "#ffd93d";
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const stamp of collectibles.hiddenStamps) {
    if (stamp.taken) continue;
    const sx = stamp.x - camera.x;
    const sy = stamp.y - camera.y + Math.sin(timeSeconds * 2 + stamp.x) * 5;
    if (sx < -50 || sy < -50 || sx > viewWidth + 50 || sy > viewHeight + 50) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(timeSeconds * 1.6 + stamp.y) * 0.16);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-19, -14, 38, 28);
    ctx.fillStyle = "#c77dff";
    ctx.fillRect(-14, -9, 28, 18);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 15px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★", 0, 5.5);
    ctx.restore();
  }
}

export function createAmbientLife() {
  const random = makeSeededRandom(4451);
  const clouds = Array.from({ length: 16 }, () => ({
    x: random() * 5200,
    y: random() * 3800,
    scale: 0.7 + random() * 1.3,
    speed: 14 + random() * 20,
  }));
  const gulls = Array.from({ length: 14 }, (_, index) => ({
    centerX: 2300 + random() * 1900,
    centerY: 2600 + random() * 600,
    radius: 130 + random() * 260,
    phase: index * 0.7,
    speed: 0.14 + random() * 0.12,
  }));
  return { clouds, gulls };
}

export function drawAmbientLife(ctx, camera, ambient, wind, timeSeconds, viewWidth, viewHeight, deltaSeconds) {
  // Cloud shadows drifting with the wind.
  for (const cloud of ambient.clouds) {
    cloud.x += Math.cos(wind.angle) * cloud.speed * wind.strength * deltaSeconds;
    cloud.y += Math.sin(wind.angle) * cloud.speed * wind.strength * deltaSeconds;
    if (cloud.x > 5400) cloud.x = -300;
    if (cloud.x < -400) cloud.x = 5300;
    if (cloud.y > 4000) cloud.y = -300;
    if (cloud.y < -400) cloud.y = 3900;
    const sx = cloud.x - camera.x;
    const sy = cloud.y - camera.y;
    if (sx < -420 || sy < -260 || sx > viewWidth + 420 || sy > viewHeight + 260) continue;
    ctx.fillStyle = "rgba(30,60,80,0.13)";
    for (const [ox, oy, r] of [[0, 0, 120], [105, 22, 88], [-105, 26, 82], [30, -42, 76]]) {
      ctx.beginPath();
      ctx.ellipse(sx + ox * cloud.scale, sy + oy * cloud.scale, r * cloud.scale, r * 0.42 * cloud.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Gulls circling over the coast.
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = 3.6;
  ctx.lineCap = "round";
  for (const gull of ambient.gulls) {
    const angle = timeSeconds * gull.speed + gull.phase;
    const gx = gull.centerX + Math.cos(angle) * gull.radius - camera.x;
    const gy = gull.centerY + Math.sin(angle) * gull.radius * 0.55 - camera.y;
    if (gx < -60 || gy < -60 || gx > viewWidth + 60 || gy > viewHeight + 60) continue;
    const flap = Math.sin(timeSeconds * 9 + gull.phase * 4) * 8;
    ctx.beginPath();
    ctx.moveTo(gx - 17, gy - flap);
    ctx.quadraticCurveTo(gx - 5, gy + 3, gx, gy);
    ctx.quadraticCurveTo(gx + 5, gy + 3, gx + 17, gy - flap);
    ctx.stroke();
  }
  // Wind streaks streaming past, aligned with the breeze.
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 3.4;
  const windDx = Math.cos(wind.angle);
  const windDy = Math.sin(wind.angle);
  for (let i = 0; i < 26; i += 1) {
    const seedX = ((i * 613 + timeSeconds * 190 * wind.strength) % (viewWidth + 360)) - 180;
    const seedY = (i * 271) % viewHeight;
    const px = windDx >= 0 ? seedX : viewWidth - seedX;
    const py = seedY + windDy * ((timeSeconds * 60 + i * 37) % 90);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + windDx * 52, py + windDy * 52);
    ctx.stroke();
  }
}
