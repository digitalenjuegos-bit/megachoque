/* Megachoque · oído de la partida: mira la escena y la página, y le dice a sonido.js quién pega, a quién y dónde, qué música toca y qué lugar es.
   Solo lee. No cambia la pelea, la sala, las preguntas ni los tiempos, y cualquier fallo de sonido se ignora. */
import { GOLPES } from './pelea.js';
import { suceso, extra, pisada, carga, prepara, ambienta, paisaje, esconder, sonar, pide } from './sonido.js';
import { musicaSala } from './musica.js';
const $ = id => document.getElementById(id), juego = $('juego'), cuerpo = document.body, jugando = () => !juego.hidden, lado = x => Math.max(-0.5, Math.min(0.5, (x || 0) / 14)), nada = f => (...a) => { try { return f(...a); } catch (e) { return undefined; } };
let pelea = null, yo = 0; const combo = new Map(), suelto = new Set();

const oye = nada((e, m, mio) => {
  yo = mio; const q = e.s !== undefined ? m.de(e.s) : null, a = e.de !== undefined ? m.de(e.de) : null, pan = lado(e.x !== undefined ? e.x : q && q.x), mia = e.s === mio, S = { k: e.k, s: e.s, de: e.de, mov: e.mov, pan, pj: q && q.pj, v: mia ? 1 : 0.5 };
  if (e.k === 'golpe') { S.pj = a && a.pj; S.herido = mia; const c = combo.get(e.de) || { n: 0, t: 0 }; c.n = m.t - c.t < 2.2 && m.t >= c.t ? c.n + 1 : 0; c.t = m.t; combo.set(e.de, c); S.combo = c.n; } if (e.k === 'tiro') S.pj = e.tipo; suceso(S);
  /* lo que juego.js no hace sonar */
  if (e.k === 'escudo') extra('comun', 'escudo', { v: mia ? 0.16 : 0.07, pan }); else if (e.k === 'rebota') extra('comun', 'rebota', { v: mia ? 0.32 : 0.18, pan, imp: 2 }); else if (e.k === 'vuelve') extra('comun', 'vuelve', { v: mia ? 0.2 : 0.07, pan });
  else if (!mia && (e.k === 'salto' || e.k === 'doble')) extra('comun', e.k, { v: 0.045, pan, imp: 0 }); else if (!mia && e.k === 'pisa') extra('comun', 'aterriza', { v: 0.06, pan, imp: 0 });
});
/* El Megachoque: la carga dura lo que de verdad dura; si lo interrumpen se corta, y el arma suena al salir */
const sigue = nada(m => { for (const q of m.u) { const en = q.est === 'ataca' && q.mov === 'mega'; if (!en) { suelto.delete(q.s); if (carga.tiene(q.s)) carga.corta(q.s); } else if (q.t >= GOLPES.mega.act[0] && !suelto.has(q.s)) { suelto.add(q.s); carga.suelta(q.s, q.pj, q.s === yo ? 1 : 0.6, lado(q.x)); } } });
addEventListener('mc-escena', e => {
  const E = e.detail, { montar, cuadro, evento } = E; prepara('comun'); let fila = Promise.resolve(); for (const id of ['dema', 'oferio', 'tica', 'subsi', 'muro', 'volta', 'nopo', 'exte']) fila = fila.then(() => prepara(id));   /* antes de que elija: 25 ms cada uno */
  E.montar = m => { pelea = m; suelto.clear(); combo.clear(); if (jugando()) m.u.forEach(q => prepara(q.pj)); return montar(m); };
  E.evento = (v, m, mio) => { if (jugando()) oye(v, m, mio); return evento(v, m, mio); };
  E.cuadro = (dt, m) => { if (jugando() && m) sigue(m); return cuadro(dt, m); };
  E.alPisar = nada((q, v) => { if (jugando() && v > 3) pisada(q.pj, q.s === yo ? 0.1 : 0.035, lado(q.x)); });
}, { once: true });

/* Música y ambiente según lo que se ve. Con sala en línea manda la música que eligió el docente */
let animo = null; const mira = nada(() => {
  const sala = !!musicaSala(), pregunta = !$('mcCapa').hidden, podio = !!document.querySelector('.podio:not([hidden])'), fin = cuerpo.classList.contains('en-final'); let a = '';
  if (!sala && !podio && !document.hidden) { if (fin) a = 'final'; else if (!jugando()) a = cuerpo.classList.contains('en-portada') ? $('mcPjCapa').hidden ? 'menu' : 'elige' : ''; else if (pide.on) a = pregunta ? 'pregunta' : pide.tenso ? 'tension' : pide.etapa % 2 ? 'pelea2' : 'pelea'; }
  animo = a; ambienta(a, pide.etapa); const ve = jugando() && pelea && !fin && !podio && (sala || pide.on); paisaje(ve ? pelea.E.id : '', pregunta ? 0.4 : 1);
});
/* En pausa o con la sala cerrada juego.js apaga la música, y el ambiente se apaga con ella */
setInterval(mira, 200); document.addEventListener('visibilitychange', () => esconder(document.hidden));

/* Al elegir: la firma del luchador, y un toque en los demás botones del menú */
const quien = () => ($('mcPjFoto').src.match(/cara-(\w+)\.webp/) || [])[1] || ''; let elegido = quien(); new MutationObserver(nada(() => { const id = quien(); if (!id || id === elegido) return; const antes = elegido; elegido = id; if (!antes) return; Promise.resolve(prepara(id)).then(() => sonar.firma(id)); })).observe($('mcPjFoto'), { attributes: true, attributeFilter: ['src'] });
document.addEventListener('click', nada(e => { const b = e.target.closest && e.target.closest('button'); if (b && !jugando() && !b.dataset.id) sonar.toque(); }));
