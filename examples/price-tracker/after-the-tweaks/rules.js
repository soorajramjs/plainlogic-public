// The same two rules from app/tracker.js, after the three prompts in the picture.

// Every hour, not once a day.
export const timeToCheck = now => now.getMinutes() === 0;

// Compared with the lowest price of the last 30 days, and only if it's at least 10% below that.
const HOURS = 30 * 24, REAL_DROP = 0.10;

export function check(name, prices, price) {
  const lowest = Math.min(...prices.slice(-HOURS));
  if (price <= lowest * (1 - REAL_DROP)) return `Price drop! ${name} is ₹${price}. The lowest in 30 days was ₹${lowest}.`;
  return null;
}
