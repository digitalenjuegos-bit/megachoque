/* La arena en vivo. Cada estudiante mueve solo a su luchador; el presente de lugar más bajo mueve además a los rivales del juego que ocupan
   lugares vacíos o de quien perdió la conexión. Cada equipo escribe un solo texto corto (sala/arena/<arena>/<lugar>) que se pisa. El golpe lo
   decide quien pega y lo recibe el dueño del cuerpo; va repetido segundo y medio por si un envío se pierde, y se cuenta una sola vez.
   Aquí no hay preguntas, aciertos ni notas. Sin red, cada quien sigue peleando contra rivales del juego. */
import { GOLPES, vuelo as alcanceTiro } from './pelea.js';
export const CADA = 150, QUIETO = 1000, AUSENTE = 5000, REPITE = 1500;
const EST = ['libre', 'ataca', 'golpeado', 'escudo', 'roto', 'esquiva', 'carga', 'fuera'], MOV = ['', ...Object.keys(GOLPES)], N = Number, r2 = n => +(+n || 0).toFixed(2), r1 = n => +(+n || 0).toFixed(1);
/* Banderas: 1 derecha · 2 en el suelo · 4 invulnerable · 8 rival del juego */
export const escribir = (yo, seq, n, L, sal) => [seq, n, yo, L.map(q => [q.s, r2(q.x), r2(q.y), r1(q.vx), r1(q.vy), EST.indexOf(q.est), MOV.indexOf(q.mov || ''), r2(q.t), q.golpe, r1(q.dano), r1(q.carga), q.kos, q.caidas, Math.round(q.hizo), (q.dir > 0 ? 1 : 0) + (q.suelo ? 2 : 0) + (q.inv > 0 ? 4 : 0) + (q.bot ? 8 : 0), Math.round(q.escudo)].join(',')).join('~'),
  sal.map(d => d.cae !== undefined ? [d.n, 'c', d.cae, d.por].join(',') : [d.n, 'g', d.a, d.s, r1(d.dano), r1(d.emp), r1(d.esc), d.ang, d.dir, MOV.indexOf(d.mov || ''), d.mega ? 1 : 0].join(',')).join(';')].join('|');
export function leer(t) {
  const a = String(t || '').split('|'); if (a.length !== 5 || ![a[0], a[1], a[2]].every(x => Number.isFinite(N(x)) && x !== '')) return null;
  return { seq: N(a[0]), n: N(a[1]), yo: N(a[2]),
    u: a[3] ? a[3].split('~').map(x => x.split(',').map(N)).filter(b => b.length === 16 && b.every(Number.isFinite)).map(b => ({ s: b[0], x: b[1], y: b[2], vx: b[3], vy: b[4], est: EST[b[5]] || 'libre', mov: MOV[b[6]] || '', t: b[7], golpe: b[8], dano: b[9], carga: b[10], kos: b[11], caidas: b[12], hizo: b[13], dir: b[14] & 1 ? 1 : -1, suelo: !!(b[14] & 2), inv: b[14] & 4 ? 0.3 : 0, bot: !!(b[14] & 8), escudo: b[15] })) : [],
    sal: a[4] ? a[4].split(';').map(x => { const b = x.split(','); return b[1] === 'c' ? { n: N(b[0]), cae: N(b[2]), por: N(b[3]) } : { n: N(b[0]), a: N(b[2]), s: N(b[3]), dano: Math.min(60, N(b[4]) || 0), emp: Math.min(40, N(b[5]) || 0), esc: Math.min(60, N(b[6]) || 0), ang: N(b[7]) || 0, dir: N(b[8]) < 0 ? -1 : 1, mov: MOV[N(b[9])] || '', mega: b[10] === '1' }; }) : [] };
}
/* humanos(): lugares que tienen estudiante según el reparto de la sala */
export function crearRed({ arena, yo, humanos, oir, guardar, ahora = () => performance.now(), alEntrar = () => {}, alSalir = () => {}, alMarcar = () => {} }) {
  let m = null, n = -1, desde = 0, seq = Date.now() % 1e9, envio = -1e9, vuelo = 0, latido = ahora(), txt = ''; const llego = new Map(), P = new Map(), eco = [];
  const marca = (c, t) => { const k = /^L(\d)$/.exec(c); if (k && t) alMarcar(N(k[1]), t); return !!k; };      /* L<lugar>: avisos del reloj de la arena */
  const cerrar = oir(String(arena), (r, d) => { if (r === '/') { if (d && typeof d === 'object') Object.entries(d).forEach(([s, t]) => { if (!marca(s, t) && t) llego.set(N(s), t); }); alMarcar(-1); } else if (!marca(r.slice(1), d)) { const s = N(r.slice(1)); if (Number.isInteger(s) && d) llego.set(s, d); } });
  const presente = s => s === yo || (P.has(s) && P.get(s).vivo);
  function aplica(d, p) {
    if (!m || d.n !== n) return;
    for (const k of d.u) { const q = m.de(k.s); if (!q || k.s === yo) continue; if (d.yo !== k.s && presente(k.s) && humanos().has(k.s)) continue;      /* el dueño ya volvió */
      if (q.mio) { if (d.yo === k.s || d.yo < yo) { q.mio = false; q.bot = k.bot; } else continue; }
      q.dueño = d.yo; const nuevo = k.golpe !== q.golpe && k.est === 'ataca', vuela = q.suelo && !k.suelo && k.vy > 5, salio = q.est !== 'fuera' && k.est === 'fuera', volvio = q.est === 'fuera' && k.est !== 'fuera';
      Object.assign(q, { tx: k.x, ty: k.y, vx: k.vx, vy: k.vy, est: k.est, mov: k.mov, golpe: k.golpe, dano: k.dano, carga: k.carga, kos: Math.max(q.kos, k.kos), caidas: k.caidas, hizo: k.hizo, dir: k.dir, suelo: k.suelo, inv: k.inv, bot: k.bot, escudo: k.escudo }); if (nuevo || Math.abs(q.t - k.t) > 0.2 || k.est !== 'ataca') q.t = k.t;
      if (volvio || q.lejos === undefined || Math.hypot(q.x - k.x, q.y - k.y) > 4) { q.x = k.x; q.y = k.y; if (volvio) m.ev.push({ k: 'vuelve', s: q.s, x: k.x, y: k.y }); } q.lejos = 1; if (salio) q.salio = 1;
      if (nuevo) { m.ev.push({ k: 'mueve', s: q.s, mov: k.mov, pot: 1 }); if (k.mov === 'mega') m.ev.push({ k: 'mega', s: q.s }); if (k.mov === 'tiro') { const t = { id: q.s * 1e6 + k.golpe, de: q.s, tipo: q.pj, x: k.x + k.dir * 0.8, y: k.y + 0.95, vx: k.dir * 11.5, vy: 0, t: alcanceTiro(q.L), dano: 0, dir: k.dir }; m.tiros.push(t); m.ev.push({ k: 'tiro', s: q.s, ...t }); } } else if (vuela && k.est === 'libre') m.ev.push({ k: 'salto', s: q.s, x: k.x, y: k.y }); }
    for (const g of d.sal) { if (g.n <= p.visto) continue; p.visto = g.n; if (g.cae !== undefined) { const q = m.de(g.cae), a = m.de(g.por); if (!q || q.mio) continue; if (a && a.mio) a.kos++; m.ev.push({ k: 'cae', s: q.s, por: g.por, x: Math.max(-15.5, Math.min(15.5, q.x + q.vx * 0.1)), y: Math.max(-7.5, Math.min(12.5, q.y)) }); continue; }
      const q = m.de(g.s); if (!q) continue; if (q.mio) m.recibe(q, { de: g.a, ...g }); else if (g.a !== yo) m.ev.push({ k: 'golpe', s: g.s, de: g.a, x: q.x, y: q.y + 0.95, v: g.emp + g.esc * q.dano / 100, dano: g.dano, mov: g.mov, mega: g.mega, dir: g.dir }); }
  }
  return {
    presente, marcar: t => guardar(arena + '/L' + yo, t), get gente() { return [...P].filter(([, p]) => p.vivo).map(([s]) => s); },
    /* cada asalto trae su pelea; los golpes se numeran por la hora para que recargar la página no repita números */
    pelea(p, asalto) { m = p; n = asalto; desde = ahora(); eco.length = 0; txt = ''; m.n = Math.floor(m.t * 1000) + 1; m.u.forEach(q => { q.mio = q.s === yo; q.bot = q.s !== yo && !humanos().has(q.s); q.lejos = undefined; }); P.forEach(q => { q.visto = 0; }); },
    tic(dt) {
      const t = ahora(); if (t - latido > 1500) P.forEach(p => { p.t = t; }); latido = t;      /* este equipo estuvo dormido: no culpar a los demás */
      llego.forEach((x, s) => { if (s === yo) return; const d = leer(x); if (!d) return; let p = P.get(s); if (!p) P.set(s, p = { seq: d.seq, t: -1e9, vivo: false, visto: 0, n: -1 }); else if (d.seq === p.seq) return; else { p.t = t; if (!p.vivo) { p.vivo = true; alEntrar(s); } } p.seq = d.seq; if (p.n !== d.n) { p.n = d.n; p.visto = 0; } if (p.vivo) aplica(d, p); }); llego.clear();
      P.forEach((p, s) => { if (p.vivo && t - p.t > AUSENTE) { p.vivo = false; alSalir(s); } }); if (!m) return;
      /* ¿quién mueve a los que no tienen dueño? */
      const H = humanos(), jefe = Math.min(yo, ...[...P].filter(([, p]) => p.vivo).map(([s]) => s));
      for (const q of m.u) { if (q.s === yo) continue; const libre = !H.has(q.s) || (!presente(q.s) && t - desde > AUSENTE - 1000); if (libre && jefe === yo) { if (!q.mio && (q.lejos === undefined || q.dueño === undefined || q.dueño === q.s || !presente(q.dueño))) { q.mio = q.bot = true; } } else if (q.mio) { q.mio = false; q.lejos = undefined; }
        if (!q.mio && q.lejos) { q.tx += q.vx * dt; q.ty += q.suelo ? 0 : q.vy * dt; if (!q.suelo) q.vy -= 26 * dt; const k = 1 - Math.exp(-dt * 13); q.x += q.vx * dt + (q.tx - q.x) * k; q.y += (q.suelo ? 0 : q.vy * dt) + (q.ty - q.y) * k; q.t += q.est === 'ataca' || q.est === 'carga' ? dt : -dt; if (q.est === 'ataca' && GOLPES[q.mov] && q.t > GOLPES[q.mov].dur) { q.est = 'libre'; q.mov = ''; } } }
      while (m.salida.length) eco.push({ ...m.salida.shift(), hasta: t + REPITE }); while (eco.length && eco[0].hasta < t) eco.shift();
      if (t - envio >= CADA && vuelo < 4) { const L = m.u.filter(q => q.mio), c = escribir(yo, 0, n, L, eco); if (c !== txt || t - envio > QUIETO) { txt = c; envio = t; vuelo++; guardar(arena + '/' + yo, escribir(yo, ++seq, n, L, eco)).catch(() => {}).finally(() => { vuelo--; }); } }
    },
    cerrar() { cerrar(); m = null; }
  };
}
