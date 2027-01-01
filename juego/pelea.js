/* ══════════════════════════════════════════════════════════════════════════
   MEGACHOQUE · reglas del combate. Sin pantalla, sin red y sin preguntas (se prueba con node qa/pelea-test.mjs).
   Cada luchador acumula PRESIÓN (%): mientras más tiene, más lejos sale despedido. Pierde quien sale del escenario,
   pero siempre vuelve: aquí nadie queda eliminado y nada de esto toca la nota.
   En línea cada equipo mueve solo a los suyos (u.mio); los golpes a los demás salen en m.salida (ver red.js).
   ══════════════════════════════════════════════════════════════════════════ */
export const PASO = 1 / 60, GRAV = 30, MEGA = 100, FUERA = { x: 15.5, arriba: 12.5, abajo: -7.5 }, VUELVE = 1.6, ALTO = 1.7;

/* Ocho luchadores, cada uno con una idea de Economía. Los números son relativos: 1 es lo normal */
export const LUCHADORES = [
  { id: 'dema', nombre: 'Dema', apodo: 'La Demanda', color: '#ff4d6d', lema: 'Cada golpe seguido pega más', peso: 1, vel: 1.06, salto: 1, fuerza: 0.96, alcance: 1, racha: 0.12 },
  { id: 'oferio', nombre: 'Oferio', apodo: 'La Oferta', color: '#ff9f1c', lema: 'Lento, pero sus mazazos mandan lejos', peso: 1.22, vel: 0.86, salto: 0.96, fuerza: 1.12, alcance: 1.06 },
  { id: 'tica', nombre: 'Tica', apodo: 'La Elasticidad', color: '#2ec4b6', lema: 'Sus brazos se estiran: llega más lejos', peso: 0.94, vel: 1.02, salto: 1.05, fuerza: 0.92, alcance: 1.42 },
  { id: 'subsi', nombre: 'Subsi', apodo: 'El Subsidio', color: '#4d8dff', lema: 'Propulsores: el mejor para volver', peso: 1.04, vel: 0.98, salto: 1.06, fuerza: 1, alcance: 1, sube: 1.28 },
  { id: 'muro', nombre: 'Muro', apodo: 'El Arancel', color: '#8d99ae', lema: 'Muy pesado y con el escudo más firme', peso: 1.36, vel: 0.8, salto: 0.92, fuerza: 1.12, alcance: 1.05, escudo: 1.7 },
  { id: 'volta', nombre: 'Volta', apodo: 'La Volatilidad', color: '#b15cff', lema: 'Rapidísima y ligera: sube y cae de golpe', peso: 0.9, vel: 1.2, salto: 1.1, fuerza: 1, alcance: 1.04 },
  { id: 'nopo', nombre: 'Nopo', apodo: 'El Monopolio', color: '#1fbf83', lema: 'Sin competencia, cobra caro: su golpe cargado pega más', peso: 1.14, vel: 0.92, salto: 0.98, fuerza: 1.02, alcance: 1.04, cargado: 1.4 },
  { id: 'exte', nombre: 'Exte', apodo: 'La Externalidad', color: '#a4d42e', lema: 'Afecta a terceros: su disparo atraviesa a todos', peso: 1.02, vel: 1.05, salto: 1.06, fuerza: 1.05, alcance: 1.02, terceros: 1.5 }
];
/* Cuánto vuela un disparo, en segundos */
export const vuelo = L => 1.15 * Math.sqrt(L.alcance) * (L.terceros || 1);
export const luchador = id => LUCHADORES.find(l => l.id === String(id || '').split('-')[0]) || LUCHADORES[0];

/* Golpes. dur y act en segundos; caja = [centro x hacia el frente, centro y, ancho, alto]; ang en grados (90 = arriba) */
export const GOLPES = {
  jab1: { dur: 0.24, act: [0.05, 0.12], caja: [0.85, 0.95, 1.2, 0.8], dano: 4, emp: 2.6, esc: 2, ang: 40, sigue: 'jab2' },
  jab2: { dur: 0.24, act: [0.05, 0.12], caja: [0.9, 0.95, 1.25, 0.8], dano: 4, emp: 2.8, esc: 2, ang: 40, sigue: 'jab3' },
  jab3: { dur: 0.4, act: [0.08, 0.17], caja: [1, 0.95, 1.4, 1], dano: 7, emp: 9.5, esc: 7, ang: 74, eleva: true },
  lado: { dur: 0.5, act: [0.13, 0.25], caja: [1.15, 0.9, 1.6, 1], dano: 12, emp: 8, esc: 16, ang: 36, carga: true },
  arriba: { dur: 0.46, act: [0.09, 0.24], caja: [0.15, 2, 1.7, 1.4], dano: 10, emp: 8, esc: 14, ang: 84, carga: true },
  abajo: { dur: 0.46, act: [0.08, 0.2], caja: [0, 0.35, 2.9, 0.75], dano: 9, emp: 7, esc: 12, ang: 28, carga: true, ambos: true },
  aire: { dur: 0.4, act: [0.05, 0.24], caja: [0.1, 0.9, 1.9, 1.5], dano: 8, emp: 5.4, esc: 10, ang: 44, ambos: true },
  aireLado: { dur: 0.42, act: [0.1, 0.22], caja: [1, 0.95, 1.5, 1], dano: 10, emp: 6.6, esc: 13, ang: 38 },
  aireArriba: { dur: 0.4, act: [0.07, 0.2], caja: [0, 2, 1.6, 1.2], dano: 9, emp: 6.6, esc: 12, ang: 86 },
  aireAbajo: { dur: 0.5, act: [0.13, 0.27], caja: [0.05, -0.05, 1.2, 1.1], dano: 11, emp: 6, esc: 12, ang: -72 },
  tiro: { dur: 0.44, act: [0.16, 0.17], dano: 6, tiro: true },
  embiste: { dur: 0.6, act: [0.12, 0.36], caja: [0.7, 0.9, 1.3, 1.2], dano: 10, emp: 7, esc: 12, ang: 48, empuje: 15 },
  sube: { dur: 0.55, act: [0.04, 0.34], caja: [0.1, 1.2, 1.5, 1.7], dano: 7, emp: 6, esc: 9, ang: 76, ambos: true },
  mega: { dur: 1.15, act: [0.5, 0.78], caja: [2.4, 1.1, 4.6, 2.9], dano: 26, emp: 17, esc: 22, ang: 38, mega: true }
};
export const ESPERA_CARGA = 0.75;   /* mantener el golpe hasta este tiempo lo hace 60 % más fuerte */

/* Choques económicos: a mitad del asalto cambian las reglas de todos por unos segundos */
export const CHOQUES = [
  { id: 'inflacion', nombre: 'INFLACIÓN', idea: 'Sube el nivel general: todos salen despedidos más lejos', empuje: 1.3 },
  { id: 'auge', nombre: 'AUGE', idea: 'La economía se acelera: todos se mueven más rápido', vel: 1.28 },
  { id: 'subsidio', nombre: 'SUBSIDIO', idea: 'El Estado cubre una parte del costo: cada golpe pesa menos', dano: 0.6 },
  { id: 'demanda', nombre: 'MÁS DEMANDA', idea: 'Todos buscan energía: el Megachoque se carga el doble', carga: 2.2 },
  { id: 'recesion', nombre: 'RECESIÓN', idea: 'La actividad se frena: todos se mueven más lento', vel: 0.76 },
  { id: 'impuesto', nombre: 'IMPUESTO', idea: 'Cada golpe paga su impuesto: quien pega también suma algo de presión', cobro: 0.4 },
  { id: 'productividad', nombre: 'PRODUCTIVIDAD', idea: 'Se logra más con el mismo esfuerzo: los golpes hacen más daño', dano: 1.4 },
  { id: 'escasez', nombre: 'ESCASEZ', idea: 'La energía no alcanza para todos: el Megachoque casi no se carga', carga: 0.25 },
  { id: 'transferencias', nombre: 'TRANSFERENCIAS', idea: 'El Estado apoya más a quien está peor: la presión baja poco a poco', alivio: 0.05 }
];

/* Escenarios. Las plataformas móviles salen de la hora del asalto: se ven igual en todos los equipos */
export const ESCENARIOS = [
  { id: 'bolsa', nombre: 'La Bolsa en las alturas', idea: 'Las plataformas suben y bajan como los precios', x0: -8, x1: 8, plats: [{ x: -4.7, y: 2.7, w: 3.6, dy: 0.95, per: 7 }, { x: 4.7, y: 2.7, w: 3.6, dy: 0.95, per: 7, fase: Math.PI }, { x: 0, y: 5.1, w: 3.4 }] },
  { id: 'puerto', nombre: 'Puerto de exportación', idea: 'El contenedor va y viene: así viaja lo que exportamos e importamos', x0: -7.4, x1: 7.4, plats: [{ x: 0, y: 2.8, w: 4, dx: 4.8, per: 12 }, { x: 0, y: 5.5, w: 2.8 }] },
  { id: 'feria', nombre: 'Feria de la montaña', idea: 'Muchos puestos y muchos compradores: así se forma un mercado', x0: -8.6, x1: 8.6, plats: [{ x: -5.2, y: 2.6, w: 3.4 }, { x: 5.2, y: 2.6, w: 3.4 }, { x: 0, y: 3.9, w: 3.8 }] },
  { id: 'boveda', nombre: 'Bóveda del Banco Central', idea: 'Aquí se decide la tasa de interés: si baja, prestarse dinero cuesta menos', x0: -7.8, x1: 7.8, plats: [{ x: 0, y: 2.9, w: 3.8, dy: 1, per: 9 }, { x: -5.6, y: 4.5, w: 2.8 }, { x: 5.6, y: 4.5, w: 2.8 }] },
  { id: 'islas', nombre: 'Mercado de las islas', idea: 'El mar es de todos: si nadie lo cuida, la pesca se agota', x0: -8.2, x1: 8.2, plats: [{ x: -4.6, y: 2.9, w: 3.6, dy: 0.2, per: 5 }, { x: 3.6, y: 3.1, w: 4 }, { x: -0.6, y: 5.5, w: 2.8, dx: 2, per: 11 }] }
];
export const platEn = (p, t) => { const a = p.per ? Math.sin(t * 2 * Math.PI / p.per + (p.fase || 0)) : 0; return { x: p.x + (p.dx || 0) * a, y: p.y + (p.dy || 0) * a, w: p.w }; };

export const azarDe = txt => { let h = 2166136261; for (const c of String(txt)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
const sig = Math.sign, tope = (v, a, b) => Math.max(a, Math.min(b, v)), acerca = (v, a, p) => v < a ? Math.min(a, v + p) : Math.max(a, v - p);
/* Reparte n cosas en un orden al azar que sale de la semilla: así no se repiten hasta que salieron todas */
export function orden(n, semilla) { const az = azarDe(semilla), L = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const k = Math.floor(az() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; } return L; }
const LUGAR = [-5, 5, -1.8, 1.8];

/* gente: [{ s: lugar 0–3, pj, mio, bot, carga, brio }] · dura: segundos del asalto · semilla: igual para todos los de una arena */
export function crearPelea({ gente, escenario = 0, dura = 45, semilla = 'x', suave = 1, choque: cual = -1 }) {
  const E = ESCENARIOS[escenario % ESCENARIOS.length], az = azarDe('choque' + semilla), choque = CHOQUES[cual >= 0 ? cual % CHOQUES.length : Math.floor(az() * CHOQUES.length)];
  const u = gente.map(g => nuevo(g)), m = { u, E, escenario: escenario % ESCENARIOS.length, choque, dura, t: 0, tiros: [], ev: [], salida: [], n: 1, fin: false, suave };
  function nuevo(g) { const L = luchador(g.pj); return { s: g.s, pj: L.id, L, mio: g.mio !== false, bot: !!g.bot, x: LUGAR[g.s % 4], y: 0, vx: 0, vy: 0, dir: LUGAR[g.s % 4] < 0 ? 1 : -1, suelo: true, plat: -1, saltos: 2, dano: 0, carga: Math.min(MEGA, g.carga || 0), brio: g.brio || 1, est: 'libre', t: 0, mov: '', golpe: 0, pot: 1, tocados: new Set(), inv: 1.2, escudo: 100, kos: 0, caidas: 0, hizo: 0, racha: 0, rachaT: 0, subio: false, embistio: false, ult: -1, ultT: 0, baja: 0, freno: 0, prev: {}, pide: {} }; }
  const de = s => m.u.find(q => q.s === s);
  const regla = k => m.activo && choque[k] || 1;
  const pasa = (k, a) => m.ev.push({ k, ...a });

  function empieza(q, mov, pot = 1) { q.est = 'ataca'; q.mov = mov; q.t = 0; q.pot = pot; q.golpe++; q.tocados = new Set(); q.hecho = false; pasa('mueve', { s: q.s, mov, pot }); if (mov === 'mega') { q.carga = 0; pasa('mega', { s: q.s }); } }
  /* Recibe el golpe quien es dueño del cuerpo. d: { de, dano, emp, esc, ang, dir, mov } */
  function recibe(q, d) {
    if (q.est === 'fuera' || q.inv > 0) return false;
    const a = de(d.de);
    if (q.est === 'escudo' && !d.mega) { q.escudo -= d.dano * 2.6 / (q.L.escudo || 1); q.vx += d.dir * 2.4; pasa('tapa', { s: q.s, x: q.x, y: q.y + 1 }); if (q.escudo <= 0) { q.est = 'roto'; q.t = 1.5; q.escudo = 35; pasa('rompe', { s: q.s }); } return false; }
    const dano = d.dano * regla('dano'); q.dano = Math.min(300, q.dano + dano); q.carga = Math.min(MEGA, q.carga + dano * 0.42 * regla('carga'));
    const v = (d.emp + d.esc * Math.min(2.2, q.dano / 100)) / Math.pow(q.L.peso, 0.75) * regla('empuje'), r = d.ang * Math.PI / 180;
    q.vx = Math.cos(r) * v * d.dir; q.vy = Math.sin(r) * v; if (q.suelo && q.vy < 0) q.vy = -q.vy * 0.75; if (q.vy > 0.5) q.suelo = false;
    q.est = 'golpeado'; q.t = tope(0.1 + v * 0.021, 0.14, 0.95); q.mov = ''; q.dir = -d.dir || q.dir; q.saltos = Math.max(q.saltos, 1); q.subio = false; q.embistio = false; q.ult = d.de; q.ultT = 6; q.freno = Math.min(0.16, 0.03 + dano * 0.005); if (a && a.mio) a.freno = q.freno;
    pasa('golpe', { s: q.s, de: d.de, x: q.x, y: q.y + 0.95, v, dano, mov: d.mov, mega: !!d.mega, dir: d.dir }); return true;
  }
  function acierta(a, q, G, dir) {
    const racha = a.L.racha ? Math.min(3, a.racha) * a.L.racha : 0, k = a.L.fuerza * a.brio * (1 + racha) * a.pot, d = { de: a.s, dano: +(G.dano * k * (a.bot ? m.suave : 1)).toFixed(1), emp: G.emp * (0.6 + 0.4 * k), esc: G.esc * (0.6 + 0.4 * k), ang: G.ang, dir, mov: a.mov || 'tiro', mega: !!G.mega };
    if (!q.mio) { if (q.inv > 0 || q.est === 'fuera') return; m.salida.push({ a: a.s, s: q.s, n: m.n++, ...d }); a.freno = 0.06; pasa('golpe', { s: q.s, de: a.s, x: q.x, y: q.y + 0.95, v: d.emp + d.esc * q.dano / 100, dano: d.dano, mov: d.mov, mega: d.mega, dir, lejos: true }); }
    else if (!recibe(q, d)) return;
    if (a.mio) { a.racha++; a.rachaT = 2.2; a.hizo += d.dano; if (m.activo && choque.cobro) a.dano = Math.min(300, a.dano + d.dano * choque.cobro); if (!G.mega) a.carga = Math.min(MEGA, a.carga + d.dano * 0.62 * regla('carga')); }
  }
  const llega = (a, G, q) => { const [cx, cy, w, h] = G.caja, al = a.L.alcance, dx = q.x - (a.x + a.dir * cx * al), dy = q.y + 0.85 - (a.y + cy); return Math.abs(dx) < w * al / 2 + 0.42 && Math.abs(dy) < h / 2 + 0.8; };

  function cuerpo(q, e, dt) {
    const p = q.prev, nace = k => e[k] && !p[k]; q.prev = { ...e }; if (q.freno > 0) { for (const k of ['salta', 'golpe', 'esp', 'mega']) if (nace(k)) q.pide[k] = 0.16; q.freno -= dt; return; }
    /* el botón apretado un instante antes de poder usarse no se pierde */
    for (const k of ['salta', 'golpe', 'esp', 'mega']) { if (nace(k)) q.pide[k] = 0.13; else if (q.pide[k] > 0) q.pide[k] -= dt; } const pide = k => q.pide[k] > 0 && ((q.pide[k] = 0), true);
    q.inv = Math.max(0, q.inv - dt); q.baja = Math.max(0, q.baja - dt); if (q.ultT > 0 && (q.ultT -= dt) <= 0) q.ult = -1; if (q.rachaT > 0 && (q.rachaT -= dt) <= 0) q.racha = 0; if (q.est !== 'escudo') q.escudo = Math.min(100, q.escudo + 16 * dt);
    if (q.est === 'fuera') { q.t -= dt; if (q.t <= 0) { Object.assign(q, { x: LUGAR[q.s % 4] * 0.5, y: 6.4, vx: 0, vy: 0, dano: 0, est: 'libre', inv: 2.2, saltos: 2, suelo: false, plat: -1, subio: false, embistio: false, escudo: 100 }); pasa('vuelve', { s: q.s, x: q.x, y: q.y }); } return; }
    const L = q.L, vel = 7.4 * L.vel * regla('vel'); let ex = tope(e.x || 0, -1, 1), g = GRAV;
    if (q.est === 'golpeado' || q.est === 'roto') { q.t -= dt; ex *= q.est === 'roto' ? 0 : 0.35; if (q.t <= 0) q.est = 'libre'; }
    if (q.est === 'escudo') { q.escudo -= 13 * dt; if (!e.escudo || !q.suelo) q.est = 'libre'; else if (nace('x') && Math.abs(ex) > 0.5) { q.est = 'esquiva'; q.t = 0.36; q.dir = sig(ex); q.vx = sig(ex) * 11; q.inv = 0.28; pasa('esquiva', { s: q.s }); } else if (q.escudo <= 0) { q.est = 'roto'; q.t = 1.5; q.escudo = 35; pasa('rompe', { s: q.s }); } ex = 0; }
    if (q.est === 'esquiva') { q.t -= dt; ex = 0; if (!q.suelo) { g *= 0.25; q.vy *= 0.94; } if (q.t <= 0) q.est = 'libre'; }
    if (q.est === 'carga') { q.t += dt; ex = 0; if (!e.golpe || q.t >= ESPERA_CARGA + 0.5) empieza(q, q.mov, 1 + 0.6 * (q.L.cargado || 1) * Math.min(1, q.t / ESPERA_CARGA)); }
    if (q.est === 'ataca') {
      const G = GOLPES[q.mov]; q.t += dt; if (q.suelo && q.mov !== 'embiste') ex = 0; else ex *= 0.8;
      if (q.mov === 'embiste') { ex = 0; if (q.t < G.act[1] && q.t > G.act[0]) { q.vx = q.dir * G.empuje * Math.sqrt(L.vel); q.vy = Math.max(q.vy, 0); g = 0; } }
      if (q.mov === 'mega') { ex = 0; q.vx *= 0.9; if (q.t < G.act[1]) { q.vy = 0; g = 0; } }
      if (q.t >= G.act[0] && q.t < G.act[1] + dt) {
        if (G.tiro) { if (!q.hecho) { q.hecho = true; const t = { id: q.s * 1e6 + q.golpe, de: q.s, tipo: q.pj, x: q.x + q.dir * 0.8, y: q.y + 0.95, vx: q.dir * 11.5, vy: 0, t: vuelo(L), dano: G.dano, dir: q.dir, toco: L.terceros ? new Set() : null }; m.tiros.push(t); pasa('tiro', { s: q.s, ...t }); } }
        else for (const v of m.u) if (v !== q && !q.tocados.has(v.s) && llega(q, G, v)) { q.tocados.add(v.s); acierta(q, v, G, G.ambos ? sig(v.x - q.x) || q.dir : q.dir); }
      }
      if (G.sigue && q.t > G.act[1] && pide('golpe')) { if (ex || e.x) q.dir = sig(e.x) || q.dir; empieza(q, G.sigue); }
      else if (q.t >= G.dur) { q.est = 'libre'; q.mov = ''; }
    }
    const libre = q.est === 'libre';
    if (libre) {
      if (Math.abs(ex) > 0.2 && q.suelo) q.dir = sig(ex);
      if (q.carga >= MEGA && pide('mega')) { if (ex) q.dir = sig(ex); empieza(q, 'mega'); }
      else if (pide('esp')) { if (e.arriba && !q.subio) { q.subio = true; if (ex) q.dir = sig(ex); q.vy = 15.6 * (L.sube || 1); q.vx = ex * 5; q.suelo = false; empieza(q, 'sube'); } else if (!e.arriba && Math.abs(ex) > 0.3 && !q.embistio) { q.dir = sig(ex); q.embistio = !q.suelo; empieza(q, 'embiste'); } else if (!e.arriba) { empieza(q, 'tiro'); } }
      else if (pide('golpe')) { if (Math.abs(ex) > 0.3) q.dir = q.suelo ? sig(ex) : q.dir;
        if (q.suelo) { const mov = e.arriba ? 'arriba' : e.abajo ? 'abajo' : Math.abs(ex) > 0.3 ? 'lado' : 'jab1'; if (GOLPES[mov].carga) { q.est = 'carga'; q.mov = mov; q.t = 0; } else empieza(q, mov); }
        else { if (Math.abs(ex) > 0.3 && sig(ex) !== q.dir) q.dir = sig(ex); empieza(q, e.arriba ? 'aireArriba' : e.abajo ? 'aireAbajo' : Math.abs(ex) > 0.3 ? 'aireLado' : 'aire'); } }
      else if (e.escudo && q.suelo && q.escudo > 12) { q.est = 'escudo'; pasa('escudo', { s: q.s }); }
      else if (nace('escudo') && !q.suelo && !q.esquivo) { q.esquivo = true; q.est = 'esquiva'; q.t = 0.34; q.inv = 0.3; q.vx = ex * 8; q.vy = e.arriba ? 7 : 1; pasa('esquiva', { s: q.s }); }
    }
    if ((q.est === 'libre' || q.est === 'escudo') && (q.pide.salta > 0)) { if (e.abajo && q.suelo && q.plat >= 0) { q.pide.salta = 0; q.baja = 0.24; q.suelo = false; q.plat = -1; } else if (q.saltos > 0) { q.pide.salta = 0; q.vy = (q.suelo ? 13.4 : 12.4) * Math.sqrt(L.salto); pasa(q.suelo ? 'salto' : 'doble', { s: q.s, x: q.x, y: q.y }); q.saltos--; q.suelo = false; q.plat = -1; q.est = 'libre'; if (ex) q.dir = sig(ex); } }
    if (!e.salta && q.vy > 6 && q.est === 'libre' && p.salta) q.vy *= 0.62;   /* soltar pronto: salto corto */
    /* movimiento */
    if (q.est === 'golpeado') { q.vx *= 1 - 1.1 * dt; q.vx += ex * 9 * dt; g *= 0.82; } else if (q.est !== 'esquiva' && !(q.mov === 'embiste' && q.est === 'ataca')) q.vx = acerca(q.vx, ex * vel * (q.est === 'ataca' && q.suelo ? 0.2 : 1), (q.suelo ? 62 : 34) * dt);
    q.vy -= g * dt; if (q.est !== 'golpeado') q.vy = Math.max(q.vy, e.abajo && q.vy < 0 && !q.suelo ? -20 : -14.5);
    const y0 = q.y, plats = m.E.plats.map(P => platEn(P, m.t)), antes = m.E.plats.map(P => platEn(P, m.t - dt));
    if (q.suelo && q.plat >= 0) { q.x += plats[q.plat].x - antes[q.plat].x; q.y = plats[q.plat].y; q.vy = 0; }
    q.x += q.vx * dt; if (!(q.suelo && q.plat >= 0)) q.y += q.vy * dt;
    /* suelo y plataformas */
    const enPiso = q.x > m.E.x0 - 0.25 && q.x < m.E.x1 + 0.25; let toca = false;
    if (q.suelo && q.plat >= 0) { const P = plats[q.plat]; if (Math.abs(q.x - P.x) <= P.w / 2 + 0.2) toca = true; else { q.suelo = false; q.plat = -1; } }
    else if (enPiso && q.y <= 0 && y0 >= -0.35 && q.vy <= 0) { toca = true; cae(q, 0, -1); }
    else if (enPiso && q.y < 0 && q.y > -3 && y0 < -0.35) { /* bajo el borde: la pared no deja atravesar la isla */ q.x = q.x > 0 ? m.E.x1 + 0.26 : m.E.x0 - 0.26; q.vx = 0; }
    else if (q.vy <= 0 && q.baja <= 0) plats.forEach((P, i) => { if (!toca && Math.abs(q.x - P.x) <= P.w / 2 + 0.2 && y0 >= antes[i].y - 0.06 && q.y <= P.y) { toca = true; cae(q, P.y, i); } });
    if (!toca && q.suelo) { q.suelo = false; q.plat = -1; } if (q.suelo) { if (q.est !== 'golpeado') { q.saltos = 2; q.subio = false; q.embistio = false; q.esquivo = false; } } else q.saltos = Math.min(q.saltos, 1);
    if (Math.abs(q.x) > FUERA.x || q.y < FUERA.abajo || q.y > FUERA.arriba) sale(q);
  }
  function cae(q, y, plat) { const v = -q.vy; q.y = y; if (q.est === 'golpeado' && v > 9) { q.vy = v * 0.42; q.suelo = false; pasa('rebota', { s: q.s, x: q.x, y }); return; } if (!q.suelo) { pasa('pisa', { s: q.s, x: q.x, y, v }); if (q.est === 'ataca' && /^aire/.test(q.mov)) { q.est = 'libre'; q.mov = ''; } } q.vy = 0; q.suelo = true; q.plat = plat; }
  function sale(q) { const por = q.ult; q.caidas++; pasa('cae', { s: q.s, por, x: tope(q.x, -FUERA.x, FUERA.x), y: tope(q.y, FUERA.abajo, FUERA.arriba), mio: q.mio }); const a = de(por); if (a && a !== q) { if (a.mio) a.kos++; m.salida.push({ cae: q.s, por, n: m.n++, a: q.s }); } else m.salida.push({ cae: q.s, por: -1, n: m.n++, a: q.s }); Object.assign(q, { est: 'fuera', t: VUELVE, vx: 0, vy: 0, mov: '', ult: -1, inv: 0, suelo: false }); }

  m.de = de; m.recibe = recibe;
  m.paso = (dt, mandos = {}) => {
    if (m.fin) return; m.t += dt; const act = m.t > dura * 0.4 && m.t < dura * 0.8; if (act !== !!m.activo) { m.activo = act; pasa('choque', { on: act }); }
    if (act && choque.alivio) for (const q of m.u) if (q.mio && q.est !== 'fuera') q.dano = Math.max(0, q.dano * (1 - choque.alivio * dt));
    for (const q of m.u) if (q.mio) cuerpo(q, mandos[q.s] || {}, dt); else if (q.freno > 0) q.freno -= dt;
    for (const t of m.tiros) { t.t -= dt; t.x += t.vx * dt; t.y += t.vy * dt; const a = de(t.de); if (a && a.mio) for (const v of m.u) if (v !== a && v.est !== 'fuera' && v.inv <= 0 && !(t.toco && t.toco.has(v.s)) && Math.abs(v.x - t.x) < 0.75 && Math.abs(v.y + 0.85 - t.y) < 0.95) { acierta({ ...a, set freno(x) {}, mov: 'tiro', pot: 1, set racha(x) { a.racha = x; }, get racha() { return a.racha; }, set rachaT(x) { a.rachaT = x; }, set dano(x) { a.dano = x; }, get dano() { return a.dano; }, set hizo(x) { a.hizo = x; }, get hizo() { return a.hizo; }, set carga(x) { a.carga = x; }, get carga() { return a.carga; } }, v, { dano: t.dano, emp: 4, esc: 5, ang: 34 }, t.dir); if (t.toco) { t.toco.add(v.s); continue; } t.t = 0; break; } if (t.t <= 0) pasa('apaga', { x: t.x, y: t.y, tipo: t.tipo }); }
    m.tiros = m.tiros.filter(t => t.t > 0);
    if (m.t >= dura) { m.fin = true; pasa('fin'); }
  };
  return m;
}
/* Puntos de un asalto: solo podio, nunca nota. Los golpes pesan poco frente a los aciertos (ver ACIERTO en juego.js) */
export const puntosDe = q => Math.min(20, q.kos * 5) + Math.min(5, Math.floor(q.hizo / 30));
