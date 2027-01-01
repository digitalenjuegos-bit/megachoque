/* Megachoque · lleva el ajuste «Gráficos» de cada estudiante a la escena. Solo dibujo: no toca la pelea ni la sala. */
import { prefs, alCambiar } from './ajustes.js';
addEventListener('mc-escena', e => { const pon = () => e.detail.grafica(prefs.grafica); pon(); alCambiar(pon); }, { once: true });
