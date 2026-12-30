/* Reparto en arenas de hasta 4 y puestos de la sala. Sin pantalla ni red (node qa/red-test.mjs).
   Lo escribe la página del docente en sala/viva/eq = { <jid>: "arena|lugar|0" }. Los lugares que sobran los ocupa un rival del juego. */
export const CUPO = 4, COLORES = 1;
/* Color de cada lugar: placa, nombre y contorno del luchador */
export const TONOS = ['#ff4b4b', '#3d9bff', '#ffc21f', '#3fd06a'], ARENAS = ['Alfa', 'Beta', 'Gama', 'Delta', 'Sigma', 'Omega', 'Cóndor', 'Jaguar', 'Volcán', 'Iguana'], arena = g => ARENAS[g % ARENAS.length] + (g < ARENAS.length ? '' : ' ' + (1 + Math.floor(g / ARENAS.length)));
export const leerLugar = t => { const a = String(t || '').split('|').map(Number); return a.length === 3 && a.every(n => Number.isInteger(n) && n >= 0) && a[1] < CUPO ? { g: a[0], s: a[1], v: a[2] } : null; };
const base = p => String(p || '').split('-')[0];
export function repartir(jugadores, ya = {}, azar = Math.random) {
  const L = [], sale = {}, tipo = new Map(jugadores.map(j => [j.id, base(j.personaje)]));
  for (const id in ya) { const q = leerLugar(ya[id]); if (q) L.push({ ...q, id, tipo: tipo.get(id) || '' }); }
  const nuevos = jugadores.filter(j => !leerLugar(ya[j.id])); for (let i = nuevos.length - 1; i > 0; i--) { const k = Math.floor(azar() * (i + 1)); [nuevos[i], nuevos[k]] = [nuevos[k], nuevos[i]]; }
  const en = g => L.filter(x => x.g === g), vivos = g => en(g).length;
  const pon = (j, g) => { const uso = en(g), t = base(j.personaje), s = [0, 1, 2, 3, 4].find(k => !uso.some(x => x.s === k)); let v = 0; while (v < COLORES - 1 && uso.some(x => x.tipo === t && x.v === v)) v++; L.push({ g, s, v, id: j.id, tipo: t }); sale[j.id] = g + '|' + s + '|' + v; };
  if (!L.length) { const T = Math.max(1, Math.ceil(nuevos.length / CUPO)); nuevos.forEach((j, i) => pon(j, i % T)); return sale; }
  for (const j of nuevos) { const gs = [...new Set(L.map(x => x.g))].sort((a, b) => a - b), g = gs.filter(q => vivos(q) < CUPO).sort((a, b) => vivos(a) - vivos(b))[0]; pon(j, g ?? gs.at(-1) + 1); }   /* llegan tarde: a la tribu con menos gente */
  return sale;
}
/* Reloj de la arena. Todos los equipos hacen la misma cuenta con los mismos avisos. Cada asalto: pregunta, pelea, (pausa con la segunda pregunta,
   resto de la pelea) y resultado. Todos tienen LEE segundos para responder; si toda la arena termina antes, sigue 1 s después del último. La pelea
   empieza y se reactiva a la vez para todos. marcas: lugar → { f: [cuándo terminó cada pregunta], i: [cuándo siguió la pelea tras cada una] };
   la pregunta de entrada del asalto n es la 2n y la de media pelea, la 2n+1. Una hora ya cumplida no se vuelve a calcular: quien recarga no la mueve. */
export const TODOS = 1, num = n => Number.isFinite(n) && n > 0;
export function horario(t, { R, LEE, DURA, SALE, MEDIA = 0.4, dos = () => false }, marcas, lugares) {
  const sigue = (k, ini) => { const tope = ini + LEE, ya = [...marcas.values()].map(m => m.i[k]).filter(x => num(x) && x >= ini && x <= tope + 1), F = lugares.map(s => marcas.get(s) && marcas.get(s).f[k]).filter(x => num(x) && x >= ini); return ya.length ? Math.min(...ya) : F.length && F.length === lugares.length ? Math.min(tope, Math.max(...F) + TODOS) : tope; };
  let ini = 0; for (let n = 0; n < R; n++) {
    const e = sigue(2 * n, ini), M = DURA * MEDIA; if (t < e) return { n, fase: 'lee', r: t - ini, preg: 2 * n, va: t - ini, sigue: e }; let c = e;      /* c: hora en que la pelea habría empezado sin la pausa */
    if (dos(n)) { if (t < e + M) return { n, fase: 'pelea', r: t - e, preg: -1, sigue: e }; const p = e + M, q = sigue(2 * n + 1, p); if (t < q) return { n, fase: 'pelea', r: M, preg: 2 * n + 1, va: t - p, sigue: q }; c = q - M; }
    if (t < c + DURA) return { n, fase: 'pelea', r: t - c, preg: -1, sigue: c }; if (t < c + DURA + SALE) return { n, fase: 'fin', r: t - c - DURA, preg: -1, sigue: c }; ini = c + DURA + SALE;
  } return { n: R, fase: 'cierre', r: 0, preg: -1, sigue: ini };
}
/* «inicio de la sala | f0,f1… | i0,i1…»; lo de otra sala se descarta */
export const escribirMarca = (sala, m) => [sala, ...['f', 'i'].map(k => Array.from(m[k], x => num(x) ? x.toFixed(2) : '').join(','))].join('|');
export const leerMarca = (sala, txt) => { const a = String(txt || '').split('|'); if (a.length !== 3 || a[0] !== String(sala)) return null; const L = x => x.split(',').slice(0, 300).map(v => v === '' ? NaN : Number(v)); return { f: L(a[1]), i: L(a[2]) }; };
/* Puestos de toda la sala, por puntos; empate comparte puesto */
export function puestos(jugadores) { const L = jugadores.slice().sort((a, b) => (b.puntos || 0) - (a.puntos || 0) || String(a.nombre).localeCompare(b.nombre)); let pos = 0, prev = null; return L.map((j, i) => { if (j.puntos !== prev) { pos = i + 1; prev = j.puntos; } return { ...j, pos }; }); }
