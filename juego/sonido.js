/* Megachoque · mezcla: volúmenes, límites de voces, música por capas y lo que suena en cada suceso. Todo se sintetiza con Web Audio (sin archivos):
   banco.js calcula los sonidos, partitura.js la música, y sonora.js cuenta quién pega, a quién y dónde. Si algo falla, el juego sigue en silencio. */
import { LS } from '../base/config.js';
import { COMUN, LUCHA, LUGARES, tira, fondo, puede } from './banco.js';
import { capa, LARGO, IDS } from './partitura.js';

/* Volúmenes aparte para música y efectos (0 a 1), guardados en este equipo */
const VOLS = (() => { try { return { musica: 1, efectos: 1, ...JSON.parse(localStorage.getItem(LS + 'vol') || '{}') }; } catch (e) { return { musica: 1, efectos: 1 }; } })();
export const volumen = q => VOLS[q];
let ctx = null, mudo = localStorage.getItem(LS + 'mudo') === '1', saleE = null, saleM = null, fin = null, oculto = false; const listosM = [];
const nivela = () => { if (saleM) saleM.gain.value = mudo ? 0 : VOLS.musica; if (saleE) saleE.gain.value = mudo ? 0 : VOLS.efectos; };
export function ponerVolumen(q, v) { VOLS[q] = Math.max(0, Math.min(1, +v || 0)); localStorage.setItem(LS + 'vol', JSON.stringify(VOLS)); nivela(); }
export const estaMudo = () => mudo;
export function alternarMudo() { mudo = !mudo; localStorage.setItem(LS + 'mudo', mudo ? '1' : '0'); nivela(); return mudo; }
function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { ctx = new C(); } catch (e) { return null; } ctx.addEventListener('statechange', () => { if (ctx.state === 'running') listosM.forEach(f => f()); }); }
  if (ctx.state !== 'running' && ctx.state !== 'closed' && !oculto) ctx.resume().catch(() => {});   /* iOS también lo deja «interrumpido» tras una llamada */
  return ctx;
}
/* El navegador solo deja sonar después de un toque o una tecla: se intenta en cada gesto hasta lograrlo */
const GESTOS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'], despierta = () => { const c = ac(); if (c && c.state === 'running') GESTOS.forEach(g => removeEventListener(g, despierta, true)); }; GESTOS.forEach(g => addEventListener(g, despierta, true));
/* Salida común: techo suave para que la suma nunca sature */
function final(c) { if (fin) return fin; fin = c.createWaveShaper(); const n = 2049, x = new Float32Array(n); for (let i = 0; i < n; i++) { const v = i / 1024 - 1, a = Math.abs(v); x[i] = Math.sign(v) * (a < 0.6 ? a : 0.6 + 0.34 * Math.tanh((a - 0.6) / 0.34)); } fin.curve = x; fin.connect(c.destination); return fin; }
/* Efectos: volumen, compresor ligero y techo */
function efectos(c) { if (!saleE) { saleE = c.createGain(); const k = c.createDynamicsCompressor(), g = c.createGain(); k.threshold.value = -11; k.knee.value = 8; k.ratio.value = 4; k.attack.value = 0.003; k.release.value = 0.16; g.gain.value = 0.95; saleE.connect(k).connect(g).connect(final(c)); nivela(); } return saleE; }
/* Salida para la música (también la de la sala, musica.js): respeta el botón de sonido */
export const salidaSonido = abrir => { if (abrir) ac(); if (!ctx) return null; if (!saleM) { saleM = ctx.createGain(); saleM.connect(final(ctx)); nivela(); } return { c: ctx, a: saleM }; };
export const alPreparar = f => { listosM.push(f); };
/* Pestaña escondida: silencio. Solo lo usa la página del estudiante */
export function esconder(si) { oculto = si; if (!ctx) return; if (si) ctx.suspend().catch(() => {}); else ac(); }
const vivo = () => ctx && !mudo && !oculto && ctx.state === 'running';

function tono(f, dur, { tipo = 'sine', vol = 0.15, a = 0, fin: hasta = null } = {}) {
  const c = ac(); if (!vivo()) return; const t = c.currentTime + a, o = c.createOscillator(), g = c.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(efectos(c)); o.start(t); o.stop(t + dur + 0.02); }

/* ══════════ Voces del banco ══════════ */
const TIRAS = {}, LIMITE = 22; let voces = []; const hora = {};
/* Calcula una familia una sola vez. Son unos 25 ms y no esperan a la música, que va aparte en «cola» */
let cola = Promise.resolve(); export function prepara(id) { if (!puede || TIRAS[id]) return TIRAS[id] && TIRAS[id].p; const q = TIRAS[id] = {}; return q.p = Promise.resolve().then(() => tira(id === 'comun' ? COMUN : LUGARES[id] ? LUGARES[id].suelto : LUCHA[id])).then(r => { Object.assign(q, r); }).catch(() => {}); }
/* v: volumen · r: tono · pan: lado · imp: importancia (con el límite lleno, lo menor cede) · cada: segundos mínimos entre dos iguales */
function suena(id, k, { v = 0.3, r = 1, pan = 0, imp = 1, cada = 0.035, varia = 0.05, sal = null } = {}) {
  const T = TIRAS[id]; if (!vivo()) { ac(); return null; } if (!T || !T.b) { prepara(id); return null; } const d = T.de[k]; if (!d) return null;
  const c = ctx, t = c.currentTime, n = id + k; if (t - (hora[n] ?? -9) < cada) return null; hora[n] = t; voces = voces.filter(x => x.hasta > t);
  if (voces.length >= LIMITE) { const m = voces.reduce((a, b) => b.imp < a.imp || (b.imp === a.imp && b.hasta < a.hasta) ? b : a); if (m.imp > imp) return null; m.corta(0.02); voces.splice(voces.indexOf(m), 1); }
  const s = c.createBufferSource(), g = c.createGain(), tono = r * (1 + (Math.random() * 2 - 1) * varia); s.buffer = T.b; s.playbackRate.value = tono; g.gain.value = v * (1 + (Math.random() * 2 - 1) * 0.1); s.connect(g); let f = g; if (pan && c.createStereoPanner) { f = c.createStereoPanner(); f.pan.value = pan; g.connect(f); } f.connect(sal || efectos(c)); s.start(t, d[0], d[1]);
  const x = { imp, hasta: t + d[1] / tono, corta(seg = 0.05) { const y = c.currentTime; g.gain.setTargetAtTime(0, y, seg / 3); try { s.stop(y + seg * 2); } catch (e) {} x.hasta = y; } }; voces.push(x); if (window.__oido) window.__oido.push([performance.now(), id, k, +v.toFixed(3)]); return x; }

/* ══════════ Música: un tema en capas ══════════ */
const ANIMO = { menu: { base: 0.8, brillo: 0.6 }, elige: { base: 0.8, brillo: 0.65, pulso: 0.3 }, pelea: { base: 0.5, pulso: 0.75, voz: 0.6 }, pelea2: { base: 0.6, pulso: 0.75, brillo: 0.75 }, pregunta: { base: 0.5 }, tension: { base: 0.4, pulso: 0.85, voz: 0.5, tension: 0.6 }, final: { base: 0.8, brillo: 0.65, pulso: 0.2 } };
const PAPELES = {}, MUS = 0.2, CLAVES = [1, 1.0595, 0.9439, 1.1225, 0.8909]; let pista = null, punto = 0, clave = 1; export const pide = { on: false, etapa: 0, tenso: false };
/* juego.js avisa en cada cuadro si toca música, en qué asalto va y si quedan los últimos segundos */
export function musica(on, etapa = 0, tenso = false) { pide.on = !!on; pide.etapa = Math.floor(etapa / 2); pide.tenso = !!tenso; }
function calla(seg = 0.5) { if (!pista) return; const p = pista, t = ctx.currentTime; pista = null; punto = ((t - p.t0) * p.r + p.de) % LARGO; p.g.gain.setTargetAtTime(0, t, seg / 3); Object.values(p.capas).forEach(x => { try { x.s.stop(t + seg * 2); } catch (e) {} }); }
/* animo: nombre de ANIMO o '' para callar · asalto: cambia la clave para que no canse */
export function ambienta(animo, asalto = 0) {
  if (!animo || !vivo() || !puede) { if (ctx) calla(); return; } const quiere = ANIMO[animo], falta = [...Object.keys(quiere), ...IDS].filter((k, i, L) => !PAPELES[k] && L.indexOf(k) === i); clave = /pelea|pregunta|tension/.test(animo) ? CLAVES[asalto % CLAVES.length] : 1;
  for (const k of falta) { PAPELES[k] = {}; cola = cola.then(() => capa(k)).then(b => { PAPELES[k].b = b; }).catch(() => {}); }
  const c = ctx, t = c.currentTime; if (pista && pista.r !== clave) calla(0.3);
  if (!pista) { if (!PAPELES.base.b) return; const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(MUS, t, 0.4); g.connect(salidaSonido().a); pista = { g, t0: t + 0.06, de: punto, r: clave, capas: {} }; }
  const p = pista; for (const k in PAPELES) { const v = quiere[k] || 0; let x = p.capas[k]; if (!x) { if (!v || !PAPELES[k].b) continue; const s = c.createBufferSource(), g = c.createGain(), a = Math.max(t + 0.03, p.t0); s.buffer = PAPELES[k].b; s.loop = true; s.playbackRate.value = p.r; g.gain.value = 0; s.connect(g).connect(p.g); s.start(a, ((a - p.t0) * p.r + p.de) % LARGO); x = p.capas[k] = { s, g, v: 0 }; } if (x.v !== v) { x.v = v; x.g.gain.setTargetAtTime(v, t, 0.25); } }
}
const agacha = () => { if (!pista) return; const g = pista.g.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(MUS * 0.35, t, 0.03); g.setTargetAtTime(MUS, t + 0.55, 0.35); };   /* la música cede ante un Megachoque */

/* ══════════ Ambiente del escenario ══════════ */
let lugar = null, sig = 0; const FONDOS = {};
export function paisaje(id, nivel = 1) {
  const c = ctx; if (!id || !vivo() || !puede) { if (lugar) { const l = lugar; lugar = null; l.g.gain.setTargetAtTime(0, c.currentTime, 0.15); try { l.s.stop(c.currentTime + 1); } catch (e) {} } return; }
  const t = c.currentTime; if (lugar && lugar.id !== id) { paisaje(''); }
  if (!FONDOS[id]) { for (const k in FONDOS) delete FONDOS[k]; const q = FONDOS[id] = {}; prepara(id); cola = cola.then(() => fondo(id)).then(b => { q.b = b; }).catch(() => {}); return; } if (!FONDOS[id].b) return;
  if (!lugar) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = FONDOS[id].b; s.loop = true; s.loopEnd = s.buffer.fin; g.gain.value = 0; s.connect(g).connect(efectos(c)); s.start(t, Math.random() * 10); lugar = { id, s, g, v: 0 }; sig = t + 1.5; }
  if (lugar.v !== nivel) { lugar.v = nivel; lugar.g.gain.setTargetAtTime(0.045 * nivel, t, 0.5); }
  if (t > sig) { const S = Object.keys(LUGARES[id].suelto); sig = t + LUGARES[id].cada * (0.6 + Math.random()); if (nivel > 0.5) suena(id, S[Math.floor(Math.random() * S.length)], { v: 0.045 + Math.random() * 0.035, pan: Math.random() * 1.4 - 0.7, imp: 0, varia: 0.08 }); }
}

/* ══════════ Sucesos ══════════ juego.js dice qué sonó; sonora.js, justo antes, quién y dónde */
let S = null; export const suceso = x => { S = x; }; const de = k => S && S.k === k ? S : {}, CARGAS = new Map();
const TIPO = m => /jab[12]/.test(m) ? 'ligero' : /^aire/.test(m) ? 'aereo' : /tiro|embiste|sube/.test(m) ? 'especial' : 'fuerte', MAT = { ligero: ['leve', 0.24, 1], aereo: ['leve', 0.27, 0.9], especial: ['duro', 0.27, 1.12], fuerte: ['duro', 0.34, 1] };
export const extra = (id, k, o) => suena(id, k, o), pisada = (pj, v, pan, r = 1) => suena(pj, 'paso', { v, pan, r, imp: 0, cada: 0.09, varia: 0.08 });
export const carga = { corta(s) { const x = CARGAS.get(s); if (x) { CARGAS.delete(s); x.corta(0.05); } }, suelta(s, pj, v, pan) { this.corta(s); suena(pj, 'suelta', { v: 0.34 * v, pan, imp: 3 }); }, tiene: s => CARGAS.has(s) };
const arpegio = (F, cada, dur, vol, tipo = 'triangle') => F.forEach((f, i) => tono(f, dur, { tipo, vol, a: i * cada }));
export const sonar = {
  golpe(f = 0.5, v = 1) { const s = de('golpe'), t = s.mov ? TIPO(s.mov) : f > 0.5 ? 'fuerte' : 'ligero', [m, vol, r] = MAT[t], o = { pan: s.pan, imp: v > 0.5 ? 3 : 2 }, k = v * (0.8 + 0.35 * f); suena('comun', t, { ...o, v: (t === 'fuerte' ? 0.44 : 0.32) * k }); if (s.pj) suena(s.pj, m, { ...o, v: vol * k, r: r * (s.pj === 'dema' ? 1 + 0.05 * Math.min(6, s.combo || 0) : 1) }); if (s.herido) suena('comun', 'dano', { v: 0.3, imp: 3 }); },
  aire(f = 1, v = 1) { const s = de('mueve'); if (s.pj) suena(s.pj, 'aire', { v: 0.13 * v * (f > 1 ? 1.25 : 1), r: f > 1 ? 0.9 : 1.1, pan: s.pan, imp: 1 }); },
  mega() { const s = de('mega'); if (!s.pj) return; carga.corta(s.s); const x = suena(s.pj, 'carga', { v: 0.3 * s.v, r: 1.45, pan: s.pan, imp: 3, cada: 0.1, varia: 0.02 }); if (x) CARGAS.set(s.s, x); },
  explota() { const s = de('golpe'); agacha(); suena('comun', 'onda', { v: 0.72, pan: s.pan, imp: 4, cada: 0.12 }); if (s.pj) { carga.corta(s.de); suena(s.pj, 'mega', { v: 0.78, pan: s.pan, imp: 4, cada: 0.25, varia: 0.02 }); } if (s.herido) suena('comun', 'dano', { v: 0.32, imp: 3 }); },
  cae() { const s = de('cae'); suena('comun', 'cae', { v: 0.42, pan: s.pan, imp: 4, cada: 0.1 }); }, tapa() { const s = de('tapa'); suena('comun', 'tapa', { v: 0.24, pan: s.pan, imp: 2 }); if (s.pj) suena(s.pj, 'paso', { v: 0.16, pan: s.pan, imp: 1 }); },
  rompe() { suena('comun', 'rompe', { v: 0.36, pan: de('rompe').pan, imp: 3 }); }, esquiva() { suena('comun', 'esquiva', { v: 0.16, pan: de('esquiva').pan }); }, tiro(v = 1) { const s = de('tiro'); if (s.pj) suena(s.pj, 'tiro', { v: 0.22 * v, pan: s.pan, imp: 2 }); },
  salto() { suena('comun', 'salto', { v: 0.15, pan: de('salto').pan }); }, doble() { suena('comun', 'doble', { v: 0.16, pan: de('doble').pan }); }, pisa() { const s = de('pisa'); suena('comun', 'aterriza', { v: 0.2, pan: s.pan }); if (s.pj) pisada(s.pj, 0.2, s.pan, 0.85); },
  /* señales: notas del tema. Las respuestas suenan parecidas en fuerza y solo después de contestar */
  acierto() { arpegio([587.3, 740, 880], 0.085, 0.18, 0.1); }, fallo() { arpegio([392, 349.2], 0.14, 0.24, 0.09); }, regla() { arpegio([440, 587.3, 698.5], 0.08, 0.15, 0.085); }, lista() { arpegio([587.3, 880, 1174.7], 0.06, 0.16, 0.085); }, cuenta() { tono(587.3, 0.1, { tipo: 'triangle', vol: 0.11 }); },
  choque() { suena('comun', 'choque', { v: 0.4, imp: 4, varia: 0 }); }, fin() { [[587.3, 0], [587.3, 0.14], [698.5, 0.28], [880, 0.42]].forEach(([f, a], i) => [1, 0.5].forEach(k => tono(f * k, i === 3 ? 0.55 : 0.13, { tipo: 'triangle', vol: 0.085, a }))); },
  vence() { [[587.3, 0], [440, 0.15], [587.3, 0.26], [698.5, 0.37], [659.3, 0.55], [740, 0.7], [1174.7, 0.9]].forEach(([f, a], i) => { tono(f, i > 5 ? 0.9 : 0.2, { tipo: 'triangle', vol: 0.13, a }); tono(f * 0.75, i > 5 ? 0.9 : 0.2, { tipo: 'triangle', vol: 0.05, a }); }); },
  firma(pj) { suena(pj, 'firma', { v: 0.3, imp: 2, cada: 0.12, varia: 0 }); }, toque() { suena('comun', 'toque', { v: 0.1, cada: 0.05 }); },
  prueba() { const p = TIRAS.comun && TIRAS.comun.b; if (p) suena('comun', 'fuerte', { v: 0.44, cada: 0 }); else { tono(150, 0.25, { vol: 0.3, fin: 45 }); prepara('comun'); } }
};
/* solo para pruebas */
export const estadoSonido = () => ({ ctx: ctx && ctx.state, voces: ctx ? voces.filter(x => x.hasta > ctx.currentTime).length : 0, pista: pista ? Object.fromEntries(Object.entries(pista.capas).filter(x => x[1].v).map(([k, x]) => [k, x.v])) : null, clave: pista && pista.r, lugar: lugar && lugar.id, cargas: CARGAS.size, tiras: Object.keys(TIRAS).filter(k => TIRAS[k].b), mudo, bytes: [...Object.values(TIRAS), ...Object.values(PAPELES), ...Object.values(FONDOS)].reduce((a, q) => a + (q.b ? q.b.length * 4 : 0), 0) });
