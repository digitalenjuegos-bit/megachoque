/* Megachoque · presentación: vitrina 3D al elegir luchador, entrada de cada asalto y pantalla de victoria.
   Solo mira lo que juego.js ya puso en pantalla y lo adorna. No decide fases, tiempos, puntos ni notas, y no agrega esperas. */
import { LUCHADORES, ESCENARIOS, crearPelea, luchador } from './pelea.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const ui = n => new URL('./ui/' + n + '.webp', import.meta.url).href, raiz = document.body, quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pjDe = src => (String(src).match(/cara-(\w+)\.webp/) || [])[1];

/* ── Vitrina: un luchador solo, en su propia pelea vacía, dibujado por la escena del juego ── */
let E = null, v = null, real = null, previa = null;
function encuadre() {   /* deja al luchador a un lado de las tarjetas: a la izquierda en pantallas anchas, arriba en el celular de pie */
  const a = innerWidth / innerHeight, d = a < 1 ? 9.5 : 5.6, medio = d * Math.tan(0.31); E.camara(v.x + (a < 1 ? 0 : medio * a * (v.fin ? 0.56 : 0.6)), a < 1 ? -0.95 : 0.72, d); }
function poner(pj) {
  const m = crearPelea({ gente: [{ s: 0, pj }], escenario: v.lugar }), q = m.u[0]; Object.assign(q, { x: v.x, y: 0, dir: 1, inv: 0, suelo: true, mira: true, celebra: !!v.celebra }); v.m = m; v.pj = pj; previa.montar(m); encuadre(); }
function abrirVitrina(pj, o = {}) { if (!E) return; v = { lugar: 0, x: o.fin ? -2.4 : 0, ...o };   /* −2,4: hueco entre plataformas en los cinco escenarios */ poner(pj); raiz.classList.add('con-vitrina'); }
function cerrarVitrina() { if (!v) return; v = null; raiz.classList.remove('con-vitrina'); E.libre(); if (real) previa.montar(real); }
addEventListener('mc-escena', e => {
  E = e.detail; previa = { montar: E.montar.bind(E), cuadro: E.cuadro.bind(E), evento: E.evento.bind(E) };
  E.montar = m => { real = m; if (v) poner(m.u[0].pj); else { previa.montar(m); if (!$('mcPjCapa').hidden) abrirVitrina(elegido); } };
  E.cuadro = (dt, m) => previa.cuadro(dt, v ? v.m : m);
  E.evento = (...a) => { if (!v) previa.evento(...a); };
}, { once: true });
addEventListener('resize', () => { if (v) setTimeout(encuadre, 80); });

/* ── Luchador elegido: color, ficha y tira de los ocho ── */
let elegido = pjDe($('mcPjFoto').src) || LUCHADORES[0].id; const tira = el('div', 'mc-tira'); tira.setAttribute('role', 'group'); tira.setAttribute('aria-label', 'Los ocho luchadores');
LUCHADORES.forEach((p, i) => { const b = el('button'), f = el('img'); b.type = 'button'; b.dataset.id = p.id; b.title = p.nombre + ', ' + p.apodo; b.setAttribute('aria-label', 'Elegir a ' + b.title); b.style.setProperty('--c', p.color); b.style.setProperty('--i', i); f.src = ui(p.id); f.alt = ''; b.append(f, el('span', null, p.nombre)); b.addEventListener('click', () => { const t = $('mcPjs').querySelector('[data-id=' + p.id + ']'); if (t) t.click(); }); tira.append(b); });
$('mcPj').before(tira);
function pintarElegido() {
  elegido = pjDe($('mcPjFoto').src) || elegido; const p = luchador(elegido); raiz.style.setProperty('--pj', p.color); $('mcHeroeFoto').src = ui(p.id); $('mcHeroeApodo').textContent = p.apodo; $('mcHeroeNombre').textContent = p.nombre; $('mcHeroeLema').textContent = p.lema;
  [...tira.children].forEach(b => { const s = b.dataset.id === p.id; b.classList.toggle('sel', s); b.setAttribute('aria-pressed', s); }); const h = $('mcHeroe'); h.classList.remove('entra'); void h.offsetWidth; h.classList.add('entra'); }
new MutationObserver(pintarElegido).observe($('mcPjFoto'), { attributes: true, attributeFilter: ['src'] }); pintarElegido();
/* tarjetas: el retrato oficial y el concepto en su renglón */
new MutationObserver((l, o) => { const B = [...$('mcPjs').children]; if (B.length < LUCHADORES.length) return; o.disconnect(); B.forEach(b => { const p = luchador(b.dataset.id); b.querySelector('img').src = ui(p.id); b.querySelector('b').replaceChildren(el('i', null, p.nombre), el('span', null, p.apodo)); }); }).observe($('mcPjs'), { childList: true });
new MutationObserver(() => { const abierta = !$('mcPjCapa').hidden; raiz.classList.toggle('eligiendo', abierta); if (abierta) { if (real) abrirVitrina(elegido); } else cerrarVitrina(); }).observe($('mcPjCapa'), { attributes: true, attributeFilter: ['hidden'] });
ESCENARIOS.forEach(s => { const f = el('figure'), i = el('img'), c = el('figcaption'); i.loading = 'lazy'; i.src = ui('lugar-' + s.id); i.alt = ''; c.append(el('b', null, s.nombre), el('span', null, s.idea)); f.append(i, c); $('mcLugares').append(f); });

/* ── Entrada del asalto: dura lo mismo que el cartel de siempre y se va en cuanto aparece la pregunta ── */
const cartel = $('mcCartel'), intro = $('mcIntro'), juego = $('juego'), lugarDe = t => ESCENARIOS.find(s => s.nombre.toUpperCase() === t); let puesto = '';
function cartelera() {
  const [a, b, p] = [...cartel.children].map(x => x.textContent), se = cartel.classList.contains('show'), L = se && $('mcCapa').hidden && lugarDe(b); cartel.dataset.tipo = lugarDe(b) ? 'lugar' : / GANA$|GANASTE/.test(b) ? 'gana' : 'choque';
  if (!L) { if (puesto) { puesto = ''; juego.classList.remove('con-intro'); } return; } if (puesto === a + b) return; puesto = a + b;
  const [x, y, z] = intro.firstElementChild.children; x.textContent = a; y.textContent = b; z.textContent = p;
  requestAnimationFrame(() => { intro.lastElementChild.replaceChildren(...[...$('mcPlacas').children].map((c, i) => { const id = pjDe(c.querySelector('img').src), d = el('div', c.classList.contains('yo') ? 'yo' : ''), f = el('img'), n = c.querySelector('.nom span').textContent, l = luchador(id); d.style.setProperty('--c', l.color); d.style.setProperty('--i', i); f.src = ui(id); f.alt = ''; d.append(f, el('b', null, n || l.nombre), el('small', null, n === l.nombre ? l.apodo : l.nombre + ', ' + l.apodo)); return d; })); if (puesto) juego.classList.add('con-intro'); });
}
const mira = new MutationObserver(cartelera); mira.observe(cartel, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true }); mira.observe($('mcCapa'), { attributes: true, attributeFilter: ['hidden'] });

/* ── Resultado: su luchador celebra junto a la tarjeta. La pelea ya terminó y juego.js dejó de dibujar ── */
new MutationObserver((l, o) => {
  if (!raiz.classList.contains('en-final')) return; o.disconnect(); if (!E || !real) return; const yo = real.u.find(q => q.s === (E.yo || 0)) || real.u[0]; raiz.style.setProperty('--pj', luchador(yo.pj).color);
  const sitio = real.E ? ESCENARIOS.findIndex(s => s.id === real.E.id) : 0; abrirVitrina(yo.pj, { fin: true, celebra: true, lugar: Math.max(0, sitio) }); let ya = performance.now(), n = 0;
  (function gira(t) { const dt = Math.min(0.05, Math.max(0, (t - ya) / 1000)); ya = t; if (!document.hidden && !document.querySelector('.podio:not([hidden])')) { previa.cuadro(dt, v.m); n++; } if (!quieto() || n < 90) requestAnimationFrame(gira); })(ya);
}).observe(raiz, { attributes: true, attributeFilter: ['class'] });
