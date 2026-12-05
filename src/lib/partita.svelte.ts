// Cartelle caricate per la partita, quali giocano e numero massimo di premi: salvati nel browser.
import { leggiFile, scriviFile, type FileCartelle } from './cartelle/formato.ts';
import { scegli, type InGioco } from './cartelle/gioco.ts';
import { calcolaVincite, LIMITI_PREDEFINITI, type Limiti } from './cartelle/vincite.ts';
import { game } from './game.svelte.ts';

const KEY = 'tombola-dmi-partita-v1';

class Partita {
	file = $state.raw<FileCartelle | null>(null); // raw: centinaia di cartelle, non serve reattività profonda
	limiti = $state<Limiti>({ ...LIMITI_PREDEFINITI });
	gioco = $state<InGioco>({ modo: 'tutte' });

	/** cartelle che stanno giocando (solo su queste si cercano le vincite) */
	scelta = $derived(this.file ? scegli(this.file.cartelle, this.gioco) : null);
	stato = $derived(this.scelta ? calcolaVincite(this.scelta.cartelle, game.drawn, this.limiti) : null);

	load() {
		try {
			const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
			if (!d) return;
			if (d.file) this.file = leggiFile(d.file);
			if (d.limiti) this.limiti = { ...LIMITI_PREDEFINITI, ...d.limiti };
			if (d.gioco?.modo) this.gioco = d.gioco;
		} catch {}
	}
	save() {
		try {
			localStorage.setItem(KEY, JSON.stringify({ file: this.file ? scriviFile(this.file) : null, limiti: this.limiti, gioco: this.gioco }));
		} catch {}
	}
	/** Nuovo file: di default giocano tutte le sue cartelle. */
	carica(f: FileCartelle) { this.file = f; this.gioco = { modo: 'tutte' }; this.save(); }
	rimuovi() { this.file = null; this.gioco = { modo: 'tutte' }; this.save(); }
}

export const partita = new Partita();
