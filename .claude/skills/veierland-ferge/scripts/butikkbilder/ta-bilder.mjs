// Rå skjermbilder til butikkene: iPhone (440x956 @3 = 1320x2868) og iPad liggende (1376x1032 @2 = 2752x2064),
// med oppdiktede data (ferge, vær, andre båter, punktlighet). Kjør fra repoet etter `npm run build`:
//   node .claude/skills/veierland-ferge/scripts/butikkbilder/ta-bilder.mjs <mappe>/raw [ios|ipad]
//   node .claude/skills/veierland-ferge/scripts/butikkbilder/sett-sammen.mjs <mappe>
// Ferdige bilder havner i <mappe>/out og kopieres til store/app-store og store/app-store-ipad.
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { open, lukk } from './felles.mjs';
const out = process.argv[2], only = process.argv[3] || 'all';
mkdirSync(out, { recursive: true });
const snap = (page, name) => page.screenshot({ path: path.join(out, `${name}.png`) });

if (only === 'all' || only === 'ios') {
  let { ctx, page } = await open(440, 956, 3, { utseende: 'mork' });
  await snap(page, 'ios-1-hjem');
  await page.getByRole('button', { name: 'Vis ferga på kartet' }).click(); await page.waitForTimeout(900);
  const boats = page.getByRole('button', { name: /Andre båter/ });
  if (await boats.count()) { await boats.first().click(); await page.waitForTimeout(600); }
  await snap(page, 'ios-2-kart');
  await page.getByRole('button', { name: 'Lukk kartet' }).click(); await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Fra Veierland' }).click(); await page.waitForTimeout(800);
  await snap(page, 'ios-4-fra-veierland');
  await page.locator('[data-tour="hero-card"]').click(); await page.waitForTimeout(800);
  await snap(page, 'ios-3-detalj');
  await ctx.close();
  ({ ctx, page } = await open(440, 956, 3, { utseende: 'mork' }));
  await page.locator('nav[data-tour="tabbar"] button', { hasText: 'Rutetabell' }).click(); await page.waitForTimeout(800);
  await snap(page, 'ios-5-rutetabell');
  await ctx.close();
  ({ ctx, page } = await open(440, 956, 3, { utseende: 'lys' }));
  await snap(page, 'ios-6-lys');
  await ctx.close();
}
if (only === 'all' || only === 'ipad') {
  const W = 1376, H = 1032;
  let { ctx, page } = await open(W, H, 2, { vf_dashside: '0', vf_nattmodus: 'auto' });
  await snap(page, 'ipad-1-passasjer');
  await page.getByRole('button', { name: /10:05/ }).first().click(); await page.waitForTimeout(800);
  await snap(page, 'ipad-4-detalj');
  await ctx.close();
  ({ ctx, page } = await open(W, H, 2, { vf_dashside: '1', vf_nattmodus: 'dag', vf_batar_ferge: '1' }));
  await snap(page, 'ipad-2-ferge');
  await ctx.close();
  ({ ctx, page } = await open(W, H, 2, { vf_dashside: '1', vf_nattmodus: 'natt', vf_batar_ferge: '1' }));
  await snap(page, 'ipad-3-natt');
  await ctx.close();
  ({ ctx, page } = await open(W, H, 2, { vf_dashside: '1', vf_nattmodus: 'skumring', vf_batar_ferge: '1' }));
  await snap(page, 'ipad-5-skumring'); // ikke i butikken, men nyttig å se
  await ctx.close();
}
await lukk();
