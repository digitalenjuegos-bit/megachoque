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
/* Puestos de toda la sala, por puntos; empate comparte puesto */
export function puestos(jugadores) { const L = jugadores.slice().sort((a, b) => (b.puntos || 0) - (a.puntos || 0) || String(a.nombre).localeCompare(b.nombre)); let pos = 0, prev = null; return L.map((j, i) => { if (j.puntos !== prev) { pos = i + 1; prev = j.puntos; } return { ...j, pos }; }); }
