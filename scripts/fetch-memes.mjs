// Uso: node scripts/fetch-memes.mjs <da> <a> [n=query ...]  (un numero con query alternativa)   (chiave in .env: GIPHY_API_KEY)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const key = readFileSync('.env', 'utf8').match(/^GIPHY_API_KEY=(.+)$/m)?.[1].trim();
if (!key) throw new Error('GIPHY_API_KEY mancante in .env');
const [from, to] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 90)];
const over = Object.fromEntries(process.argv.slice(4).map((a) => a.split(/=(.*)/s)));
const MAX = 2.5 * 1024 * 1024;

const queries = {};
for (const m of readFileSync('src/lib/memes.ts', 'utf8').matchAll(/^\t(\d+): \[.*, "([^"]*)"\],?\r?$/gm)) queries[m[1]] = m[2];
mkdirSync('src/lib/memes', { recursive: true });

for (let n = from; n <= to; n++) {
	if (Object.keys(over).length && !over[n]) continue;
	const q = over[n] ?? queries[n];
	const url = `https://api.giphy.com/v1/gifs/search?api_key=${key}&q=${encodeURIComponent(q)}&limit=12&rating=pg-13&lang=it`;
	const res = await fetch(url);
	if (!res.ok) { console.log(n, 'API', res.status); continue; }
	const { data } = await res.json();
	let done = false;
	for (const g of data) {
		const mp4 = g.images?.fixed_width?.mp4 ?? g.images?.original_mp4?.mp4;
		if (!mp4) continue;
		const buf = Buffer.from(await (await fetch(mp4)).arrayBuffer());
		if (buf.length > MAX || buf.length < 5000) continue;
		writeFileSync(`src/lib/memes/${n}.mp4`, buf);
		console.log(n, 'ok', (buf.length / 1024) | 0, 'KB', JSON.stringify(g.title), '<-', q);
		done = true;
		break;
	}
	if (!done) console.log(n, 'NESSUN RISULTATO per', q);
}
