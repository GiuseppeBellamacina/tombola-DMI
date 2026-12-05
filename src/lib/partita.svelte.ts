// Cartelle caricate per la partita e numero massimo di premi: salvati nel browser.
import { leggiFile, scriviFile, type FileCartelle } from './cartelle/formato.ts';
import { LIMITI_PREDEFINITI, type Limiti } from './cartelle/vincite.ts';

const KEY = 'tombola-dmi-partita-v1';

class Partita {
	file = $state.raw<FileCartelle | null>(null); // raw: centinaia di cartelle, non serve reattività profonda
	limiti = $state<Limiti>({ ...LIMITI_PREDEFINITI });

	load() {
		try {
			const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
			if (!d) return;
			if (d.file) this.file = leggiFile(d.file);
			if (d.limiti) this.limiti = { ...LIMITI_PREDEFINITI, ...d.limiti };
		} catch {}
	}
	save() {
		try {
			localStorage.setItem(KEY, JSON.stringify({ file: this.file ? scriviFile(this.file) : null, limiti: this.limiti }));
		} catch {}
	}
	carica(f: FileCartelle) { this.file = f; this.save(); }
	rimuovi() { this.file = null; this.save(); }
}

export const partita = new Partita();
