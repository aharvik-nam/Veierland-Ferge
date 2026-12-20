// App Store-forhåndsvisning (app preview) for iPhone 6,9": 886x1920, 30 fps, H.264, ca. 25 s.
// Viser hvordan appen brukes: neste ferge → kartet → fra Veierland → i morgen → detaljer → rutetabell.
// Kjør fra repoet etter `npm run build` (trenger ffmpeg):
//   node .claude/skills/veierland-ferge/scripts/butikkbilder/lag-video.mjs <mappe>
// Resultat: <mappe>/app-preview-iphone.mp4. Last opp under «App Previews» for 6,9"-skjermen.
import path from 'node:path';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { open, lukk } from './felles.mjs';

const out = path.resolve(process.argv[2] || 'video');
const raw = path.join(out, 'rammer');
rmSync(raw, { recursive: true, force: true });
mkdirSync(raw, { recursive: true });
const W = 443, H = 960; // ×2 = 886x1920

const { ctx, page } = await open(W, H, 2, { utseende: 'mork' });
// Chromes skjermopptak (CDP screencast) gir rammer i full retina-oppløsning, men bare når noe endrer seg.
// Hver ramme lagres med tidsstempel, og ffmpeg fyller ut til jevn 30 fps.
const cdp = await ctx.newCDPSession(page);
const rammer = [];
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  const f = path.join(raw, `${String(rammer.length).padStart(5, '0')}.jpg`);
  writeFileSync(f, Buffer.from(data, 'base64'));
  rammer.push({ f, t: metadata.timestamp });
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: W * 2, maxHeight: H * 2, everyNthFrame: 1 });
const vent = ms => page.waitForTimeout(ms);

// Diskret trykkmarkør, så seeren ser hva som trykkes på
await page.addStyleTag({ content: `.vf-tap{position:fixed;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.45);border:2px solid rgba(255,255,255,.9);pointer-events:none;z-index:99999;animation:vftap .55s ease-out forwards}@keyframes vftap{from{transform:scale(.5);opacity:1}to{transform:scale(1.4);opacity:0}}` });
async function trykk(loc, pause = 1400) {
  const el = loc.first();
  await el.scrollIntoViewIfNeeded();
  const b = await el.boundingBox();
  await page.evaluate(([x, y]) => { const d = document.createElement('div'); d.className = 'vf-tap'; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 700); }, [b.x + b.width / 2, b.y + b.height / 2]);
  await vent(220);
  await el.click();
  await vent(pause);
}
// Myk rulling i det største rullbare elementet
async function rull(y) {
  await page.evaluate(y => {
    const els = [document.scrollingElement, ...document.querySelectorAll('*')].filter(e => e && e.scrollHeight - e.clientHeight > 40 && getComputedStyle(e).overflowY !== 'visible' || e === document.scrollingElement);
    const el = els.sort((a, b) => (b.scrollHeight - b.clientHeight) - (a.scrollHeight - a.clientHeight))[0];
    el.scrollTo({ top: y, behavior: 'smooth' });
  }, y);
  await vent(1300);
}

await vent(2200);                                                                   // Neste ferge
await trykk(page.getByRole('button', { name: 'Vis ferga på kartet' }), 2600);      // Kartet
const batar = page.getByRole('button', { name: /Andre båter/ });
if (await batar.count()) await trykk(batar, 1800);
await trykk(page.getByRole('button', { name: 'Lukk kartet' }), 900);
await trykk(page.getByRole('button', { name: 'Fra Veierland' }), 1800);            // Retning
await trykk(page.getByRole('button', { name: 'I morgen' }), 1200);                 // Annen dag
await rull(420);
await rull(0);
await trykk(page.getByRole('button', { name: 'I dag' }), 900);
await trykk(page.getByRole('button', { name: /Vis detaljer/ }), 2400);             // Detaljer
await trykk(page.getByRole('button', { name: 'Tilbake' }), 900);
await trykk(page.locator('nav[data-tour="tabbar"] button', { hasText: 'Rutetabell' }), 1800); // Rutetabell
await trykk(page.getByRole('button', { name: 'Lørdag' }), 1300);
await trykk(page.getByRole('button', { name: 'Søndag' }), 1300);
await trykk(page.locator('nav[data-tour="tabbar"] button', { hasText: 'Neste' }), 1800);

await cdp.send('Page.stopScreencast');
const slutt = Date.now() / 1000;
await ctx.close();
await lukk();

// ffconcat med varighet per ramme
const liste = rammer.map((r, i) => `file '${r.f}'\nduration ${((rammer[i + 1]?.t ?? slutt) - r.t).toFixed(4)}`).join('\n');
const konkat = path.join(raw, 'liste.txt');
writeFileSync(konkat, `ffconcat version 1.0\n${liste}\nfile '${rammer.at(-1).f}'\n`);
const dur = Math.min(30, slutt - rammer[0].t);
const mp4 = path.join(out, 'app-preview-iphone.mp4');
// H.264 High, 30 fps, yuv420p, med stille stereolyd (App Store godtar video med lydspor sikrest)
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-safe', '0', '-f', 'concat', '-i', konkat, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
  '-t', dur.toFixed(2), '-vf', 'scale=886:1920:flags=lanczos,fps=30,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'slow', '-crf', '16',
  '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', mp4]);
console.log(`${mp4} (${dur.toFixed(1)} s, ${rammer.length} rammer)`);
