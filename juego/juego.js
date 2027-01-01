/* ══════════════════════════════════════════════════════════════════════════
   MEGACHOQUE · flujo de la partida: portada, asaltos (preguntas, pelea, resultado), arena en vivo y cierre.
   La nota la lleva la base (base/estudiante.js) y sale solo de los aciertos. Las reglas de la pelea están en pelea.js, la arena
   en red.js y el dibujo en escena.js. Perder una pelea nunca quita preguntas; las que falten se responden al final.
   ══════════════════════════════════════════════════════════════════════════ */
import { crearVelocidad } from '../base/velocidad.js';
import { iniciarEvaluacion } from '../base/estudiante.js';
import { podioEnJuego } from '../base/podio.js';
import { dormirOculto } from '../base/pulso.js';
import { entrarSala, salidaComun, avisoCerrada } from '../base/sala.js';
import { tarjetaSala, relojSala } from '../base/sala-hud.js';
import { avisoTiempo } from '../base/candado.js';
import { avisoPlazo } from '../base/tareas.js';
import { LS } from '../base/config.js';
import * as Store from '../base/store.js';
import { sonar, alternarMudo, estaMudo, musica, volumen, ponerVolumen } from './sonido.js';
import { oirSala, musicaSala, nivelSala } from './musica.js';
import { prefs, alCambiar, abrirAjustes, ajustesAbiertos, teclas, rotulo } from './ajustes.js';
import { LUCHADORES, luchador, crearPelea, puntosDe, azarDe, orden, PASO, MEGA, ESCENARIOS, CHOQUES } from './pelea.js';
import { crearIA } from './ia.js';
import { crearRed } from './red.js';
import { leerLugar, arena, puestos, TONOS, horario, escribirMarca, leerMarca } from './arenas.js';
import { crearEscena } from './escena.js';

const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const foto = p => new URL('./podio/cara-' + p + '.webp', import.meta.url).href, pon = (e, t) => { if (e.textContent !== t) e.textContent = t; };
document.body.classList.toggle('tactil', matchMedia('(pointer: coarse)').matches); const tocable = () => document.body.classList.contains('tactil');
export const ACIERTO = 20;   /* puntos por acierto; una pelea da 25 como máximo */

/* ══════════ Portada ══════════ */
let elegido = luchador(localStorage.getItem(LS + 'pj') || LUCHADORES[Math.floor(Math.random() * LUCHADORES.length)].id).id;
function elegir(id) { elegido = luchador(id).id; localStorage.setItem(LS + 'pj', elegido); const p = luchador(elegido); $('mcPjFoto').src = foto(p.id); $('mcPjNombre').textContent = p.nombre + ', ' + p.apodo; $('mcPjLema').textContent = p.lema; [...$('mcPjs').children].forEach(b => { const s = b.dataset.id === elegido; b.classList.toggle('sel', s); b.setAttribute('aria-pressed', s); }); if (portada && m) demo(); }
let E3 = null, m = null, portada = true, pausado = false, estabaEnPausa = false, ultimo = performance.now(), acum = 0, iaD = null;
LUCHADORES.forEach(p => { const b = el('button'), i = el('img'); b.type = 'button'; b.dataset.id = p.id; b.style.setProperty('--c', p.color); i.src = foto(p.id); i.alt = ''; b.append(i, el('b', null, p.nombre + ', ' + p.apodo), el('small', null, p.lema)); b.addEventListener('click', () => elegir(p.id)); $('mcPjs').append(b); }); elegir(elegido);
for (const [a, c] of [['mcPj', 'mcPjCapa'], ['mcComo', 'mcComoCapa']]) $(a).addEventListener('click', () => { $(c).hidden = false; }); $('mcPjListo').addEventListener('click', () => { $('mcPjCapa').hidden = true; }); $('mcComoCerrar').addEventListener('click', () => { $('mcComoCapa').hidden = true; });
const aplicarAjustes = () => { document.body.classList.toggle('mc-grande', !!prefs.grande); if (E3) E3.movimiento = prefs.movimiento; document.querySelectorAll('[data-tecla]').forEach(td => { td.textContent = rotulo(td.dataset.tecla); }); };
const verAjustes = () => abrirAjustes($('mcAjCapa'), $('mcAjCard'), { volumen, ponerVolumen, probar: () => sonar.prueba() }); $('mcAj').addEventListener('click', verAjustes); alCambiar(aplicarAjustes); aplicarAjustes();
/* Detrás de los botones pelean los luchadores del juego: solo adorno */
let vueltaD = 0; function demo() { const o = LUCHADORES.map(l => l.id).filter(x => x !== elegido).sort(() => Math.random() - 0.5); m = crearPelea({ gente: [elegido, ...o.slice(0, 3)].map((pj, s) => ({ s, pj, bot: true, carga: s ? 45 : 80 })), escenario: vueltaD++, dura: 40, semilla: 'd' + Math.random() }); iaD = crearIA(2); if (E3) E3.montar(m); }
const escenaLista = crearEscena($('mcEscena'), { calidad: 'auto', efk: true }).then(async e => { await e.calienta(); E3 = e; aplicarAjustes(); if (portada) demo(); }).catch(e => { console.warn('Escena 3D no disponible:', e.message); });
function cuadroPortada(now) { if (!portada) return; const dt = Math.min(0.05, (now - ultimo) / 1000); ultimo = now; if (E3 && m && !document.hidden) { const r = dt * E3.ritmo, e = {}; for (const q of m.u) e[q.s] = iaD(m, q, r); m.paso(r, e); for (const v of m.ev.splice(0)) E3.evento(v, m, 0); if (m.fin) demo(); E3.cuadro(dt, m); } requestAnimationFrame(cuadroPortada); }
requestAnimationFrame(cuadroPortada);

/* ══════════ Inicio (la base) y sala ══════════ */
const sesion = await iniciarEvaluacion({ raiz: $('inicio'),
  reglasExtra: 'Cada asalto empieza con una pregunta y enseguida peleas; a veces llega otra a media pelea. En la sala, todos tienen 15 segundos para responder y pelean a la vez; si no alcanzas, esa pregunta te vuelve a salir. Acertar carga tu Megachoque, el golpe más fuerte. Si te lanzan fuera del escenario, regresas enseguida: nadie queda eliminado y nunca pierdes preguntas.',
  alAbrirDocente: () => { estabaEnPausa = pausado; pausado = true; }, alCerrarDocente: () => { pausado = estabaEnPausa; ultimo = performance.now(); } });
if (!sesion.tarea) oirSala({ ada: sesion.examen.codigo, curso: sesion.estudiante.curso, prueba: sesion.prueba }).catch(() => {});
const N = sesion.preguntas.length, previo = sesion.estadoGuardado, quien = luchador(previo && previo.personaje || elegido).id;
const sala = sesion.tarea ? null : await entrarSala({ sesion, personaje: quien }), comun = !!(sala && !sala.solo);
await Promise.race([escenaLista, new Promise(r => setTimeout(r, 15000))]);
const respondidas = new Set(sesion.respondidas.map(a => a.pos)), aj = sesion.ajustes, POR = Number(aj.porasalto) || (N > 10 ? 2 : 1), DURA = Number(aj.asalto) || 45, R = Math.max(1, Math.ceil(N / POR)), NIVEL = { suave: 0, normal: 1, dificil: 2 }[aj.rivales] ?? 1;
/* Reloj común de la sala: preguntas, pelea y resultado, igual para todos los equipos */
const LIMITE = 15, LEE = LIMITE + 1 /* segundos para responder, iguales para todos: ver horario() en arenas.js */, SALE = 6, CICLO = LEE + DURA + SALE;
const llave = comun ? 'S' + sala.id : previo && previo.llave && previo.llave[0] === 'P' ? previo.llave : 'P' + Math.random().toString(36).slice(2, 10);
let st = Object.assign({ personaje: quien, puntos: 0, combate: 0, racha: 0, mejor: 0, kos: 0, caidas: 0, ganados: 0, peleas: 0, tiempoMs: 0, asalto: 0, rn: -1, rq: 0, carga: 0, contado: -1, final: false, dejo: false }, previo || {});
if (st.llave !== llave || st.N !== N || st.POR !== POR) Object.assign(st, { puntos: comun ? 0 : st.puntos, combate: comun ? 0 : st.combate, asalto: 0, rn: -1, rq: 0, carga: 0, contado: -1, final: false, dejo: false, llegada: 0 }); Object.assign(st, { llave, N, POR }); if (!E3) st.dejo = true;   /* sin gráficos 3D, se responde igual */
portada = false; m = null; $('portada').hidden = true; $('mcComoCapa').hidden = $('mcPjCapa').hidden = $('mcAjCapa').hidden = true; document.body.classList.remove('en-portada'); $('juego').hidden = false; if (E3) { E3.lento = !comun; }

let cerrada = false, terminado = false, mirando = false, enCuenta = comun && sala.salida, vista = null, mio = null, red = null, seguir = null, botones = null, nota = 0, fase = '', asal = -1, faseT = 0, finPide = false, ultimoSeg = -1;
const gente = new Map();   /* lugar → { nombre, personaje } de los estudiantes de esta arena */
const yoS = () => mio ? mio.s : 0, yo = () => m && m.de(yoS());
const guardar = () => { if (!terminado) sesion.guardarEstado(st); }, vel = crearVelocidad({ sesion, st, guardar });   /* solo para el ranking, nunca para la nota */
const quedan = () => N - respondidas.size, final = () => st.final || st.dejo;

/* ══════════ Controles ══════════ */
const tec = new Set(), pal = { x: 0, y: 0 }, capa = $('mcCapa'), card = $('mcCard'), abierta = () => !capa.hidden, enJuego = () => !abierta() && !pausado && !mirando && !cerrada && !terminado;
addEventListener('keydown', e => { if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || $('juego').hidden) return;
  if (ajustesAbiertos() || !$('mcComoCapa').hidden) { if (e.code === 'Escape') { $('mcAjCapa').hidden = $('mcComoCapa').hidden = true; } return; }
  if (abierta()) { if (botones && /^(Digit|Numpad)[1-4]$/.test(e.code) && !e.repeat && performance.now() - nota > LEER) { const b = botones[+e.code.slice(-1) - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } } else if (seguir && e.code === 'Enter' && !e.repeat && document.activeElement !== seguir) { e.preventDefault(); seguir.click(); } return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) menu(); return; } const k = teclas()[e.code]; if (k && enJuego()) { e.preventDefault(); tec.add(k); } });
addEventListener('keyup', e => { const k = teclas()[e.code]; if (k) tec.delete(k); }); addEventListener('blur', () => tec.clear());
$('mcTactil').querySelectorAll('button').forEach(b => { const k = b.dataset.k, si = e => { e.preventDefault(); if (enJuego()) { tec.add(k); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) {} } }, no = () => { tec.delete(k); b.classList.remove('on'); }; b.addEventListener('pointerdown', si); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, no)); b.addEventListener('contextmenu', e => e.preventDefault()); });
{ const P = $('mcPalanca'), bola = P.firstElementChild; let id = null, x0 = 0, y0 = 0; const fin = () => { id = null; pal.x = pal.y = 0; bola.style.transform = ''; bola.style.left = bola.style.bottom = ''; };
  P.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { P.setPointerCapture(id); } catch (x) {} const r = P.getBoundingClientRect(); x0 = Math.max(66, e.clientX - r.left); y0 = e.clientY; bola.style.left = x0 + 'px'; bola.style.bottom = Math.max(66, r.bottom - e.clientY) + 'px'; x0 += r.left; }); P.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let dx = (e.clientX - x0) / 46, dy = (y0 - e.clientY) / 46; const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; } pal.x = dx; pal.y = dy; bola.style.transform = 'translate(' + dx * 34 + 'px,' + -dy * 34 + 'px)'; }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => P.addEventListener(n, fin)); }
addEventListener('touchstart', () => document.body.classList.add('tactil'), { once: true, passive: true });
const mandos = () => ({ x: Math.abs(pal.x) > 0.28 ? Math.sign(pal.x) * Math.min(1, Math.abs(pal.x) * 1.4) : (tec.has('der') ? 1 : 0) - (tec.has('izq') ? 1 : 0), salta: tec.has('salta') || tec.has('sube'), arriba: tec.has('sube') || pal.y > 0.55, abajo: tec.has('baja') || pal.y < -0.55, golpe: tec.has('golpe'), esp: tec.has('esp'), escudo: tec.has('escudo'), mega: tec.has('mega') });
const verMudo = () => { $('mcMudo').textContent = estaMudo() ? '🔇' : '🔊'; }; verMudo(); $('mcMudo').addEventListener('click', e => { alternarMudo(); verMudo(); e.currentTarget.blur(); }); $('mcPausa').addEventListener('click', e => { e.currentTarget.blur(); menu(); });
function menu() {
  if (!enJuego() || enCuenta || fase === 'cierre') return; tec.clear(); botones = null; card.textContent = ''; card.classList.remove('resp', 'quieta'); const f = el('div', 'mc-menu'), b = (t, c, g) => { const x = el('button', 'ev-btn ' + c, t); x.type = 'button'; x.addEventListener('click', g); f.append(x); return x; }, cierra = () => { capa.hidden = true; seguir = null; menuA = false; ultimo = performance.now(); }; menuA = true;
  card.append(el('h2', null, comun ? 'MENÚ · la pelea sigue' : 'PAUSA')); seguir = b('SEGUIR JUGANDO ▸', 'verde', cierra); b('CÓMO JUGAR', 'azul', () => { $('mcComoCapa').hidden = false; }); b('AJUSTES', 'azul', verAjustes);
  b(quedan() ? 'DEJAR LAS PELEAS Y RESPONDER LO QUE FALTA (' + quedan() + ')' : 'TERMINAR Y VER MI RESULTADO', 'gris', () => { cierra(); contar(); st.dejo = true; guardar(); }); f.append(el('p', 'mc-nota', 'Dejar las peleas no baja tu nota: sale solo de tus aciertos.')); card.append(f); capa.classList.remove('vivo'); capa.hidden = false; guardar();
}
let menuA = false;

/* ══════════ Preguntas ══════════ */
/* Quien venía peleando no responde sin querer: la tarjeta ignora clics, toques y teclas un instante */
const LEER = 800; let quietaT = 0, toco = 0; addEventListener('pointerdown', () => { toco = performance.now(); }, true); const quieta = ms => { card.classList.add('quieta'); clearTimeout(quietaT); quietaT = setTimeout(() => card.classList.remove('quieta'), ms); };
/* Una sola pregunta antes de pelear; si el asalto lleva otra, llega a media pelea, junto con el choque económico */
const MEDIA = 0.4, tocan = () => fase === 'lee' || (fase === 'pelea' && m && m.t < DURA * MEDIA) ? 1 : POR;
/* en la sala, una por turno; la que se quedó sin responder a tiempo vuelve al final y nunca se pierde */
const pendientes = () => (final() ? quedan() : comun ? (turno >= 0 && st.turno !== turno ? Math.min(quedan(), 1) : 0) : Math.min(quedan(), Math.max(0, tocan() - (st.rn === asal ? st.rq : 0))));
function abrirPregunta() {
  if (abierta() || terminado || cerrada || enCuenta) return; const faltan = sesion.preguntas.filter(x => !respondidas.has(x.pos)), p = faltan.find(x => !(st.luego || []).includes(x.pos)) || faltan[0]; if (!p) return;
  tec.clear(); seguir = null; card.textContent = ''; nota = performance.now(); const ops = el('div', 'mc-ops'), carga = !final(), veloz = vel.reloj(p.pos); abre = p.pos; limite = comun && carga ? el('span', 'mc-lim') : null; if (limite) veloz.hidden = true;
  botones = p.options.map((o, i) => { const b = el('button', 'mc-op'); b.type = 'button'; b.append(el('b', null, 'ABCD'[i]), el('span', null, o)); b.addEventListener('click', e => { if (e.isTrusted && (performance.now() - nota < LEER || (e.detail > 0 && toco < nota + LEER))) return; responder(p, i); }); ops.append(b); return b; });
  card.append(limite || '', veloz, el('h2', null, (carga ? (fase === 'pelea' ? 'A MEDIA PELEA · ' : 'ASALTO ' + (asal + 1) + ' · ') : '') + 'PREGUNTA ' + (respondidas.size + 1) + ' DE ' + N), el('p', 'mc-q', p.q), ops); capa.classList.toggle('vivo', comun && fase === 'pelea'); capa.hidden = false; card.classList.remove('resp'); card.scrollTop = 0; quieta(LEER);
}
function responder(p, i) {
  if (cerrada || terminado || respondidas.has(p.pos)) return; const r = vel.contar(() => sesion.responder(p.pos, i)), pelea = !final(); respondidas.add(p.pos); st.racha = r.ok ? st.racha + 1 : 0; st.mejor = Math.max(st.mejor || 0, st.racha); (r.ok ? sonar.acierto : sonar.fallo)();
  if (r.ok) st.puntos += ACIERTO; if (pelea) { if (comun) st.turno = turno; if (st.rn !== asal) Object.assign(st, { rn: asal, rq: 0, carga: 0 }); st.rq++; if (r.ok) { st.carga = MEGA; const q = yo(); if (q) { q.carga = Math.max(q.carga, st.carga); q.brio = 1 + 0.04 * Math.min(3, st.racha); } } }
  botones.forEach((b, k) => { b.disabled = true; if (k === r.correctaIdx) b.classList.add('ok'); else if (k === i) b.classList.add('bad'); });
  card.append(el('p', 'mc-fb' + (r.ok ? '' : ' bad'), r.ok ? '¡Correcto!' + (pelea ? ' Tu Megachoque está listo: úsalo con ' + (tocable() ? 'el botón MEGA' : rotulo('mega')) + '.' : '') : 'No era esa. La correcta es la ' + 'ABCD'[r.correctaIdx] + '.' + (pelea ? ' Carga tu Megachoque dando golpes.' : ''))); if (r.explicacion) card.append(el('p', 'mc-exp', r.explicacion.replace(/\*\*/g, '')));
  guardar(); hud(); const fila = el('div', 'ev-row mc-sigue'), mas = pendientes() > 0; seguir = el('button', 'ev-btn verde', mas ? 'SIGUIENTE ▸' : final() ? 'VER MI RESULTADO ▸' : fase === 'pelea' ? '¡A SEGUIR PELEANDO! ▸' : '¡A PELEAR! ▸'); seguir.type = 'button'; seguir.addEventListener('click', cerrarPregunta); fila.append(seguir); card.append(fila); { const s = seguir; setTimeout(() => { if (seguir === s && abierta()) s.focus({ preventScroll: true }); }, 1500); } card.classList.add('resp'); card.scrollTop = 0; quieta(450); botones = null; nota = performance.now();
}
let turno = -1, limite = null, abre = -1;   /* turno: qué pregunta de la sala está en curso; −1, ninguna */
function seAcabo() {   /* pasaron los 15 segundos: la pelea sigue para todos */
  if (!abierta() || !botones) return; botones = null; st.luego = [...(st.luego || []).filter(x => x !== abre), abre]; capa.hidden = true; tec.clear(); avisar('Se acabó el tiempo. Esa pregunta te vuelve a salir más adelante.', 3200); guardar();
}
function cerrarPregunta() { capa.hidden = true; seguir = null; tec.clear(); ultimo = performance.now(); if (pendientes() > 0) abrirPregunta(); else if (fase === 'pelea') { const q = yo(); if (q) q.inv = Math.max(q.inv, 1.5); } }

/* ══════════ Letreros y marcador ══════════ */
let avT = 0, caT = 0; function avisar(t, ms = 2600) { const a = $('mcAviso'); a.textContent = t; a.classList.add('show'); clearTimeout(avT); avT = setTimeout(() => a.classList.remove('show'), ms); }
function cartel(arriba, t, abajo = '', ms = 1500) { const c = $('mcCartel'), [a, b, p] = c.children; a.textContent = arriba; b.textContent = t; p.textContent = abajo; p.hidden = !abajo; c.classList.toggle('largo', t.length > 13); c.classList.add('show'); clearTimeout(caT); caT = setTimeout(() => c.classList.remove('show'), ms); }
const nombreDe = q => q.s === yoS() ? 'TÚ' : gente.has(q.s) ? gente.get(q.s).nombre : q.L.nombre;
/* blanco, amarillo, naranja, rojo y vino, según la presión */
const tinte = d => { const E = [[0, 255, 255, 255], [35, 255, 226, 110], [75, 255, 148, 40], [120, 240, 50, 24], [200, 150, 10, 30]]; let i = 1; while (i < 4 && d > E[i][0]) i++; const a = E[i - 1], b = E[i], k = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0]))); return 'rgb(' + [1, 2, 3].map(j => Math.round(a[j] + (b[j] - a[j]) * k)) + ')'; };
let cuentaPie = 0, placas = []; function armarPlacas() { $('mcNombres').textContent = ''; placas = m.u.map(q => { const d = el('div', 'mc-placa' + (q.s === yoS() ? ' yo' : '')), c = el('div', 'cara'), i = el('img'), p = el('div', 'pct'), n = el('div', 'nom'), k = el('div', 'car'), t = el('div', q.s === yoS() ? 'yo' : ''); d.style.setProperty('--c', TONOS[q.s]); t.style.setProperty('--c', TONOS[q.s]); i.src = foto(q.pj); i.alt = ''; c.append(i); p.append('0', el('small', null, '.0%')); n.append(el('span'), el('em')); k.append(el('i')); d.append(c, p, n, k); $('mcNombres').append(t); return { q, d, p, n, k: k.firstChild, t, dano: 0 }; }); $('mcPlacas').replaceChildren(...placas.map(x => x.d)); }
function hud() {
  pon($('mcPuntos'), String(st.puntos)); pon($('mcPreg'), respondidas.size + ' / ' + N); if (!m) return;
  for (const x of placas) { const q = x.q, v = q.dano.toFixed(1).split('.'); if (q.dano !== x.dano) { if (q.dano > x.dano + 0.5) { x.d.classList.remove('dolor'); void x.d.offsetWidth; x.d.classList.add('dolor'); } x.dano = q.dano; pon(x.p.firstChild, v[0]); pon(x.p.lastChild, '.' + v[1] + '%'); x.d.style.setProperty('--p', tinte(q.dano)); } pon(x.n.firstChild, nombreDe(q)); pon(x.n.lastChild, q.kos ? q.kos + ' KO' : ''); x.k.style.width = q.carga + '%'; x.d.classList.toggle('llena', q.carga >= MEGA); x.d.classList.toggle('fuera', q.est === 'fuera'); }
  const q = yo(); $('mcMega').hidden = !(q && q.carga >= MEGA && fase === 'pelea');
}
/* si alguien vuela por encima de lo que se ve, su nombre se queda en el borde con una flecha, y el reloj se aclara cuando hay alguien detrás */
/* nombres sobre cada luchador; si dos se encimarían, el de la derecha sube un renglón, y «TÚ» queda siempre delante */
let relojAbajo = 60; function rotulos() {
  let tras = false; const L = []; for (const x of placas) { const q = x.q, [px, py] = E3.pantalla(q.x, q.y + 2.35), n = nombreDe(q); if (n !== x.rot) { x.rot = n; pon(x.t, n); x.an = 0; } const no = q.est === 'fuera' || fase === 'fin' || E3.fx.tapado; x.t.classList.toggle('fuera', no); if (!x.an) { x.an = x.t.offsetWidth; x.al = x.t.offsetHeight + 3; } x.px = Math.max(34, Math.min(innerWidth - 34, px)); const cx = Math.abs(x.px - innerWidth / 2) < 110, alto = (cx ? relojAbajo : relojAbajo * 0.5) + x.al; if (!no && cx && py < relojAbajo + 60) tras = true;
    const va = py < alto - x.al ? '▲ ' : px < 0 ? '◀ ' : px > innerWidth ? '▶ ' : ''; if (va !== x.va) { x.va = va; x.t.dataset.va = va; x.t.classList.toggle('lejos', !!va); x.an = x.t.offsetWidth; } x.py = Math.max(alto, py); x.niv = 0; if (!no) L.push(x); }
  $('mcReloj').parentNode.classList.toggle('tras', tras); L.sort((a, b) => a.t.classList.contains('yo') ? -1 : b.t.classList.contains('yo') ? 1 : a.px - b.px); L.forEach((x, i) => { for (let v = 0; v < 4; v++) { const y = x.py - x.niv * x.al; if (L.slice(0, i).some(o => Math.abs(o.px - x.px) < (o.an + x.an) / 2 + 3 && Math.abs(o.py - o.niv * o.al - y) < x.al)) x.niv++; else break; } });
  for (const x of placas) { x.sube = (x.sube || 0) + (x.niv * (x.al || 0) - (x.sube || 0)) * 0.3; x.t.style.transform = 'translate(' + Math.round(x.px) + 'px,' + Math.round(x.py - x.sube) + 'px) translate(-50%,-100%)'; }
}
/* la cámara deja libre el espacio de las placas para que nunca tapen el piso */
function espacioPlacas() { if (!E3) return; const r = $('mcPlacas').getBoundingClientRect(); if (r.height) E3.pie = Math.max(0, Math.min(0.4, (innerHeight - r.top) / innerHeight * 0.92)); const q = $('mcReloj').getBoundingClientRect(); if (q.height) { relojAbajo = q.bottom; E3.techo = Math.max(0.08, Math.min(0.2, q.bottom / innerHeight)); } } addEventListener('resize', () => setTimeout(espacioPlacas, 60));

/* ══════════ Asaltos ══════════ */
let iaR = null, iaYo = null; function armar(n, t = 0) {
  asal = n; const semilla = llave + (mio ? 'g' + mio.g : '') + 'a' + n, az = azarDe('quien' + llave + (mio ? mio.g : '')), libres = LUCHADORES.map(l => l.id).filter(id => id !== st.personaje && ![...gente.values()].some(g => g.personaje === id)).map(id => [az(), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  /* los rivales salen del mismo sorteo en todos los equipos: se cuentan desde los estudiantes de la arena */
  const pjs = comun ? [0, 1, 2, 3].map(s => s === yoS() ? st.personaje : gente.has(s) ? gente.get(s).personaje : null) : [st.personaje, null, null, null]; for (const i of [0, 1, 2, 3]) if (!pjs[i]) pjs[i] = libres.shift() || LUCHADORES[(i + n) % LUCHADORES.length].id;
  m = crearPelea({ gente: pjs.map((pj, s) => ({ s, pj, bot: s !== yoS() && !gente.has(s), carga: s === yoS() ? (st.rn === n ? st.carga : 0) : 25, brio: s === yoS() ? 1 + 0.04 * Math.min(3, st.racha) : 1 })), escenario: lugarDe(n), choque: choqueDe(n), dura: DURA, semilla, suave: [0.75, 0.95, 1.1][NIVEL] }); m.t = t; m.u.forEach(q => { q.color = TONOS[q.s]; q.mira = true; }); iaR = crearIA(NIVEL); iaYo = crearIA(0); if (E3) { E3.yo = yoS(); E3.montar(m); E3.escenaN = n; } if (red) red.pelea(m, n); armarPlacas(); $('mcChoque').hidden = true;
}
/* escenarios y choques barajados por partida: no se repiten hasta que salieron todos, y son los mismos para toda la sala */
function lugarDe(n) { return orden(ESCENARIOS.length, 'lugar' + llave)[n % ESCENARIOS.length]; } function choqueDe(n) { return orden(CHOQUES.length, 'choque' + llave)[n % CHOQUES.length]; }
function contar() {   /* una sola vez por asalto, aunque se recargue la página */
  const q = yo(); if (!q || !m.t || st.contado >= asal || fase === 'lee') return; st.contado = asal; const p = puntosDe(q); st.puntos += p; st.combate += p; st.kos += q.kos; st.caidas += q.caidas; st.peleas++; if (primero() === q) st.ganados++; guardar(); return p;
}
const vale = q => q.kos * 30 + q.hizo - q.caidas * 25, primero = () => m.u.slice().sort((a, b) => vale(b) - vale(a))[0];
function entrar(f, n) {
  const antes = fase; if (f !== 'pelea' && antes === 'pelea' && asal >= 0) { fase = 'pelea'; contar(); } fase = f; faseT = 0; ultimoSeg = -1; tec.clear();
  if (f === 'lee') { if (comun && abierta()) cerrarPregunta(); if (asal !== n || !m) armar(n); st.asalto = n; const E = ESCENARIOS[lugarDe(n)]; cartel('ASALTO ' + (n + 1) + ' DE ' + R, E.nombre.toUpperCase(), E.idea, 2300); if (E3) E3.libre(); guardar(); setTimeout(() => { if (fase === 'lee' && asal === n && !menuA && pendientes() > 0) abrirPregunta(); }, comun ? 900 : 1400); }
  if (f === 'pelea') { if (asal !== n || !m) armar(n, comun ? enPelea : 0); m.u.forEach(q => { q.mira = false; }); st.asalto = n; cartel('', '¡CHOQUE!', '', 900); sonar.choque(); if (!abierta() && pendientes() > 0) abrirPregunta(); if (comun && abierta() && !menuA) capa.classList.add('vivo'); }
  if (f === 'fin') { m.u.forEach(q => { q.mira = true; }); const g = primero(), q = yo(), L = m.u.slice().sort((a, b) => vale(b) - vale(a)); g.celebra = true; sonar.fin(); if (g === q) setTimeout(() => sonar.vence(), 500); cartel('ASALTO ' + (n + 1), g === q ? '¡GANASTE!' : nombreDe(g).toUpperCase() + ' GANA', 'Quedaste en el puesto ' + (L.indexOf(q) + 1) + ' con ' + q.kos + ' KO. Tienes ' + st.puntos + ' puntos.', 3800); }
  if (f === 'cierre') { st.final = st.final || !st.dejo; if (comun && !st.llegada && st.final) st.llegada = Math.max(1, Math.round(hora())); if (red) { red.cerrar(); red = null; } if (!menuA && abierta() && !botones) { /* deja leer la explicación */ } else if (quedan()) avisar('Ahora responde lo que te falta: ' + quedan()); guardar(); }
}
const hora = () => (sala.hora() - sala.inicio) / 1000;
/* avisos de la arena: cuándo terminó de responder cada quien */
const marcas = new Map(), espero = performance.now(); let empieza = 0, enPelea = 0, oido = false, porEnviar = false, reintento = 0;
const miMarca = () => { let k = marcas.get(yoS()); if (!k) marcas.set(yoS(), k = { f: [], i: [] }); return k; };
function alMarcar(s, t) { if (s < 0) { oido = true; return; } const d = leerMarca(sala.inicio, t); if (!d) return; if (s !== yoS()) { marcas.set(s, d); return; } const k = miMarca(); for (const c of ['f', 'i']) d[c].forEach((x, n) => { if (x > 0 && !(k[c][n] > 0)) k[c][n] = x; }); }
function marcar(c, n, t) { const k = miMarca(); if (k[c][n] > 0) return; k[c][n] = t; porEnviar = true; }
function enviarMarca() { if (!porEnviar || !red || performance.now() < reintento) return; porEnviar = false; red.marcar(escribirMarca(sala.inicio, miMarca())).catch(() => { porEnviar = true; reintento = performance.now() + 1000; }); }
let tarde = 0;   /* quien respondió al filo lee la explicación hasta 3 s más, protegido */
function avanzar(dt) {   /* decide la fase: en la sala manda el reloj común; en solitario, el ritmo del estudiante */
  if (final()) { if (fase !== 'cierre') { if (fase === 'pelea') contar(); entrar('cierre', asal); } return; }
  if (comun) { if (!oido && performance.now() - espero < 5000) return;   /* al recargar, primero saber qué hora lleva la arena */
    const H = horario(Math.max(0, hora()), { R, LEE, DURA, SALE, MEDIA, dos: n => POR > 1 && n * POR + 1 < N }, marcas, [yoS(), ...gente.keys()]), n = H.n, r = H.r, f = H.fase; empieza = H.sigue; if (f === 'pelea') enPelea = r; if (H.preg !== turno) { const antes = turno; turno = H.preg; if (antes >= 0) { if (f === 'pelea') marcar('i', antes, antes % 2 ? empieza + DURA * MEDIA : empieza); seAcabo(); } if (turno >= 0 && turno % 2) sonar.regla(); if (turno < 0 && antes % 2 === 1 && f === 'pelea' && n === asal) { cartel('', '¡A PELEAR!', '', 900); sonar.choque(); } } enviarMarca(); if (n >= R) { if (fase === 'pelea') contar(); st.final = true; return; } if (f !== fase || n !== asal) { if (f === 'fin' && (asal !== n || !m)) { armar(n, DURA); st.contado = Math.max(st.contado, n); } entrar(f, n); } faseT = r; if (turno >= 0 && H.va > 1 && pendientes() <= 0 && !abierta()) marcar('f', turno, hora());
    if (turno < 0 && abierta() && !botones && f === 'pelea') { tarde += dt; if (tarde > 3) cerrarPregunta(); } else tarde = 0; return; }
  if (!fase) entrar('lee', Math.min(R - 1, st.asalto)); if (menuA) return;
  if (fase === 'lee') { if (pendientes() > 0 || abierta()) faseT = 0; else { faseT += dt; if (faseT > 0.7) entrar('pelea', asal); } } else if (fase === 'pelea') { if (m.fin) entrar('fin', asal); } else if (fase === 'fin') { faseT += dt; if (faseT > 4.4) { if (asal + 1 >= R || !quedan()) st.final = true; else entrar('lee', asal + 1); } }
}
function reloj() {
  const L = $('mcReloj'), espera = comun && turno >= 0 && !final(), pide = espera ? Math.min(LIMITE, empieza - hora()) : fase === 'pelea' ? DURA - m.t : fase === 'lee' ? (comun ? empieza - hora() : pendientes() > 0 || abierta() ? null : 0.7 - faseT) : null, s = pide === null ? null : Math.max(0, Math.ceil(pide)); pon($('mcAsalto'), fase === 'cierre' ? '' : 'Asalto ' + (asal + 1) + ' de ' + R + (espera ? (turno % 2 ? ' · la pelea sigue en' : ' · la pelea empieza en') : '')); pon(L, s === null ? '' : String(s)); L.parentNode.classList.toggle('poco', fase === 'pelea' && s <= 10); if (limite && abierta()) { pon(limite, espera ? '⏳ ' + s + ' s' : ''); limite.classList.toggle('poco', s <= 5); }
  if (s !== ultimoSeg) { ultimoSeg = s; if (s !== null && s > 0 && (fase === 'lee' ? s <= 3 : fase === 'pelea' && s <= 5)) { sonar.cuenta(); if (fase === 'lee' && !abierta()) cartel('', String(s), '', 700); } }
}

/* ══════════ Arena en vivo ══════════ */
function alCambiarSala(s) {
  vista = s; if (!s) return; const q = s.eq ? leerLugar(s.eq[sala.yoId]) : null; if (!q) return; const antes = [...gente.keys()].join(); mio = q; gente.clear(); for (const j of s.jugadores) { const a = leerLugar(s.eq[j.id]); if (a && a.g === q.g && j.id !== sala.yoId) gente.set(a.s, { nombre: j.nombre, personaje: luchador(j.personaje).id }); }
  if (!red && !final() && !terminado && !cerrada) red = crearRed({ arena: mio.g + '-' + R + 'x' + CICLO, yo: mio.s, humanos: () => new Set(gente.keys()), oir: Store.oirArena, guardar: Store.saveArena, alMarcar, alEntrar: k => { const g = gente.get(k); if (g) avisar(g.nombre + ' está en tu arena', 1800); }, alSalir: k => { const g = gente.get(k); if (g) avisar(g.nombre + " se desconectó: su luchador lo mueve el juego", 2200); } });
  if (red && m && fase !== 'cierre' && antes !== [...gente.keys()].join()) { const t = m.t; if (fase === 'lee') { armar(asal); } else { red.pelea(m, asal); m.t = t; } }
}

/* ══════════ Lo que pasa en la pelea ══════════ */
const visto = {}; function sucesos() {
  for (const e of m.ev.splice(0)) { const k = e.k, mia = e.s === yoS() || e.de === yoS(), v = mia ? 1 : 0.45; if (E3) E3.evento(e, m, yoS());
    if (k === 'golpe') { if (e.mega) sonar.explota(); else sonar.golpe(Math.min(1, e.dano / 14), v); } else if (k === 'mueve') { if (e.mov !== 'mega' && e.mov !== 'tiro') sonar.aire(/lado|arriba|abajo|embiste|sube/.test(e.mov) ? 1.5 : 0.8, v); } else if (k === 'mega') sonar.mega(); else if (k === 'tiro') sonar.tiro(v); else if (k === 'tapa') sonar.tapa(); else if (k === 'rompe') sonar.rompe(); else if (k === 'esquiva') sonar.esquiva(); else if (k === 'salto') { if (mia) sonar.salto(); } else if (k === 'doble') { if (mia) sonar.doble(); } else if (k === 'pisa') { if (mia) sonar.pisa(); }
    else if (k === 'cae') { sonar.cae(); const q = m.de(e.s), a = m.de(e.por); if (e.por === yoS() && a) { cartel('', '¡FUERA!', nombreDe(q) + ' salió volando', 1100); } else if (e.s === yoS()) avisar(a ? nombreDe(a) + ' te lanzó fuera. ¡Ya regresas!' : '¡Te caíste! Ya regresas.', 1800); }
    else if (k === 'choque') { const c = $('mcChoque'); c.hidden = !e.on; if (e.on) { pon(c.children[0], m.choque.nombre); pon(c.children[1], m.choque.idea); sonar.regla(); } } }
  const q = yo(); if (q && fase === 'pelea') { if (q.carga >= MEGA && !visto.mega) { visto.mega = 1; sonar.lista(); if (!abierta()) avisar('¡Megachoque listo! ' + (tocable() ? 'Toca MEGA' : 'Pulsa ' + rotulo('mega')) + ' cerca de un rival.', 3000); } else if (q.carga < MEGA) visto.mega = 0; }
}
/* Primeros pasos: se borra cuando el jugador ya hizo cada cosa */
const guia = { mover: 0, salta: 0, golpe: 0, esp: 0 }; function enseñar(e, dt) { const g = $('mcGuia'); if (st.sabe || tocable() || fase !== 'pelea' || abierta()) { g.hidden = true; return; } if (e.x) guia.mover += dt; for (const k of ['salta', 'golpe', 'esp']) if (e[k]) guia[k] += dt; const t = tocable(), L = [['mover', 0.6, 'Palanca', 'moverte'], ['salta', 0.1, 'SALTO', 'saltar'], ['golpe', 0.12, 'GOLPE', 'golpear'], ['esp', 0.05, 'ESPECIAL', 'especial']].filter(q => guia[q[0]] < q[1]), k = L.map(q => q[0]).join() + t; if (g.dataset.k !== k) { g.dataset.k = k; g.replaceChildren(...L.map(q => { const s = el('span'); s.append(el('kbd', null, t ? q[2] : rotulo(q[0], true)), ' ' + q[3]); return s; })); } g.hidden = !L.length; $('juego').classList.toggle('con-guia', !!L.length); if (!L.length) st.sabe = true; }

/* ══════════ Cierre ══════════ */
function cerrarPartida(porHora) {
  if (terminado || cerrada) return; if (!quedan()) { capa.hidden = true; finalizar(); return; }
  vel.interrumpir(); guardar(); cerrada = true; capa.hidden = $('mcAjCapa').hidden = $('mcComoCapa').hidden = true; musica(false); tec.clear(); if (red) { red.cerrar(); red = null; }
  if (porHora && sesion.tarea) avisoPlazo(respondidas.size, N); else if (porHora) avisoTiempo(respondidas.size, N);
  else { avisoCerrada('Tu docente cerró la sala. Tu avance quedó guardado: respondiste ' + respondidas.size + ' de ' + N + ' preguntas. Todavía no tienes nota; si tu docente te lo indica, vuelve a entrar con tu nombre y continúas donde ibas.'); sesion.esperarNota(); }
}
async function finalizar() {
  if (terminado) return; if (quedan()) { abrirPregunta(); return; }
  if (fase === 'pelea') contar(); guardar(); terminado = true; $('mcAjCapa').hidden = $('mcComoCapa').hidden = true; if (red) { red.cerrar(); red = null; } const fin = sala ? sala.terminar() : null;   /* en paralelo: no demora ni condiciona la nota */
  const res = await sesion.terminar({ metricas: { ...vel.metrica(), combate: st.combate, kos: st.kos, tiempo: Math.round(st.tiempoMs), timeMs: Math.round(st.tiempoMs) } });
  $('juego').hidden = true; musica(false); document.body.classList.add('en-final'); const sg = Math.round(st.tiempoMs / 1000), tx = Math.floor(sg / 60) + ':' + String(sg % 60).padStart(2, '0'), L = luchador(st.personaje);
  sesion.mostrarResumen($('final'), res, { titulo: st.dejo ? 'PARTIDA TERMINADA' : '¡COMBATE TERMINADO!', subtitulo: st.peleas ? 'Ganaste ' + st.ganados + ' de ' + st.peleas + (st.peleas === 1 ? ' pelea' : ' peleas') + ' con ' + L.nombre + '.' : 'Respondiste todas las preguntas.',
    datos: [[st.puntos, 'Puntos'], [st.kos, 'Rivales lanzados fuera'], vel.activa ? [vel.texto(), 'Tiempo de respuesta'] : [tx, 'Tiempo de juego']], extras: [['Luchador', L.nombre], ['Puntos', st.puntos], ['Puntos de combate', st.combate], ['Peleas ganadas', st.ganados + ' de ' + st.peleas], ['Rivales lanzados fuera', st.kos], ['Veces que cayó', st.caidas], ...(vel.activa ? [['Tiempo de respuesta (aciertos)', vel.texto()]] : []), ['Tiempo de juego', tx]] });
  if (fin) fin.then(s => { const t = tarjetaSala(s, sala); if (t) $('final').append(t); }).catch(() => {});
}

/* ══════════ Bucle ══════════ */
function cuadro(now) {
  const dt = Math.min((now - ultimo) / 1000, 0.1); ultimo = now; const vivo = !pausado && !cerrada && !terminado && !enCuenta;
  if (vivo) { avanzar(dt); if (m && (comun || !menuA)) {
    if (fase !== 'cierre') { if (!abierta()) st.tiempoMs += dt * 1000; if (red) red.tic(comun && fase === 'pelea' && turno >= 0 ? 0 : dt); }
    if (fase === 'pelea' && !m.fin && !abierta() && !menuA && !mirando && pendientes() > 0 && (comun || (m.t < DURA - 5 && yo().est !== 'fuera'))) abrirPregunta();
    if (fase === 'pelea' && !m.fin && (comun ? turno < 0 : !abierta())) { if (abierta()) { const q = yo(); if (q.est !== 'fuera') q.inv = Math.max(q.inv, 0.3); }   /* en la sala la pelea sigue: quien responde está protegido y no pega */
      const ritmo = E3 && !comun ? E3.ritmo : 1; acum = Math.min(acum + dt * ritmo, 0.12); if (comun) { const d = faseT - m.t; if (Math.abs(d) > 0.4) m.t = faseT; else acum += d * 0.05; } const e = abierta() || mirando ? null : mandos(); while (acum >= PASO) { acum -= PASO; const M = {}; for (const q of m.u) if (q.mio) M[q.s] = q.s === yoS() ? e || (abierta() ? { ...iaYo(m, q, PASO), golpe: false, esp: false, mega: false } : iaYo(m, q, PASO)) : iaR(m, q, PASO); m.paso(PASO, M); } if (e) enseñar(e, dt); }
    else { acum = 0; $('mcGuia').hidden = true; } if (fase !== 'pelea') $('mcChoque').hidden = true; $('mcChoque').style.visibility = abierta() ? 'hidden' : ''; if (fase === 'lee' && comun && m.t) m.t = 0; }
    if (fase === 'cierre') { if (!abierta()) finalizar(); } else if (comun && fase === 'lee' && !abierta() && !menuA && faseT > 1 && pendientes() > 0) abrirPregunta(); } else acum = 0;
  if (m && !terminado) { sucesos(); if (E3) { E3.cuadro((comun ? turno >= 0 : menuA || abierta()) && fase === 'pelea' || (menuA && !comun) ? 0 : dt, m); if (fase !== 'cierre') rotulos(); } reloj(); } if (!terminado) hud(); if (++cuentaPie % 30 === 1) espacioPlacas(); $('mcPlacas').hidden = $('mcNombres').hidden = fase === 'cierre'; $('mcTactil').hidden = fase !== 'pelea' || abierta(); $('mcGira').classList.toggle('show', innerHeight > innerWidth && !abierta() && (fase !== 'pelea' || m.t < 5));
  nivelSala(pausado ? 0 : abierta() ? 0.5 : 1); musica(!pausado && !cerrada && !terminado && !musicaSala(), Math.max(0, asal) * 2, fase === 'pelea' && m && DURA - m.t < 12); if (!terminado) requestAnimationFrame(cuadro);
}
document.addEventListener('visibilitychange', () => { tec.clear(); if (!document.hidden) ultimo = performance.now(); else guardar(); }); addEventListener('pagehide', guardar); setInterval(() => { if (!terminado && !cerrada && !document.hidden) guardar(); }, 10000);

/* ══════════ Arranque ══════════ */
window.__mc = { get m() { return m; }, get fase() { return fase; }, get asalto() { return asal; }, get faseT() { return faseT; }, sesion, sala, st, respondidas, tec, pal, get red() { return red; }, get mio() { return mio; }, gente, get terminado() { return terminado; }, get cerrada() { return cerrada; }, get E3() { return E3; }, R, POR, DURA, LEE, CICLO, puestos, get turno() { return turno; } };
sesion.alCerrarse(() => cerrarPartida(true));
if (sala) { relojSala(sala, $('mcSala')); if (st.final && !st.llegada && sala.llegadaPrevia) st.llegada = sala.llegadaPrevia; sala.alCambiar(alCambiarSala); sala.alCerrarse(() => cerrarPartida(false)); sala.mover(() => ({ lugar: Math.max(0, asal), dx: 0, dy: 0, puntos: st.puntos, prog: st.final ? 1 : Math.max(0, asal) / R, llegada: st.llegada || 0 }), dormirOculto);
  podioEnJuego({ sala, ada: sesion.examen.titulo || '', curso: sesion.estudiante.curso, vel, jugando: () => !terminado && !cerrada, ocupado: () => abierta(), alAbrir() { mirando = true; tec.clear(); }, alCerrar() { mirando = false; ultimo = performance.now(); } }); }
if (enCuenta) { hud(); await salidaComun(sala, x => (x === 'ya' ? sonar.choque : sonar.cuenta)()); enCuenta = false; if (vista) alCambiarSala(vista); }
if (previo && respondidas.size) avisar('Continúas donde ibas: ' + respondidas.size + ' de ' + N + ' preguntas.'); ultimo = performance.now(); requestAnimationFrame(cuadro);
