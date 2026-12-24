// HUD and screens for Sailpost Isles: the task panel, wind compass, gust
// meter, delivery counter, banners, the start screen with controls, pause
// and the postmaster victory screen. All text is big and high-contrast so
// the game reads clearly even shrunk to contact-sheet size.

import { questHeadline, questDetail, distanceToQuestTarget, bearingToQuestTarget } from "./quest-tasks.js";
import { DELIVERY_CHAIN, LANDMARKS, REGIONS } from "./world-data.js";

const FONT = "'Trebuchet MS', Verdana, sans-serif";

function panel(ctx, x, y, width, height, fill = "rgba(18,42,56,0.9)") {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawTaskPanel(ctx, state) {
  const quests = state.quests;
  panel(ctx, 18, 16, 600, 178);
  ctx.fillStyle = "#ffd93d";
  ctx.font = `bold 19px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillText(`✉ DELIVERY ${Math.min(quests.delivered + 1, DELIVERY_CHAIN.length)} OF ${DELIVERY_CHAIN.length}`, 38, 48);
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 29px ${FONT}`;
  const headlineLines = wrapText(ctx, questHeadline(quests), 38, 86, 452, 33, 2);
  ctx.fillStyle = "#cfe6ef";
  ctx.font = `600 20px ${FONT}`;
  wrapText(ctx, questDetail(quests), 38, 86 + headlineLines * 33 + 8, 452, 25, 2);
  // Bearing arrow and distance to the target, big on the right of the panel.
  const bearing = bearingToQuestTarget(quests, state.player.x, state.player.y);
  const distance = distanceToQuestTarget(quests, state.player.x, state.player.y);
  ctx.save();
  ctx.translate(556, 96);
  ctx.rotate(bearing);
  ctx.fillStyle = "#e4572e";
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(-14, -15);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-14, 15);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 21px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(`${distance} m`, 556, 150);
  ctx.textAlign = "left";
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(" ");
  let line = "";
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines) return lines;
    } else {
      line = trial;
    }
  }
  if (line && lines < maxLines) {
    ctx.fillText(line, x, y + lines * lineHeight);
    lines += 1;
  }
  return lines;
}

export function drawWindCompass(ctx, state, x, y) {
  panel(ctx, x, y, 196, 118);
  ctx.fillStyle = "#ffd93d";
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillText("SHIFTING WIND", x + 16, y + 28);
  const cx = x + 52;
  const cy = y + 72;
  ctx.fillStyle = "#f4f1e6";
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#17384a";
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("N", cx, cy - 20);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.wind.angle);
  ctx.fillStyle = "#1d7874";
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 19px ${FONT}`;
  ctx.textAlign = "left";
  const alignment = state.drivingCart ? state.lastAlignment : null;
  if (alignment === null || alignment === undefined) {
    ctx.fillText("Sail with", x + 100, y + 64);
    ctx.fillText("the arrow!", x + 100, y + 90);
  } else if (alignment > 0.55) {
    ctx.fillStyle = "#7bf1a8";
    ctx.fillText("DOWNWIND!", x + 100, y + 64);
    ctx.fillText("Full sail!", x + 100, y + 90);
  } else if (alignment < -0.45) {
    ctx.fillStyle = "#ffb3a0";
    ctx.fillText("INTO WIND", x + 100, y + 64);
    ctx.fillText("Slow going", x + 100, y + 90);
  } else {
    ctx.fillText("Crosswind", x + 100, y + 64);
    ctx.fillText("Steady sail", x + 100, y + 90);
  }
}

export function drawBottomBar(ctx, state, canvasWidth, canvasHeight) {
  const y = canvasHeight - 84;
  panel(ctx, 18, y, 760, 68);
  ctx.textAlign = "left";
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = "#ffd93d";
  ctx.fillText(`◉ ${state.quests.coins} coins`, 38, y + 43);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`✉ ${state.quests.delivered}/${DELIVERY_CHAIN.length} delivered`, 232, y + 43);
  ctx.fillStyle = "#e0aaff";
  ctx.fillText(`★ ${state.stampsFound} stamps`, 502, y + 43);
  // Gust charge meter for the current or nearest sailcart.
  const cart = state.drivingCart || state.nearbyCart;
  if (cart) {
    ctx.fillStyle = "#cfe6ef";
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillText("GUST", 642, y + 27);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.roundRect(640, y + 36, 118, 16, 8);
    ctx.fill();
    ctx.fillStyle = cart.gustCharge > 25 ? "#4cc9f0" : "#e4572e";
    ctx.beginPath();
    ctx.roundRect(640, y + 36, Math.max(10, 118 * (cart.gustCharge / 100)), 16, 8);
    ctx.fill();
  }
  // Speed and mode readout on the right.
  panel(ctx, canvasWidth - 300, y, 282, 68);
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 25px ${FONT}`;
  ctx.textAlign = "center";
  if (state.drivingCart) {
    const kmh = Math.round(Math.hypot(state.drivingCart.vx, state.drivingCart.vy) * 0.14);
    ctx.fillText(`⛵ SAILCART ${kmh} km/h`, canvasWidth - 159, y + 43);
  } else {
    ctx.fillText("🥾 ON FOOT", canvasWidth - 159, y + 43);
  }
  ctx.textAlign = "left";
}

export function drawControlsHint(ctx, state, canvasWidth, canvasHeight) {
  ctx.fillStyle = "rgba(18,42,56,0.78)";
  ctx.beginPath();
  ctx.roundRect(canvasWidth / 2 - 430, canvasHeight - 132, 860, 40, 20);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 19px ${FONT}`;
  ctx.textAlign = "center";
  const hint = state.drivingCart
    ? "W sail  •  A/D steer  •  S brake  •  SPACE gust  •  SHIFT drift  •  E hop off  •  M map"
    : "WASD walk  •  SHIFT sprint  •  E ride sailcart  •  M map  •  P pause  •  N mute";
  ctx.fillText(hint, canvasWidth / 2, canvasHeight - 105);
  ctx.textAlign = "left";
}

export function drawInteractPrompt(ctx, state, canvasWidth, canvasHeight) {
  if (state.drivingCart || !state.nearbyCart) return;
  const text = "Press E to ride the sailcart ⛵";
  ctx.font = `bold 27px ${FONT}`;
  const width = ctx.measureText(text).width + 56;
  const x = (canvasWidth - width) / 2;
  const y = canvasHeight - 206;
  panel(ctx, x, y, width, 58, "rgba(228,87,46,0.95)");
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText(text, canvasWidth / 2, y + 39);
  ctx.textAlign = "left";
}

export function drawQuestBanner(ctx, state, canvasWidth) {
  if (!state.quests.bannerText || state.time >= state.quests.bannerUntil) return;
  ctx.font = `bold 34px ${FONT}`;
  const width = Math.min(980, ctx.measureText(state.quests.bannerText).width + 90);
  const x = (canvasWidth - width) / 2;
  panel(ctx, x, 196, width, 70, "rgba(30,110,60,0.94)");
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText(state.quests.bannerText, canvasWidth / 2, 241);
  ctx.textAlign = "left";
}

export function drawDayNightTint(ctx, state, canvasWidth, canvasHeight) {
  // dayPhase 0..1: 0.25 dawn, 0.5 noon, 0.75 dusk, 0/1 midnight.
  const phase = state.dayPhase;
  const darkness = Math.max(0, Math.cos((phase - 0.5) * Math.PI * 2) * -0.5 + 0.5);
  const nightAlpha = Math.pow(darkness, 1.35) * 0.52;
  if (nightAlpha > 0.01) {
    ctx.fillStyle = `rgba(16,24,64,${nightAlpha})`;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }
  const duskAmount = Math.max(0, 1 - Math.abs(phase - 0.75) * 9) + Math.max(0, 1 - Math.abs(phase - 0.25) * 9);
  if (duskAmount > 0.02) {
    ctx.fillStyle = `rgba(255,130,60,${Math.min(0.2, duskAmount * 0.16)})`;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }
  return darkness;
}

export function drawStartScreen(ctx, canvasWidth, canvasHeight, timeSeconds) {
  ctx.fillStyle = "rgba(10,32,48,0.62)";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  const boxWidth = 900;
  const boxHeight = 600;
  const x = (canvasWidth - boxWidth) / 2;
  const y = (canvasHeight - boxHeight) / 2;
  panel(ctx, x, y, boxWidth, boxHeight, "rgba(18,52,72,0.96)");
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd93d";
  ctx.font = `bold 76px ${FONT}`;
  ctx.fillText("SAILPOST ISLES", canvasWidth / 2, y + 104);
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`Ride shifting winds to ${LANDMARKS.length} landmarks across ${REGIONS.length} regions`, canvasWidth / 2, y + 152);
  ctx.fillStyle = "#cfe6ef";
  ctx.font = `600 23px ${FONT}`;
  const lines = [
    "You are the courier of the Sailpost Isles. Twelve parcels wait",
    "across steppe, marsh, snowpine heights, ember dunes and coral coast.",
    "Walk anywhere, or ride a sailcart: it flies downwind and crawls",
    "into the wind, so the road that bends with the breeze is fastest.",
  ];
  lines.forEach((line, index) => ctx.fillText(line, canvasWidth / 2, y + 204 + index * 34));
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 25px ${FONT}`;
  const controls = [
    "WASD / Arrows — walk or sail        E — ride / hop off sailcart",
    "SHIFT — sprint or drift        SPACE — gust burst (sailing)",
    "M — full map        P — pause        N — mute        R — restart",
  ];
  controls.forEach((line, index) => ctx.fillText(line, canvasWidth / 2, y + 372 + index * 40));
  const pulse = 1 + Math.sin(timeSeconds * 4) * 0.04;
  ctx.save();
  ctx.translate(canvasWidth / 2, y + 522);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "#e4572e";
  ctx.beginPath();
  ctx.roundRect(-270, -34, 540, 68, 34);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 31px ${FONT}`;
  ctx.fillText("PRESS ENTER OR CLICK TO DELIVER", 0, 11);
  ctx.restore();
  ctx.textAlign = "left";
}

export function drawPauseScreen(ctx, canvasWidth, canvasHeight) {
  ctx.fillStyle = "rgba(10,32,48,0.55)";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText("PAUSED", canvasWidth / 2, canvasHeight / 2 - 16);
  ctx.font = `bold 27px ${FONT}`;
  ctx.fillText("Press P to keep delivering", canvasWidth / 2, canvasHeight / 2 + 36);
  ctx.textAlign = "left";
}

export function drawVictoryScreen(ctx, state, canvasWidth, canvasHeight) {
  ctx.fillStyle = "rgba(10,32,48,0.6)";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  const boxWidth = 860;
  const boxHeight = 470;
  const x = (canvasWidth - boxWidth) / 2;
  const y = (canvasHeight - boxHeight) / 2;
  panel(ctx, x, y, boxWidth, boxHeight, "rgba(24,72,52,0.97)");
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd93d";
  ctx.font = `bold 62px ${FONT}`;
  ctx.fillText("★ POSTMASTER ★", canvasWidth / 2, y + 104);
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText("All 12 deliveries carried across the Sailpost Isles!", canvasWidth / 2, y + 162);
  ctx.font = `600 26px ${FONT}`;
  ctx.fillStyle = "#d8f3dc";
  ctx.fillText(`Coins earned: ${state.quests.coins}    Hidden stamps: ${state.stampsFound}`, canvasWidth / 2, y + 222);
  ctx.fillText(`Wind motes gathered: ${state.motesFound}    Time: ${Math.floor(state.time / 60)}m ${Math.floor(state.time % 60)}s`, canvasWidth / 2, y + 264);
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 27px ${FONT}`;
  ctx.fillText("Press R to ride the shifting winds again", canvasWidth / 2, y + 356);
  ctx.font = `600 22px ${FONT}`;
  ctx.fillStyle = "#cfe6ef";
  ctx.fillText("…or keep exploring: every road is still open.", canvasWidth / 2, y + 398);
  ctx.textAlign = "left";
}
