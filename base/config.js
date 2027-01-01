/* ══════════════════════════════════════════════════════════════════════════
   Configuración del juego. Es el ÚNICO archivo de la base que cambia de un
   juego a otro (además del juego en sí).

   Datos en Firebase (rama kart_economia, la única con reglas abiertas):
   · Compartidos por todos los juegos: bancos/, nominas/, nominas_activo,
     docente/claveHash  → un banco Aiken, una nómina y una clave sirven para todos.
   · Propios de cada juego: juegos/<JUEGO.id>/{notas, ajustes, activa, curso_activo}
   ══════════════════════════════════════════════════════════════════════════ */

import { repartir } from '../juego/arenas.js';
const FIG = ['dema', 'oferio', 'tica', 'subsi', 'muro', 'volta', 'nopo', 'exte'], pts = j => j.puntos + (j.puntos === 1 ? ' punto' : ' puntos');
export const JUEGO = {
  id: 'megachoque',          /* minúsculas y guiones; nunca cambiarlo con notas guardadas */
  titulo: 'Megachoque',
  subtitulo: 'Economía IB',
  rankingMax: 10,
  maxPreguntas: 20,
  tareas: true,   /* tareas para la casa, con fecha de inicio y de fin (base/tareas.js) */
  palabraJugador: 'luchador',
  palabraJugadores: 'luchadores',
  /* Sala en línea: arenas de hasta 4 que pelean en vivo. Sin punto extra: la nota sale solo de los aciertos */
  sala: { orden: 'puntos', reloj: 'visible', adelanto: 7000, rotulo: 'Vas', valor: pts, detalle: pts,
    equipos: repartir,
    regla: 'Pelean en arenas de hasta cuatro, armadas al azar. Cada asalto empieza con preguntas: acertar carga el Megachoque, el golpe más fuerte. Nadie queda eliminado: quien sale volando regresa enseguida. Gana quien junta más puntos, y lo que más suma son los aciertos. La nota sale solo de los aciertos.',
    podio: { dir: 'juego/podio/', figuras: FIG, nombres: { dema: 'Dema', oferio: 'Oferio', tica: 'Tica', subsi: 'Subsi', muro: 'Muro', volta: 'Volta', nopo: 'Nopo', exte: 'Exte' } } },
  metricas: [
    { clave: 'respuesta', etiqueta: 'Tiempo de respuesta', formato: 'tiempo', orden: 'asc' },   /* solo de los aciertos; nunca toca la nota */
    { clave: 'combate', etiqueta: 'Puntos de combate', formato: 'numero', orden: 'desc' },
    { clave: 'kos', etiqueta: 'Rivales lanzados fuera', formato: 'numero', orden: 'desc' }
  ],
  ajustesExtra: [
    { clave: 'velocidad', etiqueta: 'Velocidad de respuesta en el ranking (no afecta la nota)', opciones: [['60', 'Cuenta, máximo 60 s por pregunta'], ['90', 'Cuenta, máximo 90 s por pregunta'], ['120', 'Cuenta, máximo 2 min por pregunta'], ['180', 'Cuenta, máximo 3 min por pregunta'], ['no', 'No cuenta']], defecto: '90' },
    { clave: 'asalto', etiqueta: 'Duración de cada pelea', opciones: [['30', '30 segundos'], ['45', '45 segundos'], ['60', '60 segundos']], defecto: '45' },
    { clave: 'porasalto', etiqueta: 'Preguntas por asalto (una al empezar; la segunda, a media pelea)', opciones: [['auto', 'Automático: 1, o 2 si hay más de 10 preguntas'], ['1', '1 pregunta'], ['2', '2 preguntas']], defecto: 'auto' },
    { clave: 'rivales', etiqueta: 'Fuerza de los rivales del juego (no cambia las preguntas ni la nota)', opciones: [['suave', 'Suave'], ['normal', 'Normal'], ['dificil', 'Difícil']], defecto: 'normal' }
  ]
};

export const FIREBASE_DB_URL_REAL = 'https://coevaluacionhistoria-default-rtdb.firebaseio.com';
export const FIREBASE_ROOT = 'kart_economia';

/* Huella SHA-256 de la clave por defecto del panel. Si el docente cambió la clave
   (pestaña CLAVE, en cualquier juego), vale la del servidor, que es compartida. */
export const TEACHER_KEY_HASH = '7e1d67c1260f8592ee80e0eac8535a2b2aee7c80a92f9be791b7d4acbda7b699';

/* ?db=<url> solo en localhost, para probar con qa/fake-firebase.py sin tocar datos reales */
const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const FIREBASE_DB_URL = (LOCAL && new URLSearchParams(location.search).get('db')) || FIREBASE_DB_URL_REAL;

/* Prefijo de todo lo que se guarda en el navegador: cada juego del mismo sitio
   (digitalenjuegos-bit.github.io) tiene el suyo y no se mezclan. */
export const LS = 'eco_' + JUEGO.id + '_';
/* La sesión del docente sí se comparte entre juegos y con el kart: misma clave, misma pestaña. */
export const SESSION_KEY = 'kart_docente_sesion';
export const LEVELS = ['1BGU', '2BGU', '3BGU'];
