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
	/** vincite con tutti i numeri estratti (vista dell'organizzatore) */
	stato = $derived(this.scelta ? calcolaVincite(this.scelta.cartelle, game.drawn, this.limiti) : null);

	// Le vincite si annunciano solo quando si preme ESTRAI per il numero dopo, così nessuno
	// le vede subito e tutti restano concentrati sulle proprie cartelle. `visto` è il numero
	// di estrazioni di cui le vincite sono già state annunciate.
	visto = $state(0);
	mostra = $state(false);
	private attesa: Promise<void> | null = null;
	private finito: (() => void) | null = null;

	/** vincite estratte ma non ancora annunciate */
	inAttesa = $derived(this.stato ? this.stato.vincite.filter((v) => v.estrazione > this.visto) : []);
	/** vincite e premi già annunciati (quello che si può mostrare sullo schermo di tutti) */
	statoVisto = $derived(this.scelta ? calcolaVincite(this.scelta.cartelle, game.drawn.slice(0, this.visto), this.limiti) : null);

	/** Prima di estrarre: se ci sono vincite da annunciare le mostra e attende «Avanti». */
	avvisa(): Promise<void> {
		if (this.attesa) return this.attesa;
		if (!this.inAttesa.length) {
			this.visto = game.drawn.length;
			return Promise.resolve();
		}
		this.mostra = true;
		return (this.attesa = new Promise<void>((ok) => (this.finito = ok)));
	}
	chiudiAvviso() {
		this.visto = game.drawn.length;
		this.mostra = false;
		this.save();
		this.finito?.();
		this.attesa = this.finito = null;
	}

	load() {
		try {
			const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
			if (!d) return;
			if (d.file) this.file = leggiFile(d.file);
			if (d.limiti) this.limiti = { ...LIMITI_PREDEFINITI, ...d.limiti };
			if (d.gioco?.modo) this.gioco = d.gioco;
			this.visto = Number.isInteger(d.visto) ? Math.min(d.visto, game.drawn.length) : game.drawn.length;
		} catch {}
	}
	save() {
		try {
			localStorage.setItem(KEY, JSON.stringify({ file: this.file ? scriviFile(this.file) : null, limiti: this.limiti, gioco: this.gioco, visto: this.visto }));
		} catch {}
	}
	/** Nuovo file: di default giocano tutte le sue cartelle. */
	carica(f: FileCartelle) { this.file = f; this.gioco = { modo: 'tutte' }; this.visto = game.drawn.length; this.save(); }
	rimuovi() { this.file = null; this.gioco = { modo: 'tutte' }; this.visto = 0; this.mostra = false; this.save(); }
}

export const partita = new Partita();
