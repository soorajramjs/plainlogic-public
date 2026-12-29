// One made-up week of prices, run through the tracker before and after the tweaks: node try-it.js
import * as before from './app/tracker.js';
import * as after from './after-the-tweaks/rules.js';

const week = [['Mon', 2000], ['Tue', 1999], ['Wed', 3000], ['Thu', 2500], ['Fri', 2500], ['Sat', 2500]];
const priceAt = (day, hour) => (week[day][0] === 'Fri' && hour >= 20 && hour < 23 ? 1500 : week[day][1]); // a 3-hour sale

for (const [title, rules] of [['Before', before], ['After', after]]) {
  console.log(`\n${title}:`);
  const seen = [];
  week.forEach(([day], d) => {
    for (let hour = 0; hour < 24; hour++) {
      if (!rules.timeToCheck(new Date(2027, 0, 4 + d, hour))) continue;
      const price = priceAt(d, hour);
      const alert = seen.length && rules.check('Headphones', seen, price);
      if (alert) console.log(`  ${day} ${hour}:00  ${alert}`);
      seen.push(price);
    }
  });
}
