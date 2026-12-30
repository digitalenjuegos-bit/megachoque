/* Sonidos propios, sintetizados con Web Audio (sin archivos). */
import { LS } from '../base/config.js';

/* Volúmenes aparte para música y efectos (0 a 1), guardados en este equipo */
const VOLS = (() => { try { return { musica: 1, efectos: 1, ...JSON.parse(localStorage.getItem(LS + 'vol') || '{}') }; } catch (e) { return { musica: 1, efectos: 1 }; } })();
export const volumen = q => VOLS[q];
export function ponerVolumen(q, v) { VOLS[q] = Math.max(0, Math.min(1, +v || 0)); localStorage.setItem(LS + 'vol', JSON.stringify(VOLS)); if (saleM) saleM.gain.value = mudo ? 0 : VOLS.musica; if (saleE) saleE.gain.value = VOLS.efectos; }
let saleE = null; const efectos = c => { if (!saleE) { saleE = c.createGain(); saleE.gain.value = VOLS.efectos; saleE.connect(c.destination); } return saleE; };
let ctx = null, mudo = localStorage.getItem(LS + 'mudo') === '1';
function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); ctx.addEventListener('statechange', () => { if (ctx.state === 'running') listosM.forEach(f => f()); }); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
addEventListener('pointerdown', () => ac(), { once: true, capture: true });
addEventListener('keydown', () => ac(), { once: true, capture: true });
export const estaMudo = () => mudo;
export function alternarMudo() { mudo = !mudo; if (saleM) saleM.gain.value = mudo ? 0 : VOLS.musica; localStorage.setItem(LS + 'mudo', mudo ? '1' : '0'); return mudo; }
function tono(f, dur, { tipo = 'sine', vol = 0.15, a = 0, fin = null, mus = false } = {}) {
  const c = ac(); if (!c || mudo) return;
  const t = c.currentTime + a, o = c.createOscillator(), g = c.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(mus ? salidaSonido().a : efectos(c)); o.start(t); o.stop(t + dur + 0.02);
}
/* Música de fondo: un bucle alegre y suave, más rápido en las etapas altas */
let musicaT = null, paso = 0, tempo = 260;
/* Una melodía por zona (0 = silencio), con su bajo, su timbre y su paso */
const TEMAS = [
  { m: [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 988, 784, 659, 587], b: [131, 131, 175, 175, 147, 147, 196, 196], o: 'triangle', t: 260 },
  { m: [440, 0, 523, 587, 0, 659, 587, 523, 440, 0, 392, 440, 523, 0, 440, 0], b: [110, 165, 110, 165, 98, 147, 110, 165], o: 'triangle', t: 230 },
  { m: [587, 740, 880, 740, 988, 880, 740, 587, 659, 784, 988, 784, 1109, 988, 784, 659], b: [147, 147, 147, 220, 165, 165, 220, 220], o: 'sine', t: 215 },
  { m: [988, 0, 0, 784, 0, 740, 0, 0, 880, 0, 0, 740, 0, 659, 0, 0], b: [82, 82, 98, 98, 110, 110, 123, 123], o: 'sine', t: 275 },
  { m: [330, 330, 392, 330, 466, 440, 392, 330, 330, 330, 392, 494, 466, 392, 349, 311], b: [82, 82, 82, 87, 82, 82, 98, 87], o: 'triangle', t: 195 }];
let tenso = false, tema = TEMAS[0];
const MEL_T = [440, 523, 659, 523, 440, 523, 698, 523, 415, 494, 659, 494, 415, 494, 622, 494];   /* últimos metros: en menor y más rápida */
export function musica(on, etapa = 0, final = false, noche = false) {
  tenso = final || noche; tema = TEMAS[Math.floor(etapa / 2) % 5]; tempo = final ? 135 : tema.t;
  if (!on) { clearTimeout(musicaT); musicaT = null; return; }
  if (musicaT) return;
  const tic = () => { if (!mudo) { const f = (tenso ? MEL_T : tema.m)[paso % 16]; if (f) tono(f, tenso ? 0.16 : 0.2, { mus: true, tipo: tenso ? 'triangle' : tema.o, vol: tenso ? 0.04 : 0.025 }); if (paso % 2 === 0) tono(tema.b[(paso / 2) % 8], 0.3, { mus: true, tipo: 'sine', vol: 0.05 }); }
    paso++; musicaT = setTimeout(tic, tempo); };
  tic();
}
export const sonar = {
  hito() { [659, 880, 1175, 1568].forEach((f, i) => tono(f, 0.12, { tipo: 'square', vol: 0.05, a: i * 0.06 })); },
  salto() { tono(330, 0.14, { tipo: 'square', vol: 0.05, fin: 660 }); },
  aterrizar() { tono(140, 0.07, { tipo: 'triangle', vol: 0.1 }); },
  sinEnergia() { tono(200, 0.12, { tipo: 'sawtooth', vol: 0.05, fin: 120 }); },
  energia() { tono(880, 0.06, { tipo: 'square', vol: 0.04 }); tono(1320, 0.1, { tipo: 'square', vol: 0.04, a: 0.05 }); },
  caida() { tono(600, 0.5, { tipo: 'triangle', vol: 0.1, fin: 120 }); },
  crujir() { tono(160, 0.25, { tipo: 'sawtooth', vol: 0.06, fin: 60 }); },
  etapa() { [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.14, { tipo: 'triangle', vol: 0.12, a: i * 0.08 })); },
  acierto() { [523, 659, 784].forEach((f, i) => tono(f, 0.16, { tipo: 'triangle', vol: 0.14, a: i * 0.09 })); },
  fallo() { tono(330, 0.18, { tipo: 'triangle', vol: 0.12 }); tono(247, 0.3, { tipo: 'triangle', vol: 0.12, a: 0.15 }); },
  doble() { tono(520, 0.12, { tipo: 'square', vol: 0.05, fin: 1040 }); tono(1040, 0.1, { tipo: 'triangle', vol: 0.06, a: 0.05 }); },
  alerta() { [880, 880, 880].forEach((f, i) => tono(f, 0.09, { tipo: 'square', vol: 0.05, a: i * 0.16 })); },
  rafaga() { tono(260, 1.4, { tipo: 'sawtooth', vol: 0.03, fin: 620 }); tono(390, 1.4, { tipo: 'triangle', vol: 0.05, fin: 180, a: 0.2 }); },
  rayo() { tono(1400, 0.16, { tipo: 'sawtooth', vol: 0.06, fin: 90 }); tono(70, 0.7, { tipo: 'sawtooth', vol: 0.08, fin: 32, a: 0.04 }); this.trueno(); },
  hielo() { [1568, 1976, 2637].forEach((f, i) => tono(f, 0.2, { tipo: 'triangle', vol: 0.06, a: i * 0.07 })); },
  latido(d = 3) { const v = 0.12 + 0.12 * Math.max(0, 1 - d / 6); tono(62, 0.12, { vol: v, fin: 45 }); tono(55, 0.14, { vol: v * 0.8, a: 0.15, fin: 40 }); },
  niebla() { tono(110, 1.1, { tipo: 'sawtooth', vol: 0.05, fin: 70 }); tono(165, 1.1, { tipo: 'triangle', vol: 0.07, fin: 98 }); },
  temblor() { tono(48, 0.5, { tipo: 'sawtooth', vol: 0.05, fin: 34 }); },
  /* Trueno: ruido grave que rueda y se apaga. El navegador solo deja sonar después del primer toque o clic */
  trueno() { if (mudo || !ctx || ctx.state !== 'running') return;
    const c = ctx, t = c.currentTime + 0.35, d = 2.4, b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = b.getChannelData(0); let u = 0;
    for (let i = 0; i < x.length; i++) { u = (u + 0.03 * (Math.random() * 2 - 1)) / 1.02; const s = i / c.sampleRate; x[i] = u * 6 * Math.exp(-s * 1.7) * (0.65 + 0.35 * Math.sin(s * 17) * Math.sin(s * 7.3)); }
    const f = c.createBufferSource(), p = c.createBiquadFilter(), g = c.createGain(); f.buffer = b; p.type = 'lowpass'; p.frequency.setValueAtTime(900, t); p.frequency.exponentialRampToValueAtTime(120, t + d); g.gain.value = 0.22; f.connect(p).connect(g).connect(efectos(c)); f.start(t); },
  resorte() { tono(200, 0.35, { tipo: 'sine', vol: 0.18, fin: 900 }); },
  bandera() { [784, 988, 1175].forEach((f, i) => tono(f, 0.12, { tipo: 'square', vol: 0.05, a: i * 0.07 })); },
  cumbre() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tono(f, 0.22, { tipo: 'triangle', vol: 0.13, a: i * 0.1 })); }
};

/* Salida para la música de la sala (musica.js): respeta el botón de sonido */
let saleM = null; const listosM = [];
export const salidaSonido = abrir => { if (abrir) ac(); if (!ctx) return null; if (!saleM) { saleM = ctx.createGain(); saleM.gain.value = mudo ? 0 : VOLS.musica; saleM.connect(ctx.destination); } return { c: ctx, a: saleM }; };
export const alPreparar = f => { listosM.push(f); };

/* ══════════ MEGACHOQUE: golpes sintetizados, sin voces ══════════ */
function soplo(dur, { vol = 0.12, de = 1800, a = 300, q = 1 } = {}) { const c = ac(); if (!c || mudo || c.state !== 'running') return; const t = c.currentTime, n = Math.ceil(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 1.6; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(a, t + dur); g.gain.value = vol; s.connect(f).connect(g).connect(efectos(c)); s.start(t); }
const aro = (f, v = 0.05, d = 0.25) => { tono(f, d, { tipo: 'triangle', vol: v, fin: f * 0.6 }); tono(f * 1.5, d * 0.7, { tipo: 'square', vol: v * 0.3, fin: f }); };
Object.assign(sonar, {
  aire(f = 1, v = 1) { soplo(0.14 + 0.08 * f, { vol: 0.1 * v, de: 700, a: 2400 / f }); },
  golpe(f = 0.5, v = 1) { soplo(0.1 + 0.14 * f, { vol: (0.2 + 0.2 * f) * v, de: 1700 - 700 * f, a: 220 }); tono(210 - 90 * f, 0.12 + 0.16 * f, { tipo: 'square', vol: (0.05 + 0.05 * f) * v, fin: 45 }); tono(90, 0.2, { vol: 0.16 * f * v, fin: 38 }); },
  mega() { tono(110, 0.55, { tipo: 'sawtooth', vol: 0.07, fin: 880 }); tono(220, 0.5, { tipo: 'triangle', vol: 0.1, fin: 1760, a: 0.04 }); },
  explota() { soplo(1.1, { vol: 0.55, de: 1500, a: 70, q: 0.6 }); tono(75, 1, { vol: 0.3, fin: 28 }); tono(150, 0.6, { tipo: 'sawtooth', vol: 0.08, fin: 40 }); aro(1320, 0.05, 0.5); },
  cae() { soplo(0.7, { vol: 0.4, de: 2600, a: 160, q: 0.7 }); [784, 587, 392].forEach((f, i) => tono(f, 0.16, { tipo: 'square', vol: 0.05, a: i * 0.07, fin: f * 0.8 })); },
  tapa() { aro(1150, 0.06, 0.16); }, rompe() { soplo(0.4, { vol: 0.3, de: 4200, a: 700 }); aro(1700, 0.06, 0.4); }, esquiva() { soplo(0.16, { vol: 0.09, de: 2600, a: 900 }); }, pisa() { tono(120, 0.06, { tipo: 'triangle', vol: 0.07, fin: 70 }); }, tiro(v = 1) { tono(720, 0.16, { tipo: 'square', vol: 0.035 * v, fin: 260 }); },
  lista() { [659, 988, 1319].forEach((f, i) => tono(f, 0.12, { tipo: 'square', vol: 0.045, a: i * 0.06 })); }, cuenta() { tono(587, 0.12, { tipo: 'square', vol: 0.06 }); }, choque() { tono(1175, 0.4, { tipo: 'square', vol: 0.07 }); tono(587, 0.45, { tipo: 'sawtooth', vol: 0.05 }); soplo(0.4, { vol: 0.25, de: 500, a: 3000 }); },
  regla() { [440, 554, 659, 880].forEach((f, i) => tono(f, 0.13, { tipo: 'triangle', vol: 0.1, a: i * 0.08 })); }, fin() { [784, 784, 1047].forEach((f, i) => tono(f, i === 2 ? 0.5 : 0.12, { tipo: 'square', vol: 0.06, a: i * 0.14 })); }, vence() { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tono(f, 0.2, { tipo: 'triangle', vol: 0.13, a: i * 0.12 })); }, prueba() { this.golpe(0.8); }
});
