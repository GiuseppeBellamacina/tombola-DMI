// [didascalia, ricerca usata per trovare il media]. I file stanno in src/lib/memes/<n>.<ext>.
const data: Record<number, [string, string]> = {
  1: ["Numero uno: Victory Royale!", "fortnite victory royale"],
  2: ["Double tap. Regola n°2 di Zombieland.", "zombieland double tap"],
  3: ["Half-Life 3 confirmed.", "half life 3 confirmed"],
  4: ["I Fantastici 4: Mr Fantastic si allunga!", "mr fantastic stretch"],
  5: ["Dammi il cinque!", "high five gif"],
  6: [
    "Non ci credo nemmeno io... dopo più di 13 anni di attesa.",
    "gta 6 meme",
  ],
  7: ["Se7en: cosa c'è nella scatola?!", "what is in the box se7en"],
  8: ["La Magic 8 Ball dice: 'Outlook not so good'.", "magic 8 ball"],
  9: ["Nine-Nine! Cool cool cool cool.", "brooklyn nine-nine cool cool cool"],
  10: ["Il numero 10 per eccellenza.", "totti 10 gol"],
  11: ["Undici: Eleven fa il naso che sanguina.", "eleven stranger things"],
  12: ["12 uomini arrabbiati (e uno solo ha ragione).", "12 angry men"],
  13: ["Venerdì 13: Jason ti ha estratto.", "friday the 13th jason"],
  14: [
    "14 febbraio: San Valentino, single edition.",
    "valentines day single meme",
  ],
  15: ["15 e 18 quanto fa? 33", "15 e 18 quanto fa 33"],
  16: ["Sweet sixteen: la festa più imbarazzante.", "sweet sixteen meme"],
  17: [
    "Diciassette: il gatto nero ti ha attraversato la strada.",
    "black cat crossing meme",
  ],
  18: [
    "18 politico: trenta di questi fanno una laurea.",
    "graduation cap throw",
  ],
  19: [
    "Diciannove: quel numero che ci ha chiusi in casa.",
    "covid lockdown meme",
  ],
  20: ["Vent'anni... e sembri la nonna di Ötzi.", "skeleton waiting meme"],
  21: ["Ventuno: BLACKJACK!", "blackjack 21 gif"],
  22: ["22 Jump Street: stessa roba, numero diverso.", "22 jump street"],
  23: ["Michael Jordan: numero 23.", "michael jordan 23 shrug"],
  24: [
    "Jack Bauer: ventiquattr’ore, nessuna pausa pranzo.",
    "jack bauer 24 dammit",
  ],
  25: ["25 dicembre: Natale con i tuoi.", "christmas meme"],
  26: [
    "26 miglia di maratona. Le hai finite in 6 ore.",
    "marathon runner meme",
  ],
  27: ["Il 27 arriva lo stipendio (forse).", "make it rain money"],
  28: ["28 giorni dopo: la tua dieta.", "28 days later"],
  29: ["29 febbraio: compleanno ogni 4 anni.", "leap year birthday meme"],
  30: ["30 e lode! Mamma sarà fiera.", "laurea 30 e lode"],
  31: ["31 ottobre: dolcetto o scherzetto?", "halloween gif"],
  32: ["Trentadue denti, trentadue motivi per sorridere.", "big smile gif"],
  33: [
    "33: l'età di Cristo, e tu ancora non hai capito Excel.",
    "jesus meme funny",
  ],
  34: ["Trentaquattro: sticazzi.", "sticazzi meme"],
  35: [
    "Trentacinque: click, flash e pellicola sprecata.",
    "camera photographer meme",
  ],
  36: [
    "36 camere: Wu-Tang Clan ain't nothing to f' wit.",
    "wu tang 36 chambers",
  ],
  37: ["37,2: sto morendo. (È solo un raffreddore.)", "man flu dying meme"],
  38: ["38 di febbre: testamento già scritto.", "sick fever meme"],
  39: ["I 39 scalini di Hitchcock.", "39 steps hitchcock"],
  40: ["Alì Babà e i 40 ladroni: apriti sesamo!", "ali baba open sesame"],
  41: ["Quarantuno: Travolta non sa dove sia.", "travolta confused"],
  42: [
    "La risposta alla vita, all'universo e a tutto.",
    "hitchhikers guide 42",
  ],
  43: ["Quarantatré: nessuno ricorda perché sia qui.", "confused math lady"],
  44: ["44: Obama lascia cadere il microfono.", "obama mic drop"],
  45: ["45 giri: metti su il disco!", "dj vinyl scratch"],
  46: ["Il 46 è di Valentino Rossi. Punto.", "valentino rossi 46"],
  47: ["'O muorto: secondo la smorfia.", "weekend at bernies"],
  48: ["'O muorto che parla: ti sta chiamando.", "ghost talking meme"],
  49: ["Corsa all’oro: i 49ers.", "gold rush gif"],
  50: ["50 Cent: in da club.", "50 cent in da club"],
  51: ["Area 51: corriamo tutti insieme!", "area 51 naruto run"],
  52: ["52 carte e nessun asso.", "shuffle cards gif"],
  53: ["Herbie, il maggiolino tutto matto.", "herbie fully loaded"],
  54: ["Studio 54: serata disco!", "disco dance gif"],
  55: ["'A musica: si balla!", "dancing meme"],
  56: ["56k: connessione con il suono più bello di sempre.", "dial up modem"],
  57: ["Heinz 57: il ketchup della vita.", "ketchup meme"],
  58: ["Volare, oh oh... cantando, oh oh oh oh.", "volare domenico modugno"],
  59: ["59 secondi... ancora uno e scatta il minuto.", "waiting gif clock"],
  60: ["Fuori in 60 secondi!", "gone in 60 seconds"],
  61: ["Highway 61 Revisited.", "bob dylan gif"],
  62: ["Stonks: 62 sale sempre.", "stonks meme"],
  63: ["This is fine. 63 è fine.", "this is fine dog"],
  64: ["Nintendo 64: soffia nella cartuccia.", "nintendo 64 blow cartridge"],
  65: ["Pensione a 65 anni: ci credi ancora?", "retirement meme"],
  66: ["Eseguite l’Ordine 66.", "execute order 66 palpatine"],
  67: ["SIX SEVEN!", "six seven meme"],
  68: ["Bruh. Sessantotto, bruh.", "bruh meme gif"],
  69: ["Nice.", "nice meme noice"],
  70: ["That ’70s Show: il cerchio magico.", "that 70s show circle"],
  71: ["Pikachu sorpreso: 71, davvero?", "surprised pikachu"],
  72: ["72 ore di sonno: hibernation mode.", "sleeping bear gif"],
  73: ["Il numero preferito di Sheldon. Bazinga!", "sheldon cooper 73"],
  74: ["Il ragazzo distratto guarda il 74.", "distracted boyfriend meme"],
  75: ["Nonno scatenato sul 75.", "grandpa dance gif"],
  76: ["76 tromboni in testa alla parata!", "76 trombones"],
  77: ["Jackpot! Doppio sette!", "slot machine jackpot"],
  78: ["78 giri: il vinile della nonna.", "vinyl record spinning"],
  79: ["Au: oro. Goldmember ti chiama.", "gold bars gif"],
  80: ["Il giro del mondo in 80 giorni.", "around the world in 80 days"],
  81: ["Un giorno buio per gli informatici", "dmi 81 meme"],
  82: ["Sheesh. 82, sheesh.", "sheesh meme"],
  83: ["Hello darkness, my old friend... 83.", "hello darkness my old friend"],
  84: ["1984: il Grande Fratello ti guarda.", "big brother is watching you"],
  85: ["Ritorno al futuro: 1985!", "back to the future"],
  86: ["Agente 86: il cono del silenzio.", "get smart cone of silence"],
  87: ["Oh no, ottantasette.", "oh no meme"],
  88: ["88 miglia orarie: Grande Giove!", "delorean 88 mph"],
  89: ["1989: cade il Muro di Berlino.", "berlin wall falls"],
  90: ["La paura! Novanta, la paura.", "jump scare gif"],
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
  const [caption, query] = data[n];
  const src = byNum[n];
  return {
    caption: OFF.has(n) ? "Meme in arrivo…" : caption,
    query,
    src,
    video: !!src && /\.(mp4|webm)(\?|$)/.test(src),
  };
}

// Numeri fuori dal gioco finché non hanno un meme (vedi MEMES-TODO.md): non vengono estratti.
export const OFF = new Set([
  2, 7, 9, 12, 14, 15, 16, 17, 23, 24, 26, 29, 33, 34, 35, 36, 39, 40, 41, 43, 44, 49, 50, 54, 55, 58, 61, 62, 63, 65, 68, 70, 71, 72, 74, 76, 79, 82, 83, 86, 87, 89,
]);
