// A small price tracker, written as an example for PlainLogic. Put your links in products.json, then run: node tracker.js
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const FILE = new URL('products.json', import.meta.url);

// When to look: once a day, at 9 AM.
export const timeToCheck = now => now.getHours() === 9 && now.getMinutes() === 0;

// What to say, if anything. prices = what it saw before, oldest first.
export function check(name, prices, price) {
  const last = prices.at(-1);
  if (price < last) return `Price drop! ${name} is down ₹${last - price}, now ₹${price}.`;
  return null;
}

async function readPrice(link) {
  const page = await (await fetch(link)).text();
  const found = page.match(/"price"\s*:\s*"?([\d,.]+)/);
  if (!found) throw new Error(`No price found on ${link}`);
  return Math.round(Number(found[1].replace(/,/g, '')));
}

async function checkAll() {
  const products = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  for (const product of products) {
    try {
      const price = await readPrice(product.link);
      const alert = check(product.name, product.prices, price);
      if (alert) console.log(alert);
      product.prices.push(price);
    } catch (error) { console.log(error.message); }
  }
  fs.writeFileSync(FILE, JSON.stringify(products, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) setInterval(() => timeToCheck(new Date()) && checkAll(), 60_000);
