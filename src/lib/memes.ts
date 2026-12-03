import { didascalie } from "./didascalie.ts";

// Ricerca usata per trovare il media su Giphy (la legge scripts/fetch-memes.mjs). I file stanno in src/lib/memes/<n>.<ext>.
const queries: Record<number, string> = {
  1: "fortnite victory royale",
  2: "zombieland double tap",
  3: "half life 3 confirmed",
  4: "mr fantastic stretch",
  5: "high five gif",
  6: "gta 6 meme",
  7: "what is in the box se7en",
  8: "magic 8 ball",
  9: "brooklyn nine-nine cool cool cool",
  10: "totti 10 gol",
  11: "eleven stranger things",
  12: "12 angry men",
  13: "friday the 13th jason",
  14: "valentines day single meme",
  15: "calculating math wrong",
  16: "sweet sixteen meme",
  17: "black cat crossing",
  18: "graduation cap throw",
  19: "covid lockdown meme",
  20: "skeleton waiting meme",
  21: "blackjack 21 gif",
  22: "22 jump street",
  23: "michael jordan 23 shrug",
  24: "jack bauer 24 dammit",
  25: "christmas meme",
  26: "marathon runner meme",
  27: "make it rain money",
  28: "28 days later",
  29: "leap year birthday meme",
  30: "laurea 30 e lode",
  31: "halloween gif",
  32: "big smile gif",
  33: "jesus christ",
  34: "sticazzi meme",
  35: "camera photographer meme",
  36: "wu tang 36 chambers",
  37: "man flu dying meme",
  38: "sick fever meme",
  39: "39 steps hitchcock",
  40: "aladdin king of thieves",
  41: "travolta confused",
  42: "hitchhikers guide 42",
  43: "confused math lady",
  44: "obama mic drop",
  45: "dj vinyl scratch",
  46: "valentino rossi 46",
  47: "weekend at bernies",
  48: "ghost talking meme",
  49: "gold rush gif",
  50: "50 cent in da club",
  51: "area 51 naruto run",
  52: "shuffle cards gif",
  53: "herbie fully loaded",
  54: "disco dance gif",
  55: "dancing meme",
  56: "dial up modem",
  57: "ketchup meme",
  58: "volare domenico modugno",
  59: "waiting gif clock",
  60: "gone in 60 seconds",
  61: "bob dylan gif",
  62: "stonks meme",
  63: "this is fine dog",
  64: "nintendo 64 blow cartridge",
  65: "retirement meme",
  66: "execute order 66 palpatine",
  67: "six seven meme",
  68: "bruh meme gif",
  69: "nice meme noice",
  70: "that 70s show circle",
  71: "surprised pikachu",
  72: "sleeping bear gif",
  73: "sheldon cooper 73",
  74: "distracted boyfriend meme",
  75: "grandpa dance gif",
  76: "76 trombones",
  77: "slot machine jackpot",
  78: "vinyl record spinning",
  79: "gold bars gif",
  80: "around the world in 80 days",
  81: "dmi 81 meme",
  82: "sheesh meme",
  83: "hello darkness my old friend",
  84: "big brother is watching you",
  85: "back to the future",
  86: "get smart cone of silence",
  87: "oh no meme",
  88: "delorean 88 mph",
  89: "berlin wall falls",
  90: "jump scare gif",
};

const files = import.meta.glob("./memes/*", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
const byNum: Record<number, string> = {};
for (const [path, url] of Object.entries(files))
  byNum[parseInt(path.split("/").pop()!, 10)] = url;

export type Meme = {
  caption: string;
  query: string;
  src?: string;
  video: boolean;
};

export function memeFor(n: number): Meme {
  const query = queries[n];
  const src = byNum[n];
  return {
    caption: OFF.has(n) ? "Meme in arrivo…" : didascalie[n],
    query,
    src,
    video: !!src && /\.(mp4|webm)(\?|$)/.test(src),
  };
}

// Numeri fuori dal gioco finché non hanno un meme (vedi TODO.md): non vengono estratti.
export const OFF = new Set([
  7, 12, 14, 23, 26, 29, 34, 35, 36, 39, 41, 43, 44, 49, 50, 54, 55, 58, 61, 62, 63, 65, 68, 70, 71, 72, 74, 76, 79, 82, 83, 86, 87, 89,
]);
