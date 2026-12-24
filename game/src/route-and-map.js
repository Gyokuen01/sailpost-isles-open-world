// Route finding and maps for Sailpost Isles.
// The dashed route follows the road graph between landmarks, so choosing a
// road that runs with the wind is a real decision. The minimap and the full
// map are drawn from the same region and landmark data as the world itself.

import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  REGIONS,
  LANDMARKS,
  ROAD_EDGES,
  RIVER_POINTS,
  LAKE,
  SEA_LINE_Y,
  nodePosition,
} from "./world-data.js";

function buildRoadGraph() {
  const graph = new Map();
  const link = (a, b) => {
    if (!graph.has(a)) graph.set(a, []);
    const pa = nodePosition(a);
    const pb = nodePosition(b);
    graph.get(a).push({ to: b, cost: Math.hypot(pa.x - pb.x, pa.y - pb.y) });
  };
  for (const [a, b] of ROAD_EDGES) {
    link(a, b);
    link(b, a);
  }
  return graph;
}

const ROAD_GRAPH = buildRoadGraph();

function nearestRoadNode(x, y) {
  let bestId = null;
  let bestDist = Infinity;
  for (const id of ROAD_GRAPH.keys()) {
    const node = nodePosition(id);
    const dist = Math.hypot(x - node.x, y - node.y);
    if (dist < bestDist) {
      bestDist = dist;
      bestId = id;
    }
  }
  return bestId;
}

export function findRoadRoute(fromX, fromY, targetId) {
  const startId = nearestRoadNode(fromX, fromY);
  const target = nodePosition(targetId);
  if (!startId || !target) return [{ x: fromX, y: fromY }];
  const dist = new Map([[startId, 0]]);
  const prev = new Map();
  const visited = new Set();
  while (visited.size < ROAD_GRAPH.size) {
    let current = null;
    let currentDist = Infinity;
    for (const [id, value] of dist) {
      if (!visited.has(id) && value < currentDist) {
        current = id;
        currentDist = value;
      }
    }
    if (current === null || current === targetId) break;
    visited.add(current);
    for (const edge of ROAD_GRAPH.get(current) || []) {
      const next = currentDist + edge.cost;
      if (next < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, next);
        prev.set(edge.to, current);
      }
    }
  }
  const ids = [targetId];
  let cursor = targetId;
  while (cursor !== startId && prev.has(cursor)) {
    cursor = prev.get(cursor);
    ids.unshift(cursor);
  }
  const points = [{ x: fromX, y: fromY }];
  for (const id of ids) {
    const node = nodePosition(id);
    points.push({ x: node.x, y: node.y });
  }
  return points;
}

export function drawWorldRouteLine(ctx, camera, routePoints, timeSeconds) {
  if (!routePoints || routePoints.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const pass of [
    { color: "rgba(255,255,255,0.9)", width: 13, dash: [26, 20], offset: -timeSeconds * 46 },
    { color: "#e4572e", width: 8, dash: [26, 20], offset: -timeSeconds * 46 },
  ]) {
    ctx.strokeStyle = pass.color;
    ctx.lineWidth = pass.width;
    ctx.setLineDash(pass.dash);
    ctx.lineDashOffset = pass.offset;
    ctx.beginPath();
    routePoints.forEach((point, index) => {
      const sx = point.x - camera.x;
      const sy = point.y - camera.y;
      if (index === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const target = routePoints[routePoints.length - 1];
  const tx = target.x - camera.x;
  const ty = target.y - camera.y;
  const pulse = 26 + Math.sin(timeSeconds * 4) * 6;
  ctx.strokeStyle = "#e4572e";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(tx, ty, pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#e4572e";
  ctx.beginPath();
  ctx.moveTo(tx, ty - 58);
  ctx.lineTo(tx + 17, ty - 34);
  ctx.lineTo(tx - 17, ty - 34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMapBase(ctx, x, y, width, height) {
  const sx = width / WORLD_WIDTH;
  const sy = height / WORLD_HEIGHT;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.fillStyle = "#79c255";
  ctx.fillRect(x, y, width, height);
  for (const region of REGIONS) {
    const gradient = ctx.createRadialGradient(
      x + region.x * sx, y + region.y * sy, 4,
      x + region.x * sx, y + region.y * sy, width * 0.42,
    );
    gradient.addColorStop(0, region.ground);
    gradient.addColorStop(0.55, `${region.ground}b8`);
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, width, height);
  }
  ctx.fillStyle = "#2f9ec4";
  ctx.beginPath();
  ctx.ellipse(x + LAKE.x * sx, y + LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x, y + SEA_LINE_Y * sy, width, height);
  ctx.strokeStyle = "#2f9ec4";
  ctx.lineWidth = Math.max(3, width * 0.012);
  ctx.lineCap = "round";
  ctx.beginPath();
  RIVER_POINTS.forEach((point, index) => {
    const px = x + point.x * sx;
    const py = y + point.y * sy;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.strokeStyle = "rgba(240,220,170,0.95)";
  ctx.lineWidth = Math.max(2, width * 0.006);
  for (const [aId, bId] of ROAD_EDGES) {
    const a = nodePosition(aId);
    const b = nodePosition(bId);
    ctx.beginPath();
    ctx.moveTo(x + a.x * sx, y + a.y * sy);
    ctx.lineTo(x + b.x * sx, y + b.y * sy);
    ctx.stroke();
  }
  ctx.restore();
  return { sx, sy };
}

export function drawMinimap(ctx, state, x, y, width, height) {
  ctx.save();
  ctx.fillStyle = "rgba(18,42,56,0.88)";
  ctx.beginPath();
  ctx.roundRect(x - 8, y - 30, width + 16, height + 42, 14);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 17px 'Trebuchet MS', Verdana, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("SAILPOST ISLES MAP", x, y - 10);
  const { sx, sy } = drawMapBase(ctx, x, y, width, height);
  if (state.routePoints && state.routePoints.length > 1) {
    ctx.strokeStyle = "#e4572e";
    ctx.lineWidth = 3.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    state.routePoints.forEach((point, index) => {
      const px = x + point.x * sx;
      const py = y + point.y * sy;
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const place of LANDMARKS) {
    ctx.fillStyle = place.id === state.taskTargetId ? "#e4572e" : "#ffffff";
    ctx.beginPath();
    ctx.arc(x + place.x * sx, y + place.y * sy, place.id === state.taskTargetId ? 6 : 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(18,42,56,0.8)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  const px = x + state.player.x * sx;
  const py = y + state.player.y * sy;
  ctx.fillStyle = "#ffd93d";
  ctx.strokeStyle = "#7a4a00";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(px, py, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#12303f";
  ctx.font = "bold 11px 'Trebuchet MS', Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("YOU", px, py + 4);
  ctx.restore();
}

export function drawFullMap(ctx, state, canvasWidth, canvasHeight) {
  ctx.save();
  ctx.fillStyle = "rgba(10,30,44,0.82)";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  const mapWidth = 980;
  const mapHeight = 640;
  const x = (canvasWidth - mapWidth) / 2;
  const y = 96;
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 40px 'Trebuchet MS', Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Sailpost Isles — 6 Regions, 18 Landmarks", canvasWidth / 2, 58);
  ctx.fillStyle = "#f4f1e6";
  ctx.beginPath();
  ctx.roundRect(x - 12, y - 12, mapWidth + 24, mapHeight + 24, 18);
  ctx.fill();
  const { sx, sy } = drawMapBase(ctx, x, y, mapWidth, mapHeight);
  for (const region of REGIONS) {
    ctx.font = "bold 21px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    const label = region.name.toUpperCase();
    const labelDy = region.id === "pinefrost-heights" ? 52 : -26;
    ctx.strokeText(label, x + region.x * sx, y + region.y * sy + labelDy);
    ctx.fillStyle = "#274b3a";
    ctx.fillText(label, x + region.x * sx, y + region.y * sy + labelDy);
  }
  if (state.routePoints && state.routePoints.length > 1) {
    ctx.strokeStyle = "#e4572e";
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    state.routePoints.forEach((point, index) => {
      const px = x + point.x * sx;
      const py = y + point.y * sy;
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const place of LANDMARKS) {
    const px = x + place.x * sx;
    const py = y + place.y * sy;
    const isTarget = place.id === state.taskTargetId;
    ctx.fillStyle = isTarget ? "#e4572e" : "#ffffff";
    ctx.strokeStyle = "#12303f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, isTarget ? 10 : 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = isTarget ? "bold 19px 'Trebuchet MS', Verdana, sans-serif" : "bold 15px 'Trebuchet MS', Verdana, sans-serif";
    const labelOnLeft = px > x + mapWidth - 270;
    ctx.textAlign = labelOnLeft ? "right" : "left";
    const labelX = labelOnLeft ? px - 11 : px + 11;
    const labelY = place.id === "brinewatch-lighthouse" ? py + 26 : py + 5;
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.strokeText(place.name, labelX, labelY);
    ctx.fillStyle = isTarget ? "#c23a17" : "#17384a";
    ctx.fillText(place.name, labelX, labelY);
  }
  const px = x + state.player.x * sx;
  const py = y + state.player.y * sy;
  ctx.fillStyle = "#ffd93d";
  ctx.strokeStyle = "#7a4a00";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(px, py, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#12303f";
  ctx.font = "bold 13px 'Trebuchet MS', Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("YOU", px, py + 4.5);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("Orange dashed line = your delivery route  •  Press M to close", canvasWidth / 2, canvasHeight - 34);
  ctx.restore();
}
