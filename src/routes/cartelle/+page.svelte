<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { game } from '#lib/game.svelte.ts';
	import { partita } from '#lib/partita.svelte.ts';
	import { Lavoratore } from '#lib/cartelle/lavoratore.ts';
	import { STAMPA_PREDEFINITA, type OpzioniStampa } from '#lib/cartelle/stampa.ts';
	import { FORMATI } from '#lib/cartelle/impaginazione.ts';
	import { semeCasuale } from '#lib/cartelle/rng.ts';
	import { estendiFile, leggiFile, nuovoFile, scriviFile, type FileCartelle, type Generazione } from '#lib/cartelle/formato.ts';
	import type { Cartella, Statistiche } from '#lib/cartelle/generatore.ts';
	import { PREMI } from '#lib/cartelle/vincite.ts';
	import { intervalli } from '#lib/cartelle/gioco.ts';
	import CartellaVista from '#lib/components/CartellaVista.svelte';

	const MAX_CARTELLE = 3000;
	const MAX_SEME = 4294967295;
	const FASI: Record<string, string> = {
		costruzione: 'Preparo le serie',
		bilanciamento: 'Mescolo i numeri fra le cartelle',
		righe: 'Sistemo le righe',
		pdf: 'Disegno il PDF'
	};
	const NOMI_PREMI: Record<string, string> = { ambo: 'Ambo', terno: 'Terno', quaterna: 'Quaterna', cinquina: 'Cinquina', tombola: 'Tombola' };

	let lav = $state.raw<Lavoratore | null>(null);
	onMount(() => {
		lav = new Lavoratore();
		return () => lav?.chiudi();
	});

	// ---------- creazione ----------
	let modo = $state<'nuove' | 'aggiungi'>('nuove');
	let base = $state.raw<FileCartelle | null>(null); // file a cui aggiungere cartelle
	let erroreBase = $state('');
	let quante = $state(30);
	let semeAuto = $state(true);
	let semeScelto = $state<number | null>(null);
	let intensita = $state(1);
	let stampa = $state<OpzioniStampa>({ ...STAMPA_PREDEFINITA });
	let anteprima = $state('');
	let erroreAnteprima = $state('');
	let lavoro = $state<{ fase: string; frazione: number } | null>(null);
	let errore = $state('');

	interface Esito {
		file: FileCartelle;
		nuove: Cartella[];
		statistiche: Statistiche | null;
		seme: number;
		estesa: boolean;
		json: string; pdfTutte: string; pdfNuove: string | null;
		nome: string;
	}
	let esito = $state.raw<Esito | null>(null);
	let avviso = $state('');

	const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'tombola';
	const urlDi = (dati: BlobPart, tipo: string) => URL.createObjectURL(new Blob([dati], { type: tipo }));

	function erroreStampa(s: OpzioniStampa): string {
		const ok = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
		if (!ok(s.margineMm, 0, 50)) return 'Margine fra 0 e 50 mm';
		if (!ok(s.spazioMm, 0, 50)) return 'Spazio fra le cartelle fra 0 e 50 mm';
		if (s.modo === 'perPagina' && !(Number.isInteger(s.perPagina) && ok(s.perPagina, 1, 60))) return 'Cartelle per pagina: un numero intero fra 1 e 60';
		if (s.modo === 'larghezza' && !ok(s.larghezzaMm, 30, 420)) return 'Larghezza della cartella fra 30 e 420 mm';
		if (s.modo === 'auto' && !ok(s.larghezzaMinMm, 30, 420)) return 'Larghezza minima fra 30 e 420 mm';
		if (!s.titolo.trim()) return 'Scrivi un titolo per le cartelle';
		return '';
	}

	// descrizione dell'impaginazione aggiornata mentre si cambiano i parametri
	let richiestaAnteprima = 0;
	$effect(() => {
		const s = $state.snapshot(stampa);
		const l = lav;
		const err = erroreStampa(s);
		if (err) { erroreAnteprima = err; anteprima = ''; return; }
		if (!l) return;
		const mia = ++richiestaAnteprima;
		const t = setTimeout(async () => {
			try {
				const r = await l.anteprima(s);
				if (mia !== richiestaAnteprima) return;
				anteprima = r.descrizione;
				erroreAnteprima = r.errore ?? '';
			} catch (e) {
				if (mia === richiestaAnteprima) erroreAnteprima = (e as Error).message;
			}
		}, 150);
		return () => clearTimeout(t);
	});

	async function leggiInput(e: Event): Promise<FileCartelle | null> {
		const input = e.currentTarget as HTMLInputElement;
		const f = input.files?.[0];
		input.value = '';
		if (!f) return null;
		return leggiFile(await f.text());
	}

	async function caricaBase(e: Event) {
		erroreBase = '';
		try {
			const f = await leggiInput(e);
			if (f) usaBase(f);
		} catch (err) {
			erroreBase = (err as Error).message;
		}
	}
	function usaBase(f: FileCartelle) {
		base = f;
		stampa.titolo = f.titolo;
		erroreBase = '';
	}

	function liberaEsito() {
		if (!esito) return;
		for (const u of [esito.json, esito.pdfTutte, esito.pdfNuove]) if (u) URL.revokeObjectURL(u);
		esito = null;
	}

	const occupato = $derived(lavoro !== null);

	async function genera() {
		errore = '';
		avviso = '';
		if (!lav) return;
		const esistenti = modo === 'aggiungi' ? base?.cartelle : [];
		if (!esistenti) { errore = 'Carica prima il file JSON delle cartelle già create.'; return; }
		const n = Number(quante);
		if (!Number.isInteger(n) || n < 1 || n > MAX_CARTELLE) { errore = `Numero di cartelle: un intero fra 1 e ${MAX_CARTELLE}.`; return; }
		if (esistenti.length + n > MAX_CARTELLE) { errore = `Al massimo ${MAX_CARTELLE} cartelle in tutto.`; return; }
		if (!semeAuto && !(Number.isInteger(semeScelto) && semeScelto! >= 0 && semeScelto! <= MAX_SEME)) { errore = `Il seme è un numero intero fra 0 e ${MAX_SEME}.`; return; }
		const errS = erroreStampa(stampa);
		if (errS) { errore = errS; return; }

		const seme = semeAuto ? semeCasuale() : semeScelto!;
		const opzStampa = $state.snapshot(stampa);
		lavoro = { fase: 'costruzione', frazione: 0 };
		liberaEsito();
		try {
			const r = await lav.genera({ n, seme, intensita, esistenti, stampa: opzStampa }, (fase, frazione) => (lavoro = { fase, frazione }));
			const gen: Generazione = {
				seme, da: r.nuove[0].cartella, a: r.nuove[r.nuove.length - 1].cartella, cartelle: r.nuove.length,
				intensita, data: new Date().toISOString(), origine: 'web'
			};
			const estesa = modo === 'aggiungi' && !!base;
			const file = estesa ? estendiFile({ ...base!, titolo: opzStampa.titolo }, gen, r.nuove) : nuovoFile(opzStampa.titolo, gen, r.nuove);
			esito = {
				file, nuove: r.nuove, statistiche: r.statistiche, seme, estesa,
				json: urlDi(scriviFile(file), 'application/json'),
				pdfTutte: urlDi(r.pdfTutte as BlobPart, 'application/pdf'),
				pdfNuove: r.pdfNuove ? urlDi(r.pdfNuove as BlobPart, 'application/pdf') : null,
				nome: 'cartelle_' + slug(opzStampa.titolo)
			};
			semeScelto = seme;
		} catch (e) {
			errore = (e as Error).message;
		} finally {
			lavoro = null;
		}
	}

	/** Solo il PDF di cartelle già esistenti (con i parametri di stampa attuali). */
	async function ristampa(f: FileCartelle) {
		errore = '';
		const errS = erroreStampa(stampa);
		if (errS) { errore = errS; return; }
		if (!lav) return;
		lavoro = { fase: 'pdf', frazione: 0 };
		try {
			const r = await lav.stampa({ cartelle: f.cartelle, seme: f.seme ?? 0, stampa: { ...$state.snapshot(stampa), titolo: f.titolo } }, (fase, frazione) => (lavoro = { fase, frazione }));
			const url = urlDi(r.pdfTutte as BlobPart, 'application/pdf');
			const a = Object.assign(document.createElement('a'), { href: url, download: `cartelle_${slug(f.titolo)}.pdf` });
			a.click();
			setTimeout(() => URL.revokeObjectURL(url), 60_000);
		} catch (e) {
			errore = (e as Error).message;
		} finally {
			lavoro = null;
		}
	}

	function scaricaJson(f: FileCartelle) {
		const url = urlDi(scriviFile(f), 'application/json');
		Object.assign(document.createElement('a'), { href: url, download: `cartelle_${slug(f.titolo)}.json` }).click();
		setTimeout(() => URL.revokeObjectURL(url), 60_000);
	}

	function usaPerPartita(f: FileCartelle) {
		partita.carica(f);
		avviso = `${f.cartelle.length} cartelle pronte per la partita: il sito segnalerà le vincite durante l'estrazione.`;
	}

	const isto = $derived(esito?.statistiche ? Object.entries(esito.statistiche.istogramma).map(([k, v]) => [Number(k), v]).sort((a, b) => a[0] - b[0]) : []);

	// ---------- partita ----------
	let errorePartita = $state('');
	async function caricaPartita(e: Event) {
		errorePartita = '';
		try {
			const f = await leggiInput(e);
			if (f) partita.carica(f);
		} catch (err) {
			errorePartita = (err as Error).message;
		}
	}
	let confermaRimuovi = $state(false);

	const estratti = $derived(new Set(game.drawn));
	const stato = $derived(partita.stato);
	const scelta = $derived(partita.scelta);
	const inGioco = $derived(new Set(scelta?.cartelle.map((c) => c.cartella)));

	// campi per scegliere le cartelle in gioco (si ricordano anche cambiando modo)
	let primeN = $state<number | null>(null);
	let elenco = $state('');
	// riempie i campi con quanto salvato (solo se diverso: non disturba mentre si scrive)
	$effect(() => {
		const g = partita.gioco;
		if (g.modo === 'prime' && g.quante !== (primeN ?? 0)) primeN = g.quante || null;
		if (g.modo === 'elenco' && g.testo !== elenco) elenco = g.testo;
	});
	function impostaGioco(modo: 'tutte' | 'prime' | 'elenco', cambio = false) {
		const n = partita.file?.cartelle.length ?? 0;
		if (cambio && modo === 'prime' && !primeN) primeN = n;
		if (cambio && modo === 'elenco' && !elenco.trim()) elenco = n ? `1-${n}` : '';
		if (modo === 'tutte') partita.gioco = { modo };
		else if (modo === 'prime') partita.gioco = { modo, quante: Number.isFinite(primeN) ? Number(primeN) : 0 };
		else partita.gioco = { modo, testo: elenco };
		partita.save();
	}
	const intervallo = (f: FileCartelle) => {
		const nums = f.cartelle.map((c) => c.cartella);
		return `${Math.min(...nums)}–${Math.max(...nums)}`;
	};
	const numSerie = (f: FileCartelle) => new Set(f.cartelle.map((c) => c.serie)).size;

	let cerca = $state<number | null>(null);
	const trovata = $derived(partita.file && cerca ? partita.file.cartelle.find((c) => c.cartella === cerca) ?? null : null);
</script>

<svelte:head><title>Cartelle · Tombola DMI</title></svelte:head>

<main>
	<h1>Cartelle</h1>
	<p class="lead">Crea le cartelle da stampare, aggiungine altre in un secondo momento e caricale per la partita: il sito ti dirà chi ha vinto.</p>

	<!-- ===================== CREAZIONE ===================== -->
	<section class="panel" aria-labelledby="t-crea">
		<h2 id="t-crea">Crea cartelle</h2>

		<div class="tabs" role="radiogroup" aria-label="Cosa vuoi fare">
			<label class:on={modo === 'nuove'}><input type="radio" bind:group={modo} value="nuove" disabled={occupato} /> Nuovo gruppo di cartelle</label>
			<label class:on={modo === 'aggiungi'}><input type="radio" bind:group={modo} value="aggiungi" disabled={occupato} /> Aggiungi a cartelle già create</label>
		</div>

		{#if modo === 'aggiungi'}
			<div class="box">
				{#if base}
					<p><b>{base.titolo}</b>: {base.cartelle.length} cartelle (n. {intervallo(base)}, {numSerie(base)} serie){#if base.seme !== null}, seme {base.seme}{/if}.
						Le nuove continueranno la numerazione e saranno il più diverse possibile da queste.</p>
				{:else}
					<p>Carica il file JSON scaricato quando hai creato le cartelle: le nuove saranno diverse anche da quelle.</p>
				{/if}
				<div class="row">
					<label class="btn file">{base ? 'Cambia file…' : 'Carica JSON…'}<input type="file" accept=".json,application/json" onchange={caricaBase} disabled={occupato} /></label>
					{#if partita.file && partita.file !== base}<button class="btn" onclick={() => usaBase(partita.file!)} disabled={occupato}>Usa quelle della partita ({partita.file.cartelle.length})</button>{/if}
					{#if base}<button class="btn ghost" onclick={() => ristampa(base!)} disabled={occupato}>Solo PDF di queste</button>{/if}
				</div>
				{#if erroreBase}<p class="err">{erroreBase}</p>{/if}
			</div>
		{/if}

		<div class="cols">
			<fieldset>
				<legend>Cartelle</legend>
				<label class="field">
					<span>{modo === 'aggiungi' ? 'Cartelle da aggiungere' : 'Quante cartelle'}</span>
					<input type="number" min="1" max={MAX_CARTELLE} step="1" bind:value={quante} disabled={occupato} />
					<small>Si creano a serie di 6 (una serie contiene tutti i numeri da 1 a 90).</small>
				</label>
				<div class="field">
					<span>Seme (per rigenerare le stesse cartelle)</span>
					<div class="row tight">
						<label class="check"><input type="checkbox" bind:checked={semeAuto} disabled={occupato} /> Casuale</label>
						<input type="number" min="0" max={MAX_SEME} step="1" bind:value={semeScelto} disabled={semeAuto || occupato} placeholder={semeAuto ? 'scelto al momento' : 'es. 2024'} aria-label="Seme" />
					</div>
					<small>Viene salvato nel JSON. Con lo stesso seme e gli stessi parametri si ottengono le stesse cartelle.</small>
				</div>
				<label class="field">
					<span>Cura nel mescolare</span>
					<select bind:value={intensita} disabled={occupato}>
						<option value={0.5}>Veloce</option>
						<option value={1}>Normale</option>
						<option value={2}>Accurata (più lenta)</option>
					</select>
				</label>
				<label class="field">
					<span>Titolo sulle cartelle</span>
					<input type="text" maxlength="30" bind:value={stampa.titolo} disabled={occupato} />
				</label>
			</fieldset>

			<fieldset>
				<legend>Stampa</legend>
				<label class="field">
					<span>Formato pagina</span>
					<select bind:value={stampa.formato} disabled={occupato}>
						{#each Object.keys(FORMATI) as f}<option value={f}>{f === 'LETTER' ? 'Letter' : f}</option>{/each}
					</select>
				</label>
				<label class="field">
					<span>Dimensione cartelle</span>
					<select bind:value={stampa.modo} disabled={occupato}>
						<option value="auto">Più cartelle possibili per pagina</option>
						<option value="perPagina">Numero di cartelle per pagina</option>
						<option value="larghezza">Larghezza fissa</option>
					</select>
				</label>
				{#if stampa.modo === 'auto'}
					<label class="field"><span>Larghezza minima di una cartella (mm)</span><input type="number" min="30" max="420" bind:value={stampa.larghezzaMinMm} disabled={occupato} /></label>
				{:else if stampa.modo === 'perPagina'}
					<label class="field"><span>Cartelle per pagina</span><input type="number" min="1" max="60" step="1" bind:value={stampa.perPagina} disabled={occupato} /></label>
				{:else}
					<label class="field"><span>Larghezza di una cartella (mm)</span><input type="number" min="30" max="420" bind:value={stampa.larghezzaMm} disabled={occupato} /></label>
				{/if}
				<div class="row two">
					<label class="field"><span>Margine (mm)</span><input type="number" min="0" max="50" step="0.5" bind:value={stampa.margineMm} disabled={occupato} /></label>
					<label class="field"><span>Spazio fra cartelle (mm)</span><input type="number" min="0" max="50" step="0.5" bind:value={stampa.spazioMm} disabled={occupato} /></label>
				</div>
				<p class="preview" class:err={!!erroreAnteprima}>{erroreAnteprima || anteprima || '…'}</p>
			</fieldset>
		</div>

		<div class="actions">
			<button class="go" onclick={genera} disabled={occupato || !lav || (modo === 'aggiungi' && !base)}>
				{modo === 'aggiungi' ? 'AGGIUNGI CARTELLE' : 'CREA CARTELLE'}
			</button>
		</div>

		{#if lavoro}
			<div class="progress" role="status">
				<span>{FASI[lavoro.fase] ?? lavoro.fase}…</span>
				<div class="bar"><div style="width:{Math.round(lavoro.frazione * 100)}%"></div></div>
			</div>
		{/if}
		{#if errore}<p class="err" role="alert">{errore}</p>{/if}

		{#if esito}
			<div class="result">
				<h3>{esito.estesa ? `Aggiunte ${esito.nuove.length} cartelle` : `Create ${esito.nuove.length} cartelle`} <small>(n. {esito.nuove[0].cartella}–{esito.nuove[esito.nuove.length - 1].cartella}, seme {esito.seme})</small></h3>
				{#if esito.estesa}<p>In tutto ora sono {esito.file.cartelle.length} cartelle. Il JSON contiene tutte le cartelle e lo storico dei semi.</p>{/if}
				<div class="row downloads">
					<a class="btn primary" href={esito.json} download="{esito.nome}.json">⬇ JSON {esito.estesa ? '(tutte)' : ''}</a>
					<a class="btn primary" href={esito.pdfTutte} download="{esito.nome}.pdf">⬇ PDF {esito.estesa ? 'vecchie + nuove' : ''}</a>
					{#if esito.pdfNuove}<a class="btn primary" href={esito.pdfNuove} download="{esito.nome}_{esito.nuove[0].cartella}-{esito.nuove[esito.nuove.length - 1].cartella}.pdf">⬇ PDF solo nuove</a>{/if}
					<button class="btn" onclick={() => usaPerPartita(esito!.file)}>🎯 Usa per la partita</button>
				</div>
				{#if avviso}<p class="ok">{avviso}</p>{/if}
				<p class="hint">Conserva il JSON: serve per caricare le cartelle nella partita e per aggiungerne altre in futuro.</p>
				{#if esito.statistiche && esito.statistiche.coppie}
					{@const s = esito.statistiche}
					<details>
						<summary>Quanto sono diverse fra loro</summary>
						<ul class="stats">
							<li>Coppie di cartelle confrontate (di serie diverse): <b>{s.coppie.toLocaleString('it')}</b></li>
							<li>Numeri in comune fra due cartelle: in media <b>{s.mediaComuni.toFixed(2)}</b>, al massimo <b>{s.maxComuni}</b></li>
							<li>Numeri in comune sulla stessa riga: al massimo <b>{s.maxComuniRiga}</b> · terni ripetuti: <b>{s.righeConTerno}</b></li>
						</ul>
						<div class="isto">
							{#each isto as [k, v]}<span><b>{k}</b> in comune: {v.toLocaleString('it')}</span>{/each}
						</div>
					</details>
				{/if}
			</div>
		{/if}
	</section>

	<!-- ===================== PARTITA ===================== -->
	<section class="panel" aria-labelledby="t-partita">
		<h2 id="t-partita">Partita</h2>
		{#if partita.file}
			{@const f = partita.file}
			<div class="box">
				<p><b>{f.titolo}</b>: {f.cartelle.length} cartelle in gioco (n. {intervallo(f)}, {numSerie(f)} serie){#if f.seme !== null}, seme {f.seme}{/if}.</p>
				<div class="row">
					<label class="btn file">Sostituisci…<input type="file" accept=".json,application/json" onchange={caricaPartita} /></label>
					<button class="btn ghost" onclick={() => scaricaJson(f)}>⬇ JSON</button>
					<button class="btn ghost" onclick={() => ristampa(f)} disabled={occupato}>⬇ PDF</button>
					{#if confermaRimuovi}
						<button class="btn danger" onclick={() => { partita.rimuovi(); confermaRimuovi = false; }}>Sicuro? Togli</button>
						<button class="btn ghost" onclick={() => (confermaRimuovi = false)}>Annulla</button>
					{:else}
						<button class="btn ghost" onclick={() => (confermaRimuovi = true)}>Togli cartelle</button>
					{/if}
				</div>
			</div>
		{:else}
			<div class="box">
				<p>Carica il JSON delle cartelle vendute: durante l'estrazione il sito avviserà quando qualcuno fa ambo, terno, quaterna, cinquina o tombola.</p>
				<label class="btn primary file">Carica JSON…<input type="file" accept=".json,application/json" onchange={caricaPartita} /></label>
			</div>
		{/if}
		{#if errorePartita}<p class="err">{errorePartita}</p>{/if}

		{#if partita.file && scelta}
			{@const g = partita.gioco}
			<fieldset class="limits">
				<legend>Cartelle in gioco</legend>
				<div class="tabs small" role="radiogroup" aria-label="Cartelle in gioco">
					<label class:on={g.modo === 'tutte'}><input type="radio" name="gioco" checked={g.modo === 'tutte'} onchange={() => impostaGioco('tutte')} /> Tutte ({partita.file.cartelle.length})</label>
					<label class:on={g.modo === 'prime'}><input type="radio" name="gioco" checked={g.modo === 'prime'} onchange={() => impostaGioco('prime', true)} /> Le prime…</label>
					<label class:on={g.modo === 'elenco'}><input type="radio" name="gioco" checked={g.modo === 'elenco'} onchange={() => impostaGioco('elenco', true)} /> Solo alcune…</label>
				</div>
				{#if g.modo === 'prime'}
					<label class="field inline"><span>Giocano le prime</span><input type="number" min="1" max={partita.file.cartelle.length} step="1" value={primeN} oninput={(e) => { const v = e.currentTarget.valueAsNumber; primeN = Number.isFinite(v) ? v : null; impostaGioco('prime'); }} /><span>cartelle</span></label>
				{:else if g.modo === 'elenco'}
					<label class="field"><span>Numeri delle cartelle in gioco</span><input type="text" value={elenco} oninput={(e) => { elenco = e.currentTarget.value; impostaGioco('elenco'); }} placeholder="es. 1-50, 61-80, 95" /></label>
				{/if}
				{#if scelta.errore}
					<p class="err">{scelta.errore}{g.modo !== 'tutte' && scelta.cartelle === partita.file.cartelle ? ' — per ora giocano tutte' : ''}</p>
				{:else}
					<p class="preview">In gioco {scelta.cartelle.length} cartelle su {partita.file.cartelle.length}: n. {intervalli([...inGioco])}</p>
				{/if}
				{#if scelta.mancanti.length}<p class="hint">Nel file non ci sono le cartelle {intervalli(scelta.mancanti)}: ignorate.</p>{/if}
				<small>Le vincite si cercano solo fra queste: le cartelle stampate ma non vendute non vengono segnalate e non tolgono premi.</small>
			</fieldset>
		{/if}

		<fieldset class="limits" onchange={() => partita.save()}>
			<legend>Premi in palio</legend>
			<div class="premi">
				{#each PREMI as p}
					<label class="field"><span>{NOMI_PREMI[p]}</span><input type="number" min="0" max="99" step="1" bind:value={partita.limiti[p]} /></label>
				{/each}
			</div>
			<label class="check"><input type="checkbox" bind:checked={partita.limiti.unaPerCartella} /> Una cartella può vincere ogni premio una volta sola</label>
			<small>Quanti premi di ogni tipo assegnare (0 = non in palio). Se più cartelle vincono con lo stesso numero, vincono tutte.</small>
		</fieldset>

		{#if stato}
			<div class="status">
				<p>Numeri estratti finora: <b>{game.drawn.length}</b> · cartelle in gioco: <b>{scelta?.cartelle.length}</b>. <a href={resolve('/')}>Vai all'estrazione →</a></p>
				<div class="chips">
					{#each PREMI as p}
						{#if partita.limiti[p] > 0}
							<span class="chip" class:done={stato.assegnati[p] >= partita.limiti[p]}>{NOMI_PREMI[p]} {stato.assegnati[p]}/{partita.limiti[p]}</span>
						{/if}
					{/each}
				</div>
				{#if stato.vincite.length}
					<ol class="wins">
						{#each stato.vincite as v}
							<li><b>{NOMI_PREMI[v.premio]}</b>{v.exAequo ? ' (ex aequo)' : ''}: cartella <button class="link" onclick={() => (cerca = v.cartella)}>{v.cartella}</button> (serie {v.serie}){v.riga !== null ? `, riga ${v.riga + 1}` : ''}, col {v.estrazione}º numero estratto ({v.numero})</li>
						{/each}
					</ol>
				{:else}
					<p class="hint">Ancora nessuna vincita.</p>
				{/if}
			</div>

			<div class="lookup">
				<label class="field inline"><span>Controlla una cartella</span><input type="number" min="1" bind:value={cerca} placeholder="n." /></label>
				{#if trovata}
					{@const w = stato.vincite.findLast((v) => v.cartella === trovata.cartella && v.riga !== null)}
					{#if !inGioco.has(trovata.cartella)}<p class="err">La cartella {trovata.cartella} non è in gioco: le sue vincite non contano.</p>{/if}
					{@const vintiQui = stato.vincite.filter((v) => v.cartella === trovata.cartella)}
					{#if vintiQui.length}<p class="ok">Ha vinto: {vintiQui.map((v) => NOMI_PREMI[v.premio]).join(', ')}</p>{/if}
					<CartellaVista cartella={trovata} {estratti} riga={w?.riga ?? null} />
				{:else if cerca}
					<p class="hint">Nessuna cartella con questo numero.</p>
				{/if}
			</div>
		{/if}
	</section>
</main>

<style>
	main { position: relative; z-index: 1; max-width: 1100px; margin: 0 auto; padding: 84px clamp(22px, 4vw, 48px) 60px; }
	h1 {
		margin: 0; text-align: center; font-family: var(--display); font-weight: 400; font-size: clamp(2.2rem, 6vw, 3.6rem); color: #fff;
		-webkit-text-stroke: 4px var(--gold); paint-order: stroke fill; text-shadow: 2px 2px 0 #7a0f22, 4px 4px 0 #6b0d1f, 0 0 24px rgb(255 220 120 / .5);
	}
	.lead { text-align: center; margin: 8px auto 26px; max-width: 640px; opacity: .9; }
	.panel { margin-bottom: 26px; padding: clamp(16px, 3vw, 28px); border-radius: 26px; background: linear-gradient(180deg, rgb(255 255 255 / .12), rgb(255 255 255 / .05)); border: 2px solid rgb(247 185 40 / .6); box-shadow: 0 10px 30px rgb(0 0 0 / .35); backdrop-filter: blur(4px); }
	h2 { margin: 0 0 14px; font-family: var(--display); font-weight: 400; font-size: 1.7rem; color: var(--gold); letter-spacing: .02em; }
	h3 { margin: 0 0 6px; font-size: 1.25rem; }
	h3 small { font-weight: 600; opacity: .8; font-size: .9rem; }
	p { margin: 0 0 10px; }

	.tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
	.tabs label { padding: 8px 16px; border-radius: 999px; border: 2px solid rgb(247 185 40 / .5); cursor: pointer; background: rgb(10 3 35 / .35); }
	.tabs label.on { background: var(--gold); color: #3a1d00; border-color: var(--gold); }
	.tabs.small { margin-bottom: 4px; }
	.tabs.small label { padding: 5px 14px; font-size: .92rem; }
	.tabs input { position: absolute; opacity: 0; pointer-events: none; }
	.tabs label:has(input:focus-visible) { outline: 3px solid #fff; outline-offset: 2px; }

	.box { padding: 14px 16px; border-radius: 16px; background: rgb(10 3 35 / .45); margin-bottom: 16px; }
	.cols { display: grid; gap: 16px; }
	@media (min-width: 820px) { .cols { grid-template-columns: 1fr 1fr; } }
	fieldset { margin: 0; padding: 12px 16px 16px; border: 2px solid rgb(255 255 255 / .18); border-radius: 16px; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
	legend { padding: 0 8px; font-weight: 800; color: var(--gold); }
	.field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
	.field > span { font-weight: 700; font-size: .95rem; }
	.field.inline { flex-direction: row; align-items: center; gap: 10px; flex-wrap: wrap; }
	.field.inline input { width: 110px; }
	small { opacity: .75; font-weight: 500; font-size: .82rem; }
	input[type='number'], input[type='text'], select {
		font: inherit; font-weight: 700; color: #fff; background: rgb(10 3 35 / .55); border: 2px solid rgb(247 185 40 / .45); border-radius: 10px; padding: 7px 10px; min-width: 0;
	}
	select option { color: #000; }
	input:disabled, select:disabled { opacity: .55; }
	.check { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
	.check input { width: 18px; height: 18px; accent-color: var(--gold); }
	.row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
	.row.tight input[type='number'] { flex: 1; }
	.row.two > .field { flex: 1 1 140px; }
	.preview { margin: 0; padding: 8px 12px; border-radius: 10px; background: rgb(247 185 40 / .15); font-weight: 700; }

	.btn {
		display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 999px; font-weight: 800; text-decoration: none; color: #fff;
		background: rgb(255 255 255 / .12); border: 2px solid rgb(247 185 40 / .6); cursor: pointer;
	}
	.btn:hover:not(:disabled) { background: rgb(255 255 255 / .2); }
	.btn:disabled { opacity: .45; cursor: default; }
	.btn.primary { background: linear-gradient(180deg, #ffe27a, var(--gold) 55%, #e39a10); color: #3a1d00; border-color: transparent; }
	.btn.primary:hover { filter: brightness(1.08); }
	.btn.ghost { border-color: rgb(255 255 255 / .3); }
	.btn.danger { background: #c61d37; border-color: #ff8a9a; }
	.btn.file { position: relative; overflow: hidden; }
	.btn.file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
	.btn.file:has(input:focus-visible) { outline: 3px solid #fff; outline-offset: 2px; }

	.actions { display: flex; justify-content: center; margin-top: 20px; }
	.go {
		font-family: var(--display); font-size: 1.4rem; letter-spacing: .04em; color: #3a1d00; border: 0; border-radius: 999px; padding: 12px 40px;
		background: linear-gradient(180deg, #ffe27a, var(--gold) 55%, #e39a10); box-shadow: 0 6px 0 var(--gold-d), 0 10px 24px rgb(0 0 0 / .4); transition: transform .12s, box-shadow .12s, filter .15s;
	}
	.go:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.08); }
	.go:active:not(:disabled) { transform: translateY(5px); box-shadow: 0 1px 0 var(--gold-d); }
	.go:disabled { filter: grayscale(.6) brightness(.8); cursor: default; }

	.progress { margin-top: 18px; display: grid; gap: 6px; }
	.bar { height: 12px; border-radius: 999px; background: rgb(10 3 35 / .55); overflow: hidden; border: 1px solid rgb(247 185 40 / .5); }
	.bar div { height: 100%; background: linear-gradient(90deg, #ffe27a, var(--gold)); transition: width .2s; }
	.err { color: #ffb4bf; font-weight: 800; }
	.ok { color: #b9f5d8; font-weight: 800; }
	.hint { opacity: .8; font-weight: 500; }

	.result { margin-top: 20px; padding: 16px; border-radius: 16px; background: rgb(31 158 134 / .2); border: 2px solid rgb(31 158 134 / .6); }
	.downloads { margin: 12px 0; }
	details { margin-top: 6px; }
	summary { cursor: pointer; font-weight: 800; }
	.stats { margin: 8px 0; padding-left: 20px; font-weight: 500; }
	.isto { display: flex; flex-wrap: wrap; gap: 6px; }
	.isto span { padding: 2px 10px; border-radius: 999px; background: rgb(10 3 35 / .45); font-size: .85rem; font-weight: 500; }

	.limits { margin-bottom: 16px; }
	.premi { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px; }
	.status { margin-bottom: 16px; }
	.status a, .link { color: #ffd84a; }
	.link { background: none; border: 0; padding: 0; font-weight: 800; text-decoration: underline; }
	.chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0 10px; }
	.chip { padding: 4px 12px; border-radius: 999px; background: rgb(10 3 35 / .5); border: 2px solid rgb(247 185 40 / .5); font-weight: 800; }
	.chip.done { background: var(--gold); color: #3a1d00; }
	.wins { margin: 0; padding-left: 22px; display: grid; gap: 4px; font-weight: 500; }
	.lookup { display: grid; gap: 12px; justify-items: start; }
</style>
