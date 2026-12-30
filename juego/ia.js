/* Rivales manejados por el juego. Usan los mismos mandos que una persona. nivel: 0 suave · 1 normal · 2 difícil */
import { MEGA } from './pelea.js';
const NIV = [{ piensa: [0.34, 0.6], ataca: 0.42, tapa: 0.05, mega: 0.35 }, { piensa: [0.2, 0.38], ataca: 0.62, tapa: 0.16, mega: 0.65 }, { piensa: [0.1, 0.22], ataca: 0.82, tapa: 0.3, mega: 0.92 }];
export function crearIA(nivel = 1, azar = Math.random) {
  const N = NIV[nivel] || NIV[1], C = new Map();
  return (m, q, dt) => {
    let c = C.get(q.s); if (!c) C.set(q.s, c = { t: azar() * 0.4, e: {}, fin: 0, meta: -1 }); const e = c.e; c.t -= dt; if (c.fin > 0 && (c.fin -= dt) <= 0) { e.golpe = e.esp = e.salta = e.mega = e.escudo = false; e.arriba = e.abajo = false; }
    if (q.est === 'fuera') return c.e = {};
    /* fuera del borde: volver manda sobre todo */
    const lejos = q.x < m.E.x0 - 0.1 || q.x > m.E.x1 + 0.1; if (lejos && !q.suelo) { e.x = q.x > 0 ? -1 : 1; e.escudo = e.abajo = e.mega = false; if (q.vy < 1.5 && q.y < 1.6) { if (q.saltos > 0) { e.salta = !e.salta; e.esp = e.arriba = false; } else if (!q.subio) { e.salta = false; e.arriba = true; e.esp = !e.esp; } } else e.salta = q.vy > 0; c.t = 0.05; c.fin = 0; return e; }
    if (c.t > 0) return e; c.t = N.piensa[0] + azar() * (N.piensa[1] - N.piensa[0]);
    const v = m.u.filter(o => o !== q && o.est !== 'fuera'); if (!v.length) { e.x = 0; return e; }
    let o = v.find(k => k.s === c.meta); if (!o || azar() < 0.18) { o = v.sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y) + (azar() - 0.5) * 5)[0]; c.meta = o.s; }
    const dx = o.x - q.x, dy = o.y - q.y, ax = Math.abs(dx), d = Math.sign(dx) || 1; Object.assign(e, { x: 0, golpe: false, esp: false, salta: false, escudo: false, mega: false, arriba: false, abajo: false });
    if (q.carga >= MEGA && ax < 4.2 && ax > 0.4 && Math.abs(dy) < 1.6 && o.inv <= 0 && azar() < N.mega) { e.x = d; e.mega = true; c.fin = 0.12; return e; }
    if (o.est === 'ataca' && ax < 2 && q.suelo && azar() < N.tapa) { e.escudo = true; c.fin = 0.35; return e; }
    if (ax < 1.7 * q.L.alcance && Math.abs(dy) < 1.5 && azar() < N.ataca) { if (Math.sign(dx) !== q.dir || azar() < 0.45) e.x = d; e.golpe = true; if (dy > 0.9) e.arriba = true; else if (azar() < 0.15) e.abajo = true; c.fin = azar() < 0.25 && o.dano > 60 ? 0.5 : 0.09; return e; }
    if (dy > 1.4 && ax < 1.6 && azar() < N.ataca) { if (q.suelo) e.salta = true; else { e.arriba = true; e.golpe = true; } c.fin = 0.2; e.x = d * 0.5; return e; }
    if (ax > 3 && ax < 8 && Math.abs(dy) < 1 && azar() < 0.3) { e.esp = true; if (azar() < 0.4) e.x = d; else q.dir = q.suelo ? d : q.dir; c.fin = 0.1; return e; }
    e.x = d * (q.x + d * 1.5 > m.E.x1 || q.x + d * 1.5 < m.E.x0 ? (o.suelo ? 1 : 0) : 1); if (dy > 1.2 && azar() < 0.6) { e.salta = true; c.fin = 0.22; } else if (dy < -1.2 && q.plat >= 0) { e.abajo = true; e.salta = true; c.fin = 0.1; }
    return e;
  };
}
