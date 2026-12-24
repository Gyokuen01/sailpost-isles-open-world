// The chained delivery quests of Sailpost Isles.
// Pick a parcel up at one landmark, carry it across the isles to the next,
// earn coins, and the next letter in the chain is already waiting.

import { DELIVERY_CHAIN, landmarkById } from "./world-data.js";

export function createQuestState() {
  return {
    index: 0,
    stage: "pickup", // "pickup" -> "deliver" -> next quest, then "done"
    coins: 0,
    delivered: 0,
    bannerText: "",
    bannerUntil: 0,
  };
}

export function currentDelivery(quests) {
  return DELIVERY_CHAIN[quests.index] || null;
}

export function questTargetId(quests) {
  const delivery = currentDelivery(quests);
  if (!delivery) return null;
  return quests.stage === "pickup" ? delivery.from : delivery.to;
}

export function questHeadline(quests) {
  const delivery = currentDelivery(quests);
  if (!delivery) return "All 12 deliveries complete!";
  const from = landmarkById(delivery.from).name;
  const to = landmarkById(delivery.to).name;
  if (quests.stage === "pickup") return `Pick up: ${delivery.parcel}`;
  return `Deliver to ${to}`;
}

export function questDetail(quests) {
  const delivery = currentDelivery(quests);
  if (!delivery) return "You are the Postmaster of the Sailpost Isles.";
  const from = landmarkById(delivery.from).name;
  const to = landmarkById(delivery.to).name;
  if (quests.stage === "pickup") return `Collect it at ${from}, then carry it to ${to}.`;
  return `Carrying ${delivery.parcel} from ${from}. Reward ${delivery.reward} coins.`;
}

// Returns "pickup", "delivered", "finished" or null when the player reaches
// the current target. Called every frame with the player's position.
export function updateQuestProgress(quests, playerX, playerY, timeSeconds) {
  const delivery = currentDelivery(quests);
  if (!delivery) return null;
  const target = landmarkById(questTargetId(quests));
  const distance = Math.hypot(playerX - target.x, playerY - target.y);
  if (distance > 118) return null;
  if (quests.stage === "pickup") {
    quests.stage = "deliver";
    quests.bannerText = `Parcel collected at ${target.name}!`;
    quests.bannerUntil = timeSeconds + 3.2;
    return "pickup";
  }
  quests.coins += delivery.reward;
  quests.delivered += 1;
  quests.index += 1;
  quests.stage = "pickup";
  if (quests.index >= DELIVERY_CHAIN.length) {
    quests.bannerText = `Final delivery complete! +${delivery.reward} coins`;
    quests.bannerUntil = timeSeconds + 6;
    return "finished";
  }
  quests.bannerText = `Delivered to ${target.name}! +${delivery.reward} coins`;
  quests.bannerUntil = timeSeconds + 3.6;
  return "delivered";
}

export function distanceToQuestTarget(quests, playerX, playerY) {
  const targetId = questTargetId(quests);
  if (!targetId) return 0;
  const target = landmarkById(targetId);
  return Math.round(Math.hypot(playerX - target.x, playerY - target.y) / 10);
}

export function bearingToQuestTarget(quests, playerX, playerY) {
  const targetId = questTargetId(quests);
  if (!targetId) return 0;
  const target = landmarkById(targetId);
  return Math.atan2(target.y - playerY, target.x - playerX);
}
