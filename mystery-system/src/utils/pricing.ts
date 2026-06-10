export function calculateDynamicPrice(
  basePrice: number,
  bookingRate: number,
  popularity: number,
  adjustment: number,
  minPrice: number = 0,
  maxPrice: number = Infinity
): number {
  const raw =
    basePrice *
    (1 + adjustment / 100) *
    (1 + (bookingRate - 0.5) * 0.3) *
    (1 + (popularity - 0.5) * 0.2);

  return Math.min(Math.max(Math.round(raw * 100) / 100, minPrice), maxPrice);
}

export function generateWeeklyPriceAdjustment(
  _scriptId: string,
  historicalBookingRate: number,
  currentPopularity: number
): { adjustment: number; reason: string } {
  let adjustment = 0;
  const reasons: string[] = [];

  if (historicalBookingRate > 0.8) {
    adjustment += 15;
    reasons.push('历史预订率极高');
  } else if (historicalBookingRate > 0.6) {
    adjustment += 5;
    reasons.push('历史预订率较高');
  } else if (historicalBookingRate < 0.3) {
    adjustment -= 10;
    reasons.push('历史预订率偏低');
  } else if (historicalBookingRate < 0.5) {
    adjustment -= 5;
    reasons.push('历史预订率一般');
  }

  if (currentPopularity > 0.8) {
    adjustment += 10;
    reasons.push('当前热度极高');
  } else if (currentPopularity > 0.6) {
    adjustment += 5;
    reasons.push('当前热度较高');
  } else if (currentPopularity < 0.3) {
    adjustment -= 10;
    reasons.push('当前热度较低');
  } else if (currentPopularity < 0.5) {
    adjustment -= 3;
    reasons.push('当前热度一般');
  }

  return {
    adjustment,
    reason: reasons.length > 0 ? reasons.join('；') : '供需平衡，无需调整',
  };
}
