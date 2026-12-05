/// <reference lib="webworker" />
// Generazione e PDF in un worker, così la pagina resta reattiva.
import { generaCartelle, type Cartella, type Statistiche } from './generatore.ts';
import { creaPdf, descriviImpaginazione, scegliImpaginazione, type OpzioniStampa } from './stampa.ts';

export type Richiesta =
	| { tipo: 'anteprima'; id: number; stampa: OpzioniStampa }
	| { tipo: 'genera'; id: number; n: number; seme: number; intensita: number; esistenti: Cartella[]; stampa: OpzioniStampa }
	| { tipo: 'stampa'; id: number; cartelle: Cartella[]; seme: number; stampa: OpzioniStampa };

export type Risposta =
	| { tipo: 'anteprima'; id: number; descrizione: string; errore?: string }
	| { tipo: 'progresso'; id: number; fase: string; frazione: number }
	| { tipo: 'fatto'; id: number; nuove: Cartella[]; statistiche: Statistiche | null; pdfTutte: Uint8Array; pdfNuove: Uint8Array | null }
	| { tipo: 'errore'; id: number; messaggio: string };

const post = (r: Risposta, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(r, transfer);

self.onmessage = async (e: MessageEvent<Richiesta>) => {
	const r = e.data;
	const progresso = (fase: string) => (frazione: number) => post({ tipo: 'progresso', id: r.id, fase, frazione });
	try {
		if (r.tipo === 'anteprima') {
			const imp = scegliImpaginazione(r.stampa);
			post({ tipo: 'anteprima', id: r.id, descrizione: descriviImpaginazione(imp, r.stampa.formato) });
			return;
		}
		if (r.tipo === 'stampa') {
			const pdf = await creaPdf(r.cartelle, r.stampa, r.seme, progresso('pdf'));
			post({ tipo: 'fatto', id: r.id, nuove: [], statistiche: null, pdfTutte: pdf, pdfNuove: null }, [pdf.buffer]);
			return;
		}
		const { nuove, statistiche } = generaCartelle({
			n: r.n, seme: r.seme, intensita: r.intensita, esistenti: r.esistenti,
			progresso: (fase, frazione) => post({ tipo: 'progresso', id: r.id, fase, frazione })
		});
		const estendo = r.esistenti.length > 0;
		const pdf = progresso('pdf');
		const pdfTutte = await creaPdf([...r.esistenti, ...nuove], r.stampa, r.seme, (f) => pdf(estendo ? f * 0.7 : f));
		const pdfNuove = estendo ? await creaPdf(nuove, r.stampa, r.seme + 1, (f) => pdf(0.7 + f * 0.3)) : null;
		post({ tipo: 'fatto', id: r.id, nuove, statistiche, pdfTutte, pdfNuove }, [pdfTutte.buffer, ...(pdfNuove ? [pdfNuove.buffer] : [])]);
	} catch (err) {
		const messaggio = err instanceof Error ? err.message : String(err);
		if (r.tipo === 'anteprima') post({ tipo: 'anteprima', id: r.id, descrizione: '', errore: messaggio });
		else post({ tipo: 'errore', id: r.id, messaggio });
	}
};
