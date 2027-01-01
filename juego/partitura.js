/* Megachoque · música propia, en re menor, calculada en el equipo (sin archivos). Un solo tema de 16 compases en cinco capas del mismo largo:
   cada momento del juego enciende unas y apaga otras, así la melodía se reconoce y el cambio no corta nada. */
import { OFF, listo, ruidos } from './banco.js';
const HZ = 24000, PASO = 60 / 132 / 4; export const LARGO = PASO * 256;
const N = { C: 0, 'C#': 1, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10 }, hz = n => 440 * 2 ** ((N[n.slice(0, -1)] + 12 * (+n.slice(-1) + 1) - 69) / 12), hm = m => 440 * 2 ** ((m - 69) / 12);
const ACORDES = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'Bb', 'A', 'A'], notas = a => { const r = N[a.replace('m', '')]; return [r, r + (a.endsWith('m') ? 3 : 4), r + 7]; };
const TEMA = ['D5:4 A4:2 D5:2 F5:4 E5:2 D5:2', 'F5:6 D5:2 Bb4:4 D5:4', 'C5:4 F5:2 A5:2 G5:4 F5:4', 'E5:6 G5:2 C5:8', 'D5:4 A4:2 D5:2 F5:4 G5:2 A5:2', 'Bb5:6 A5:2 F5:4 D5:4', 'G5:4 Bb5:2 A5:2 G5:4 F5:4', 'E5:4 C#5:4 A4:8',
  'D5:2 F5:2 Bb5:4 A5:4 F5:4', 'E5:2 G5:2 C6:4 Bb5:4 G5:4', 'A5:8 F5:4 D5:4', 'D5:2 E5:2 F5:4 A5:8', 'Bb5:4 A5:4 G5:4 D5:4', 'F5:4 D5:4 Bb4:4 D5:4', 'E5:4 A5:4 C#6:4 A5:4', 'A5:8 E5:4 C#5:4'];
function mesa(X) {
  const R = ruidos(X), g = (t, d, v, at, cola = 0.06) => { const n = X.createGain(); n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(v, t + at); n.gain.setValueAtTime(v, t + Math.max(at, d - cola)); n.gain.linearRampToValueAtTime(0, t + d); n.connect(X.destination); return n; };
  const pasa = f => { const q = X.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = f; return q; };
  return {
    nota(t, d, f, v, { tipo = 'sawtooth', brillo = 1500, at = 0.01, cola = 0.06, desafina = 0 } = {}) { const e = g(t, d, v, at, cola), q = pasa(brillo); q.connect(e); for (const c of desafina ? [-desafina, desafina] : [0]) { const o = X.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = c; o.connect(q); o.start(t); o.stop(t + d + 0.01); } },
    punteo(t, d, f, v, tipo = 'triangle') { const o = X.createOscillator(), n = X.createGain(); o.type = tipo; o.frequency.value = f; n.gain.setValueAtTime(0.0001, t); n.gain.exponentialRampToValueAtTime(v, t + 0.006); n.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(n).connect(X.destination); o.start(t); o.stop(t + d); },
    tambor(t, f, d, v) { const o = X.createOscillator(), n = X.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.32, t + d * 0.6); n.gain.setValueAtTime(v, t); n.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(n).connect(X.destination); o.start(t); o.stop(t + d); },
    plato(t, d, v, f = 7000, tipo = 'highpass') { const s = X.createBufferSource(), q = X.createBiquadFilter(), n = X.createGain(); s.buffer = R.blanco; q.type = tipo; q.frequency.value = f; n.gain.setValueAtTime(v, t); n.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(q).connect(n).connect(X.destination); s.start(t, (t * 7) % 1.5, d); }
  };
}
const canta = f => TEMA.forEach((c, k) => { let p = k * 16; for (const x of c.split(' ')) { const [n, l] = x.split(':'); f(p * PASO, l * PASO, hz(n), k, +l); p += +l; } });
const CAPAS = {
  base(M) { ACORDES.forEach((a, k) => { const t = k * 16 * PASO, A = notas(a); A.forEach(n => M.nota(t, 16 * PASO + 0.25, hm(48 + n), 0.11, { brillo: 620, at: 0.35, cola: 0.4, desafina: 7 })); M.nota(t, 15 * PASO, hm(36 + A[0] - (A[0] > 7 ? 12 : 0)), 0.34, { tipo: 'triangle', brillo: 420, at: 0.04, cola: 0.3 }); }); },
  brillo(M) { canta((t, d, f) => { M.punteo(t, Math.min(1.4, d + 0.5), f, 0.34); M.punteo(t, 0.25, f * 2, 0.07, 'sine'); M.punteo(t + 3 * PASO, 0.7, f, 0.1); }); ACORDES.forEach((a, k) => { const A = notas(a); for (let s = 0; s < 8; s++) M.punteo((k * 16 + s * 2) * PASO, 0.3, hm(60 + A[[0, 1, 2, 1][s % 4]] + (s > 3 ? 12 : 0)), 0.07, 'sine'); }); },
  pulso(M) { ACORDES.forEach((a, k) => { const r = notas(a)[0], g = 36 + r - (r > 7 ? 12 : 0), t0 = k * 16; for (let s = 0; s < 16; s++) { const t = (t0 + s) * PASO;
    if (s === 0 || s === 8 || s === 6 || (k % 4 === 3 && s === 14)) M.tambor(t, 150, 0.2, s === 6 ? 0.5 : 0.75); if (s === 4 || s === 12 || (k % 8 === 7 && s > 12)) { M.plato(t, 0.15, 0.3, 1900, 'bandpass'); M.tambor(t, 230, 0.09, 0.26); } if (s % 2 === 0) M.plato(t, s % 4 === 2 ? 0.07 : 0.035, s % 4 === 2 ? 0.1 : 0.06); if (s % 2 === 0) M.nota(t, PASO * 1.7, hm(g + (s % 8 === 6 ? 12 : 0)), 0.2, { brillo: 560, at: 0.005, cola: 0.05 }); } if (k % 8 === 0) M.plato(t0 * PASO, 1.1, 0.16, 5200); }); },
  voz(M) { canta((t, d, f, k, l) => { M.nota(t, d * 0.94, f, 0.13, { brillo: 2100, at: 0.02, cola: 0.07, desafina: 8 }); M.nota(t, d * 0.94, f / 2, 0.11, { brillo: 1100, at: 0.025, cola: 0.07, desafina: 5 }); if (l > 5) M.nota(t + 0.05, d * 0.9, f * 1.5, 0.03, { brillo: 1600, at: 0.1 }); }); },
  tension(M) { ACORDES.forEach((a, k) => { const A = notas(a), t0 = k * 16; for (let s = 0; s < 16; s++) { const t = (t0 + s) * PASO; M.nota(t, PASO * 0.8, hm(60 + A[[0, 2, 1, 2][s % 4]]), 0.09, { tipo: 'square', brillo: 1700, at: 0.004, cola: 0.03 }); M.plato(t, 0.03, s % 4 ? 0.05 : 0.11); if (s % 8 === 0 || s % 8 === 3 || s % 8 === 6) M.tambor(t, 105, 0.24, 0.5); } }); }
};
/* Lo que pasa del final vuelve al principio: la vuelta no se oye */
export async function capa(id) {
  const n = Math.round(LARGO * HZ), X = new OFF(1, n + HZ * 2, HZ); CAPAS[id](mesa(X)); const b = await listo(X), d = b.getChannelData(0); for (let i = 0; i < HZ * 2; i++) d[i] += d[n + i];
  const B = X.createBuffer(1, n, HZ); B.copyToChannel(d.subarray(0, n), 0); return B;
}
export const IDS = Object.keys(CAPAS);
