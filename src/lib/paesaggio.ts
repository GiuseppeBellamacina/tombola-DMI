import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Paesaggio notturno innevato in 3D (three.js): cielo con stelle e luna, colline, abeti, casette
// con le finestre accese e il fumo dai camini, neve che cade. 
export type Scena = {
	nome: string;
	top: number; mid: number; hor: number; fog: number;
	luna: [number, number, number]; lunaCol: number;
	cam: [number, number, number]; look: [number, number, number];
	aurora: boolean; alone: number; // alone caldo del paese lontano (0 = niente)
	neve: number; // colore della neve ai raggi della luna
};

export const SCENA: Scena = { nome: 'Aurora', top: 0x030818, mid: 0x0a2447, hor: 0x1d5a78, fog: 0x15405f, luna: [-58, 31, -88], lunaCol: 0xe8f1ff, cam: [0, 5.2, 16], look: [0, 4.6, -2], aurora: true, alone: 0.35, neve: 0xe4f0ff };

function glowTexture(stops: [number, string][]) {
	const c = document.createElement('canvas'); c.width = c.height = 128;
	const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	for (const [o, col] of stops) r.addColorStop(o, col);
	g.fillStyle = r; g.fillRect(0, 0, 128, 128);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function lunaTexture() {
	const c = document.createElement('canvas'); c.width = c.height = 256;
	const g = c.getContext('2d')!;
	g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
	let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
	for (let i = 0; i < 26; i++) {
		const a = r() * 6.28, d = Math.sqrt(r()) * 105, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, rr = 6 + r() * 20;
		g.fillStyle = `rgba(190,160,100,${0.1 + r() * 0.16})`; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
	}
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const hgt = (x: number, z: number) => {
	const base = 0.7 * Math.sin(x * 0.11 + z * 0.07) + 0.45 * Math.sin(x * 0.23 - z * 0.13 + 1.7) + 0.22 * Math.sin(x * 0.51 + z * 0.4);
	const rise = Math.max(0, -z - 6) * 0.11;
	const valle = -1.5 * Math.exp(-(x * x) / 120) * Math.exp(-((z + 10) ** 2) / 400);
	const dossi = 2.0 * Math.exp(-((Math.abs(x) - 17) ** 2) / 60) * Math.exp(-((z - 2) ** 2) / 90);
	return base + rise + valle + dossi;
};

export function avvia(host: HTMLElement, fermo: boolean) {
	const cfg = SCENA;
	let seed = 13;
	const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	const between = (a: number, b: number) => a + rnd() * (b - a);

	const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
	renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
	host.appendChild(renderer.domElement);
	const scene = new THREE.Scene();
	scene.fog = new THREE.Fog(cfg.fog, 16, 80);
	const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
	const look = new THREE.Vector3(...cfg.look);

	// cielo
	const uni = { top: { value: new THREE.Color(cfg.top) }, mid: { value: new THREE.Color(cfg.mid) }, hor: { value: new THREE.Color(cfg.hor) }, time: { value: 0 } };
	const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.ShaderMaterial({
		side: THREE.BackSide, depthWrite: false, uniforms: uni,
		vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
		fragmentShader: `uniform vec3 top, mid, hor; varying vec3 vP;
			void main(){ float h = clamp(vP.y, -0.05, 1.0);
				vec3 c = mix(hor, mid, smoothstep(0.0, 0.22, h)); c = mix(c, top, smoothstep(0.18, 0.75, h));
				gl_FragColor = vec4(c, 1.0);
				#include <colorspace_fragment>
			}`
	}));
	scene.add(sky);

	// stelle che brillano
	const NS = 1100, sp = new Float32Array(NS * 3), ss = new Float32Array(NS), sf = new Float32Array(NS);
	for (let i = 0; i < NS; i++) {
		const a = rnd() * 6.283, y = 0.04 + Math.pow(rnd(), 0.7) * 0.96, rr = Math.sqrt(1 - y * y) * 190;
		sp.set([Math.cos(a) * rr, y * 190, Math.sin(a) * rr], i * 3); ss[i] = 1 + rnd() * 2.6; sf[i] = rnd() * 6.28;
	}
	const sg = new THREE.BufferGeometry();
	sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('size', new THREE.BufferAttribute(ss, 1)); sg.setAttribute('fase', new THREE.BufferAttribute(sf, 1));
	const stelle = new THREE.Points(sg, new THREE.ShaderMaterial({
		transparent: true, depthWrite: false, uniforms: { time: uni.time, scala: { value: renderer.getPixelRatio() * 2.2 } },
		vertexShader: 'attribute float size; attribute float fase; uniform float time; uniform float scala; void main(){ gl_PointSize = size * scala * (0.65 + 0.35 * sin(time * 1.6 + fase)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
		fragmentShader: 'void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d); gl_FragColor = vec4(1.0, 0.97, 0.9, a); }'
	}));
	scene.add(stelle);

	// luna con alone
	const luna = new THREE.Mesh(new THREE.CircleGeometry(3.1, 48), new THREE.MeshBasicMaterial({ map: lunaTexture(), color: cfg.lunaCol, fog: false }));
	luna.position.set(...cfg.luna); luna.lookAt(0, 0, 40); scene.add(luna);
	const alone = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture([[0, 'rgba(255,245,215,.55)'], [0.25, 'rgba(255,235,190,.22)'], [1, 'rgba(255,230,180,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
	alone.position.copy(luna.position); alone.scale.setScalar(34); scene.add(alone);

	// luci
	scene.add(new THREE.HemisphereLight(0x86a6ff, 0x1c2b57, 0.9));
	const mlight = new THREE.DirectionalLight(0xbcd0ff, 1.5); mlight.position.copy(luna.position).normalize().multiplyScalar(50); scene.add(mlight);

	// terreno con vertex color: neve piu azzurra nelle conche
	const tg = new THREE.PlaneGeometry(170, 100, 220, 130); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -30);
	const pos = tg.attributes.position, col = new Float32Array(pos.count * 3);
	const cLow = new THREE.Color(0x7f93c4), cHigh = new THREE.Color(cfg.neve), tmp = new THREE.Color();
	for (let i = 0; i < pos.count; i++) {
		const h = hgt(pos.getX(i), pos.getZ(i)); pos.setY(i, h);
		tmp.lerpColors(cLow, cHigh, Math.min(1, Math.max(0, (h + 1.8) / 4.2))); col.set([tmp.r, tmp.g, tmp.b], i * 3);
	}
	tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
	scene.add(new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })));

	// abeti: un solo disegno, istanziato centinaia di volte
	const verdi: THREE.BufferGeometry[] = [], nevi: THREE.BufferGeometry[] = [];
	verdi.push(new THREE.CylinderGeometry(0.16, 0.22, 0.8, 6).translate(0, 0.4, 0));
	for (let i = 0; i < 5; i++) {
		const y0 = 0.55 + i * 0.95, r = 1.3 - i * 0.22, h = 1.55;
		verdi.push(new THREE.ConeGeometry(r, h, 9).translate(0, y0 + h / 2, 0));
		const hs = h * 0.56; nevi.push(new THREE.ConeGeometry(r * 0.56 * 1.09, hs * 1.02, 9).translate(0, y0 + h - hs / 2, 0));
	}
	const gV = mergeGeometries(verdi)!, gN = mergeGeometries(nevi)!;
	const abeti: [number, number, number, number][] = []; // x, z, scala, rot
	const radura = (x: number, z: number) => Math.abs(x) < 10 && z > -19 && z < 0;
	for (let i = 0; i < 14; i++) { const lato = i % 2 ? 1 : -1; abeti.push([lato * between(11, 25), between(-2, 4), between(0.7, 1.2), rnd() * 6.28]); }
	while (abeti.length < 100) { const x = between(-46, 46), z = between(-3, -30); if (!radura(x, z)) abeti.push([x, z, between(0.7, 1.3), rnd() * 6.28]); }
	while (abeti.length < 250) abeti.push([between(-75, 75), between(-30, -66), between(0.9, 1.8), rnd() * 6.28]);
	const mV = new THREE.InstancedMesh(gV, new THREE.MeshStandardMaterial({ color: 0x143d33, roughness: 0.95, flatShading: true }), abeti.length);
	const mN = new THREE.InstancedMesh(gN, new THREE.MeshStandardMaterial({ color: 0xf2f6ff, roughness: 0.8, flatShading: true }), abeti.length);
	const o = new THREE.Object3D();
	// luci di Natale (a spirale) e palline sugli abeti piu vicini
	const rAlbero = (y: number) => { // raggio dell'abete all'altezza y
		let m = 0;
		for (let i = 0; i < 5; i++) { const y0 = 0.55 + i * 0.95, r = 1.3 - i * 0.22, h = 1.55; if (y >= y0 && y <= y0 + h) m = Math.max(m, r * (1 - (y - y0) / h)); }
		return m;
	};
	const COL_LUCI = [0xffd84a, 0xff5a6e, 0x6fd8ff, 0xff9bd0, 0x7fffc0, 0xffffff].map((c) => new THREE.Color(c));
	const COL_PALLINE = [0xe63950, 0xffc23a, 0x3f8cff, 0x2fd3b0, 0xff86c8, 0xf4f4ff].map((c) => new THREE.Color(c));
	const luciP: number[] = [], luciC: number[] = [], luciF: number[] = [];
	const palline: { p: number[]; c: THREE.Color; r: number }[] = [];
	const decora = (x: number, z: number, s: number, sy: number, rot: number) => {
		if (z < -36) return;
		const base = hgt(x, z) - 0.1, cs = Math.cos(rot), sn = Math.sin(rot);
		const mondo = (lx: number, ly: number, lz: number) => [x + lx * s * cs + lz * s * sn, base + ly * s * sy, z - lx * s * sn + lz * s * cs];
		const fase = rnd() * 6.28;
		for (let k = 0; k < 22; k++) {
			const y = 0.9 + (k / 22) * 4.5, R = rAlbero(y) * 1.03; if (R < 0.06) continue;
			const a = y * 5 + fase, c = COL_LUCI[k % COL_LUCI.length];
			luciP.push(...mondo(Math.cos(a) * R, y, Math.sin(a) * R)); luciC.push(c.r, c.g, c.b); luciF.push(rnd() * 6.28);
		}
		for (let k = 0; k < 9; k++) {
			const y = between(0.8, 4.6), R = rAlbero(y); if (R < 0.15) continue;
			const a = rnd() * 6.28;
			palline.push({ p: mondo(Math.cos(a) * R, y, Math.sin(a) * R), c: COL_PALLINE[Math.floor(rnd() * COL_PALLINE.length)], r: between(0.11, 0.17) * s });
		}
	};
	abeti.forEach(([x, z, s, r], i) => {
		const sy = s * between(0.9, 1.2) / s;
		o.position.set(x, hgt(x, z) - 0.1, z); o.scale.set(s, s * sy, s); o.rotation.y = r; o.updateMatrix();
		mV.setMatrixAt(i, o.matrix); mN.setMatrixAt(i, o.matrix);
		decora(x, z, s, sy, r);
	});
	scene.add(mV, mN);
	const pallineMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), palline.length);
	palline.forEach((b, i) => { o.position.set(b.p[0], b.p[1], b.p[2]); o.scale.setScalar(b.r); o.rotation.set(0, 0, 0); o.updateMatrix(); pallineMesh.setMatrixAt(i, o.matrix); pallineMesh.setColorAt(i, b.c); });
	scene.add(pallineMesh);
	const lg = new THREE.BufferGeometry();
	lg.setAttribute('position', new THREE.Float32BufferAttribute(luciP, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(luciC, 3)); lg.setAttribute('fase', new THREE.Float32BufferAttribute(luciF, 1));
	const luci = new THREE.Points(lg, new THREE.ShaderMaterial({
		transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: uni.time, scala: { value: renderer.getPixelRatio() * 1.0 } },
		vertexShader: `attribute vec3 color; attribute float fase; uniform float time; uniform float scala; varying vec3 vC; varying float vB;
			void main(){ vC = color; vB = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(time * 2.2 + fase * 3.0), 2.0);
				vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = 420.0 * scala / -mv.z * (0.55 + 0.45 * vB); gl_Position = projectionMatrix * mv; }`,
		fragmentShader: 'varying vec3 vC; varying float vB; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); a = a * a * 2.4 * vB; gl_FragColor = vec4(vC * a, a); }'
	}));
	scene.add(luci);

	// casette con finestre accese, camino e fumo
	const prisma = (() => {
		const sh = new THREE.Shape(); sh.moveTo(-1.35, 0); sh.lineTo(1.35, 0); sh.lineTo(0, 0.95); sh.closePath();
		const g = new THREE.ExtrudeGeometry(sh, { depth: 2.1, bevelEnabled: false }); g.translate(0, 0, -1.05); return g;
	})();
	const finestre: { m: THREE.MeshBasicMaterial; f: number }[] = [];
	const fumi: { s: THREE.Sprite; base: THREE.Vector3; t: number }[] = [];
	const fumoTex = glowTexture([[0, 'rgba(255,255,255,.9)'], [0.5, 'rgba(235,240,255,.35)'], [1, 'rgba(235,240,255,0)']]);
	const casa = (x: number, z: number, s: number, rot: number, muro: number) => {
		const g = new THREE.Group();
		const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 1.9), new THREE.MeshStandardMaterial({ color: muro, roughness: 0.9 })); body.position.y = 0.675; g.add(body);
		const tetto = new THREE.Mesh(prisma, new THREE.MeshStandardMaterial({ color: 0xeef3ff, roughness: 0.7 })); tetto.position.y = 1.35; tetto.scale.set(1, 1, 1.02); g.add(tetto);
		const gronda = new THREE.Mesh(prisma, new THREE.MeshStandardMaterial({ color: 0x2a3a6e, roughness: 0.9 })); gronda.position.set(0, 1.3, 0); gronda.scale.set(1.0, 0.97, 1.06); g.add(gronda);
		const cam = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.9, 0.34), new THREE.MeshStandardMaterial({ color: 0x5a4a5a })); cam.position.set(0.7, 1.9, -0.3); g.add(cam);
		const cn = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: 0xffffff })); cn.position.set(0.7, 2.38, -0.3); g.add(cn);
		for (const wx of [-0.55, 0.45]) {
			const m = new THREE.MeshBasicMaterial({ color: 0xffbe5c, fog: false }); finestre.push({ m, f: rnd() * 6 });
			const w = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.44), m); w.position.set(wx, 0.8, 0.96); g.add(w);
			const t = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff })); t.position.set(wx, 0.55, 0.965); g.add(t);
		}
		const pt = new THREE.PointLight(0xffa54d, 18, 11, 2); pt.position.set(0, 1.0, 2.6); g.add(pt);
		g.position.set(x, hgt(x, z) - 0.05, z); g.scale.setScalar(s); g.rotation.y = rot; scene.add(g);
		const camPos = new THREE.Vector3(0.7 * s, 2.5 * s, -0.3 * s).applyEuler(new THREE.Euler(0, rot, 0)).add(g.position);
		for (let i = 0; i < 12; i++) {
			const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fumoTex, transparent: true, depthWrite: false, opacity: 0 }));
			scene.add(sp); fumi.push({ s: sp, base: camPos, t: i / 12 });
		}
	};
	casa(-5.2, -8, 1.1, 0.25, 0x6d4a6a); casa(5.4, -11, 0.95, -0.35, 0x4a5f86); casa(0.8, -17, 0.8, 0.1, 0x7b5a4c);
	if (cfg.alone) {
		const a = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture([[0, 'rgba(255,190,90,.9)'], [0.4, 'rgba(255,150,60,.35)'], [1, 'rgba(255,140,50,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, opacity: cfg.alone }));
		a.position.set(-1, hgt(-1, -30) + 1.5, -30); a.scale.set(24, 8, 1); scene.add(a);
	}

	// aurora
	let aurora: THREE.Mesh | null = null;
	if (cfg.aurora) {
		aurora = new THREE.Mesh(new THREE.PlaneGeometry(260, 60, 1, 1), new THREE.ShaderMaterial({
			transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: uni.time },
			vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
			fragmentShader: `uniform float time; varying vec2 vUv;
				void main(){
					float x = vUv.x * 8.0;
					float onda = sin(x + time * 0.35 + sin(x * 2.3 + time * 0.2) * 1.4);
					float raggi = pow(max(0.0, sin(vUv.x * 90.0 + sin(vUv.x * 11.0 + time * 0.6) * 4.0)), 2.0) * 0.5 + 0.5;
					float alt = smoothstep(0.0, 0.25 + 0.1 * onda, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
					vec3 c = mix(vec3(0.1, 1.0, 0.55), vec3(0.75, 0.25, 0.95), smoothstep(0.25, 0.9, vUv.y + 0.15 * onda));
					float a = alt * raggi * (0.45 + 0.4 * sin(x * 0.7 + time * 0.25)) * 0.8;
					gl_FragColor = vec4(c * a, a);
					#include <colorspace_fragment>
				}`
		}));
		aurora.position.set(0, 30, -120); scene.add(aurora);
	}

	// neve che cade (in 3D, quindi ha profondita')
	const NF = 2600, fp = new Float32Array(NF * 3), fv = new Float32Array(NF * 2);
	for (let i = 0; i < NF; i++) { fp.set([between(-45, 45), between(0, 26), between(-45, 16)], i * 3); fv[i * 2] = between(0.6, 1.5); fv[i * 2 + 1] = rnd() * 6.28; }
	const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
	const neve = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.09, map: glowTexture([[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false, sizeAttenuation: true, opacity: 0.9, fog: false }));
	scene.add(neve);

	// camera, resize, animazione
	const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
	const onMove = (e: PointerEvent) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; };
	addEventListener('pointermove', onMove);
	const resize = () => {
		const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight, a = w / h;
		renderer.setSize(w, h); camera.aspect = a; camera.fov = a >= 1.5 ? 42 : 42 + (1.5 - a) * 38; camera.updateProjectionMatrix();
		if (fermo) draw(0);
	};
	const ro = new ResizeObserver(resize); ro.observe(host);

	let last = 0, raf = 0;
	function draw(t: number) {
		const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
		const s = t / 1000; uni.time.value = s;
		ptr.sx += (ptr.x - ptr.sx) * 0.04; ptr.sy += (ptr.y - ptr.sy) * 0.04;
		camera.position.set(cfg.cam[0] + ptr.sx * 1.2 + Math.sin(s * 0.08) * 0.7, cfg.cam[1] - ptr.sy * 0.4 + Math.sin(s * 0.11) * 0.15, cfg.cam[2]);
		camera.lookAt(look);
		if (!fermo) {
			const p = fg.attributes.position as THREE.BufferAttribute;
			for (let i = 0; i < NF; i++) {
				let y = p.getY(i) - fv[i * 2] * dt * 1.6; let x = p.getX(i) + Math.sin(s * 0.7 + fv[i * 2 + 1]) * dt * 0.5;
				if (y < 0) { y = 26; x = between(-45, 45); }
				p.setXYZ(i, x, y, p.getZ(i));
			}
			p.needsUpdate = true;
			for (const f of finestre) f.m.color.setRGB(1, 0.72 + 0.1 * Math.sin(s * 2.1 + f.f), 0.34).multiplyScalar(0.88 + 0.12 * Math.sin(s * 3 + f.f * 2));
			for (const f of fumi) {
				f.t = (f.t + dt / 5) % 1;
				f.s.position.set(f.base.x + f.t * 1.6 + Math.sin(f.t * 5 + f.base.z) * 0.15, f.base.y + f.t * 3.2, f.base.z);
				f.s.scale.setScalar(0.4 + f.t * 1.7); (f.s.material as THREE.SpriteMaterial).opacity = 0.42 * Math.sin(f.t * Math.PI);
			}
		}
		renderer.render(scene, camera);
		if (!fermo) raf = requestAnimationFrame(draw);
	}
	resize();
	if (fermo) { draw(0); for (const f of fumi) { f.s.position.set(f.base.x, f.base.y + 1, f.base.z); } } else raf = requestAnimationFrame(draw);

	return () => {
		cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointermove', onMove);
		renderer.dispose(); renderer.domElement.remove();
	};
}
