// Lato pagina del worker: una richiesta alla volta per tipo, con risposta come Promise.
import type { Richiesta, Risposta } from './worker.ts';

type Fatto = Extract<Risposta, { tipo: 'fatto' }>;
type SenzaId<T> = T extends unknown ? Omit<T, 'id'> : never;

export class Lavoratore {
	private w: Worker;
	private id = 0;
	private attese = new Map<number, { ok: (r: Risposta) => void; ko: (e: Error) => void; progresso?: (fase: string, f: number) => void }>();

	constructor() {
		this.w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
		this.w.onmessage = (e: MessageEvent<Risposta>) => {
			const r = e.data, a = this.attese.get(r.id);
			if (!a) return;
			if (r.tipo === 'progresso') return a.progresso?.(r.fase, r.frazione);
			this.attese.delete(r.id);
			if (r.tipo === 'errore') a.ko(new Error(r.messaggio));
			else a.ok(r);
		};
		this.w.onerror = (e) => {
			for (const a of this.attese.values()) a.ko(new Error(e.message || 'errore nel worker'));
			this.attese.clear();
		};
	}

	private invia<T extends Risposta>(r: SenzaId<Richiesta>, progresso?: (fase: string, f: number) => void): Promise<T> {
		const id = ++this.id;
		return new Promise((ok, ko) => {
			this.attese.set(id, { ok: ok as (r: Risposta) => void, ko, progresso });
			this.w.postMessage({ ...r, id });
		});
	}

	anteprima(stampa: Extract<Richiesta, { tipo: 'anteprima' }>['stampa']) {
		return this.invia<Extract<Risposta, { tipo: 'anteprima' }>>({ tipo: 'anteprima', stampa });
	}
	genera(r: Omit<Extract<Richiesta, { tipo: 'genera' }>, 'id' | 'tipo'>, progresso: (fase: string, f: number) => void) {
		return this.invia<Fatto>({ tipo: 'genera', ...r }, progresso);
	}
	stampa(r: Omit<Extract<Richiesta, { tipo: 'stampa' }>, 'id' | 'tipo'>, progresso: (fase: string, f: number) => void) {
		return this.invia<Fatto>({ tipo: 'stampa', ...r }, progresso);
	}
	chiudi() { this.w.terminate(); }
}
