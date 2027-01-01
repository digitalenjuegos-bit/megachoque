/* Ajustes personales de cada estudiante: volumen, movimiento de cámara, letra grande y teclas. Viven solo en este equipo
   (localStorage): no viajan a la sala, no tocan la dificultad que puso el docente ni la nota. */
import { LS } from '../base/config.js';
const CASA = LS + 'ajustes', BASE = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', ArrowUp: 'sube', KeyW: 'sube', Space: 'salta', ArrowDown: 'baja', KeyS: 'baja', KeyJ: 'golpe', KeyX: 'golpe', KeyK: 'esp', KeyC: 'esp', KeyL: 'escudo', ShiftLeft: 'escudo', ShiftRight: 'escudo', KeyI: 'mega', KeyV: 'mega', Enter: 'mega' };
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const prefs = { movimiento: quieto ? 0 : 1, grande: false, grafica: 'auto', teclas: {} };
try { const v = JSON.parse(localStorage.getItem(CASA) || '{}'); if ([0, 0.4, 1].includes(v.movimiento)) prefs.movimiento = v.movimiento; prefs.grande = !!v.grande; if (['auto', 'bajo', 'medio', 'alto'].includes(v.grafica)) prefs.grafica = v.grafica; if (v.teclas && typeof v.teclas === 'object') for (const k of ['izq', 'der', 'salta', 'golpe', 'esp', 'escudo', 'mega']) if (sirve(v.teclas[k])) prefs.teclas[k] = v.teclas[k]; } catch (e) {}
const oyen = []; export const alCambiar = f => { oyen.push(f); };
let mapa = null; const arma = () => { const t = {}; for (const c in BASE) if (!prefs.teclas[BASE[c]]) t[c] = BASE[c]; for (const a in prefs.teclas) t[prefs.teclas[a]] = a; return t; };
export const teclas = () => mapa || (mapa = arma());
const guarda = () => { mapa = null; localStorage.setItem(CASA, JSON.stringify(prefs)); oyen.forEach(f => f()); };
/* No se pueden usar: Escape y P (menú), 1 a 4 (respuestas), Enter (seguir), ni las del navegador */
function sirve(c) { return /^(Key[A-OQ-Z]|Arrow(Left|Right|Up|Down)|Space|Shift(Left|Right)|Comma|Period|Slash|Semicolon|Numpad[05-9]|Digit[05-9])$/.test(c || ''); }
const NOM = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Espacio', ShiftLeft: 'Mayús izq.', ShiftRight: 'Mayús der.', Comma: ',', Period: '.', Slash: '/', Semicolon: ';' }, nom = c => NOM[c] || c.replace(/^(Key|Digit)/, '').replace('Numpad', 'Núm ');
const FAB = { izq: ['A', 'A o ←'], der: ['D', 'D o →'], salta: ['Espacio', 'Espacio, W o ↑'], golpe: ['J', 'J o X'], esp: ['K', 'K o C'], escudo: ['L', 'L o Mayús'], mega: ['I', 'I, V o Enter'] }, uno = (a, corto) => (prefs.teclas[a] ? nom(prefs.teclas[a]) + (corto || a !== 'salta' ? '' : ', W o ↑') : FAB[a][corto ? 0 : 1]);
export const rotulo = (q, corto) => (q === 'mover' ? (corto ? uno('izq', 1) + ' ' + uno('der', 1) : !prefs.teclas.izq && !prefs.teclas.der ? 'A D o flechas ← →' : uno('izq') + ' y ' + uno('der')) : uno(q, corto));
let capaA = null; export const ajustesAbiertos = () => !!capaA && !capaA.hidden;
export function abrirAjustes(capa, card, { volumen, ponerVolumen, probar }) {
  capaA = capa; const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let espera = null; const suelta = () => { espera = null; removeEventListener('keydown', toma, true); };
  /* Captura antes que el juego: la tecla elegida no mueve ni lanza nada */
  function toma(e) { if (!espera) return; e.preventDefault(); e.stopImmediatePropagation(); if (capa.hidden) return suelta(); const a = espera; if (e.code === 'Escape') { suelta(); pinta(); return; } if (!sirve(e.code)) { aviso.textContent = 'Esa tecla ya tiene otro uso. Prueba con otra.'; return; }
    const otra = teclas()[e.code]; if (otra && otra !== a) { aviso.textContent = 'Esa tecla ya se usa para otra cosa. Prueba con otra.'; return; } prefs.teclas[a] = e.code; suelta(); guarda(); pinta('Listo.'); }
  let aviso; function pinta(txt = '') {
    card.textContent = ''; card.append(el('h2', null, 'AJUSTES')); const fila = (t, c) => { const f = el('div', 'mc-aj'); f.append(el('span', null, t), c); card.append(f); return f; };
    for (const [k, t] of [['musica', 'Música'], ['efectos', 'Efectos de sonido']]) { const r = el('input'); r.type = 'range'; r.min = 0; r.max = 100; r.step = 10; r.value = Math.round(volumen(k) * 100); r.setAttribute('aria-label', t); r.addEventListener('input', () => ponerVolumen(k, r.value / 100)); if (k === 'efectos') r.addEventListener('change', probar); fila(t, r); }
    const opcs = (n, L, ya, f) => { const g = el('div', 'mc-op3'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', n); L.forEach(([v, t]) => { const b = el('button', v === ya ? 'sel' : '', t); b.type = 'button'; b.setAttribute('aria-pressed', String(v === ya)); b.addEventListener('click', () => { f(v); guarda(); pinta(); }); g.append(b); }); return g; };
    fila('Sacudidas y destellos', opcs('Sacudidas y destellos', [[1, 'Completos'], [0.4, 'Suaves'], [0, 'Sin sacudidas']], prefs.movimiento, v => { prefs.movimiento = v; }));
    fila('Gráficos', opcs('Gráficos', [['auto', 'Automáticos'], ['bajo', 'Bajos'], ['medio', 'Medios'], ['alto', 'Altos']], prefs.grafica, v => { prefs.grafica = v; }));
    fila('Tamaño de la letra', opcs('Tamaño de la letra', [[false, 'Normal'], [true, 'Grande']], prefs.grande, v => { prefs.grande = v; }));
    const T = el('div', 'mc-op3 mc-tec'); for (const [a, t] of [['izq', 'Izquierda'], ['der', 'Derecha'], ['salta', 'Saltar'], ['golpe', 'Golpe'], ['esp', 'Especial'], ['escudo', 'Escudo'], ['mega', 'Megachoque']]) { const b = el('button', espera === a ? 'sel' : ''); b.type = 'button'; b.dataset.a = a; b.append(el('small', null, t), el('b', null, espera === a ? 'Pulsa una tecla…' : uno(a, true))); b.addEventListener('click', () => { suelta(); espera = a; addEventListener('keydown', toma, true); pinta(); }); T.append(b); } const ft = fila('Teclas', T); ft.classList.add('mc-solo-pc');
    aviso = el('p', 'mc-nota', txt); aviso.setAttribute('aria-live', 'polite'); card.append(aviso); const r = el('div', 'ev-row'), fab = el('button', 'ev-btn gris', 'TECLAS DE FÁBRICA'), ok = el('button', 'ev-btn verde', 'LISTO'); fab.type = ok.type = 'button'; fab.classList.add('mc-solo-pc'); fab.addEventListener('click', () => { suelta(); prefs.teclas = {}; guarda(); pinta('Teclas de fábrica.'); }); ok.addEventListener('click', () => { suelta(); capa.hidden = true; }); r.append(fab, ok); card.append(r);
  }
  pinta(); capa.hidden = false;
}
