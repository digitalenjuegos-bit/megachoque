/* Megachoque · banco de sonidos. Todo se calcula en el equipo al empezar: no hay archivos ni grabaciones, y el diseño es propio.
   Cada familia (golpes comunes, un luchador, un ambiente) se calcula de una vez y queda en una sola tira; cada sonido es un tramo. */
export const HZ = 32000; const OFF = window.OfflineAudioContext || window.webkitOfflineAudioContext, pi2 = Math.PI * 2;
const azarFijo = n => () => (n = n * 16807 % 2147483647) / 2147483647;
/* Ruidos de partida: blanco, chispas sueltas, granos (hojas, piedra) y descarga eléctrica */
function ruidos(X) {
  const L = X.sampleRate * 2, hace = (f, s) => { const b = X.createBuffer(1, L, X.sampleRate), d = b.getChannelData(0), z = azarFijo(s); f(d, z); return b; };
  return {
    blanco: hace((d, z) => { for (let i = 0; i < L; i++) d[i] = z() * 2 - 1; }, 11), pardo: hace((d, z) => { let u = 0; for (let i = 0; i < L; i++) { u = (u + 0.03 * (z() * 2 - 1)) / 1.02; d[i] = u * 5; } }, 23),
    chispa: hace((d, z) => { let e = 0; for (let i = 0; i < L; i++) { if (z() < 0.0016) e = 0.4 + z() * 0.6; e *= 0.985; d[i] = (z() * 2 - 1) * e; } }, 37),
    grano: hace((d, z) => { let e = 0, m = 0; for (let i = 0; i < L; i++) { if (z() < 0.006) m = 0.3 + z() * 0.7; m *= 0.9965; e += (m - e) * 0.06; d[i] = (z() * 2 - 1) * e; } }, 41),
    rayo: hace((d, z) => { let e = 0, k = 0, s = 1; for (let i = 0; i < L; i++) { if (--k < 0) { k = 90 + z() * 420; e = 0.3 + z() * 0.7; s = -s; } e *= 0.994; d[i] = (s * 0.55 + (z() * 2 - 1) * 0.6) * e; } }, 53)
  };
}
/* Herramientas de un sonido que empieza en el segundo t0 de la tira */
function taller(X, R, sal, t0) {
  const env = (t, dur, vol, at) => { const g = X.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, at + 0.01)); g.connect(sal); return g; };
  const h = {
    /* nota que se desliza de f a fin */
    o(f, dur, { tipo = 'sine', vol = 0.4, en = 0, fin = f, at = 0.003, vib = 0, rapido = 18, pasa = 0 } = {}) { const t = t0 + en, o = X.createOscillator(), g = env(t, dur, vol, at); o.type = tipo; o.frequency.setValueAtTime(f, t); if (fin !== f) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
      if (vib) { const l = X.createOscillator(), a = X.createGain(); l.frequency.value = rapido; a.gain.setValueAtTime(vib, t); a.gain.exponentialRampToValueAtTime(vib * 0.05, t + dur); l.connect(a).connect(o.frequency); l.start(t); l.stop(t + dur); }
      if (pasa) { const q = X.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = pasa; o.connect(q).connect(g); } else o.connect(g); o.start(t); o.stop(t + dur + 0.02); },
    /* ruido que pasa por un filtro que se mueve de de a a */
    r(dur, { k = 'blanco', vol = 0.5, en = 0, tipo = 'bandpass', de = 1200, a = de, q = 0.8, at = 0.002, ya = 0.1 } = {}) { const t = t0 + en, s = X.createBufferSource(), f = X.createBiquadFilter(); s.buffer = R[k]; s.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(de, t); if (a !== de) f.frequency.exponentialRampToValueAtTime(a, t + dur); s.connect(f).connect(env(t, dur, vol, at)); s.start(t, ya); s.stop(t + dur + 0.02); },
    /* cuerpo que resuena: metal, piedra o campana según sus proporciones */
    m(f, P, dur, { vol = 0.3, en = 0 } = {}) { P.forEach(([k, v, c]) => h.o(f * k, dur * (c || 1 / Math.sqrt(k)), { vol: vol * v, en })); },
    /* golpe seco grave */
    b(f = 150, dur = 0.22, vol = 0.8, en = 0) { h.o(f, dur, { vol, en, fin: Math.max(30, f * 0.3) }); h.o(f * 2.6, dur * 0.7, { tipo: 'triangle', vol: vol * 0.45, en, fin: Math.max(90, f * 0.9) }); }   /* la segunda voz es la que se oye en el parlante de un celular */
  }; return h;
}
const YUNQUE = [[1, 1], [2.76, 0.7], [5.4, 0.45], [8.93, 0.25]], PIEDRA = [[1, 1, 1], [1.59, 0.8, 0.7], [2.41, 0.6, 0.5], [4.3, 0.35, 0.25]], MONEDA = [[1, 1], [1.62, 0.7], [2.47, 0.5], [3.3, 0.25]], GONG = [[1, 1, 1], [1.48, 0.6, 0.9], [2.02, 0.7, 0.7], [2.74, 0.4, 0.55], [3.76, 0.3, 0.4]];
const lluvia = (h, n, seg, f, vol, en = 0) => { for (let i = 0; i < n; i++) h.m(f * (1 + (i * 7 % 5) * 0.13), MONEDA, 0.22, { vol: vol * (1 - i / n * 0.6), en: en + seg * i / n + (i % 3) * 0.011 }); };

/* ── Comunes a todos: el tipo de golpe se reconoce por el cuerpo; quién pega, por la materia del luchador ── [segundos, receta] */
export const COMUN = {
  ligero: [0.16, h => { h.r(0.05, { de: 1700, a: 500, vol: 0.7 }); h.b(190, 0.11, 0.55); }],
  fuerte: [0.42, h => { h.r(0.09, { de: 1500, a: 240, vol: 0.8 }); h.b(135, 0.32, 1); h.o(62, 0.38, { vol: 0.5, fin: 34 }); }],
  aereo: [0.28, h => { h.r(0.2, { de: 900, a: 2600, vol: 0.35, at: 0.02 }); h.r(0.06, { de: 2300, a: 700, vol: 0.6 }); h.b(230, 0.16, 0.6); }],
  especial: [0.4, h => { h.r(0.16, { de: 2800, a: 320, vol: 0.7 }); h.b(165, 0.26, 0.9); h.o(330, 0.3, { tipo: 'triangle', vol: 0.25, fin: 120 }); }],
  salto: [0.17, h => { h.r(0.15, { de: 500, a: 1500, vol: 0.5, at: 0.02 }); h.o(190, 0.13, { vol: 0.25, fin: 380 }); }], doble: [0.2, h => { h.r(0.18, { de: 900, a: 3000, vol: 0.5, at: 0.02 }); h.o(330, 0.15, { vol: 0.25, fin: 700 }); }],
  aterriza: [0.2, h => { h.b(120, 0.14, 0.7); h.r(0.12, { k: 'grano', de: 700, a: 260, vol: 0.5 }); }], esquiva: [0.2, h => h.r(0.19, { de: 2600, a: 700, vol: 0.7, at: 0.03 })],
  escudo: [0.35, h => { h.o(440, 0.3, { tipo: 'triangle', vol: 0.3, fin: 660, at: 0.03 }); h.o(660, 0.32, { vol: 0.2, fin: 990, at: 0.05 }); h.r(0.25, { de: 1200, a: 3600, vol: 0.18, at: 0.05 }); }],
  tapa: [0.32, h => { h.b(210, 0.1, 0.5); h.m(620, [[1, 1], [1.5, 0.6], [2.9, 0.4]], 0.28, { vol: 0.35 }); h.r(0.04, { de: 3200, vol: 0.4 }); }],
  rompe: [0.7, h => { h.r(0.35, { de: 4800, a: 900, vol: 0.5 }); h.r(0.6, { k: 'chispa', tipo: 'highpass', de: 2500, vol: 0.7, en: 0.03 }); h.b(180, 0.3, 0.6); [1900, 2530, 3170].forEach((f, i) => h.o(f, 0.35, { vol: 0.14, en: i * 0.05 })); }],
  dano: [0.2, h => { h.b(105, 0.17, 0.9); h.r(0.07, { tipo: 'lowpass', de: 700, a: 200, vol: 0.6 }); }], rebota: [0.35, h => { h.b(95, 0.3, 1); h.r(0.2, { k: 'grano', de: 500, a: 160, vol: 0.7 }); }],
  cae: [0.95, h => { h.r(0.5, { de: 3200, a: 260, vol: 0.45 }); h.o(820, 0.55, { tipo: 'triangle', vol: 0.3, fin: 130 }); h.b(90, 0.5, 0.9, 0.3); h.r(0.5, { tipo: 'lowpass', de: 900, a: 90, vol: 0.7, en: 0.3 }); }],
  vuelve: [0.5, h => { [392, 587, 784].forEach((f, i) => h.o(f, 0.3, { tipo: 'triangle', vol: 0.25, en: i * 0.06, at: 0.02 })); h.r(0.4, { de: 800, a: 4000, vol: 0.14, at: 0.1 }); }],
  onda: [1.5, h => { h.o(58, 1.4, { vol: 0.6, fin: 27 }); h.r(1.1, { tipo: 'lowpass', de: 2600, a: 140, vol: 1 }); h.b(140, 0.5, 0.9); }],   /* fondo grave de todo Megachoque que conecta */
  choque: [0.9, h => { h.r(0.3, { de: 500, a: 4200, vol: 0.3, at: 0.2 }); h.b(120, 0.5, 0.9, 0.16); h.m(293.7, GONG, 0.7, { vol: 0.3, en: 0.16 }); h.o(587, 0.5, { tipo: 'sawtooth', vol: 0.16, en: 0.16, pasa: 2200 }); }],
  toque: [0.07, h => { h.o(880, 0.05, { tipo: 'triangle', vol: 0.5, fin: 620 }); }]
};

/* ── Cada luchador ── leve y duro: materia del golpe · aire: brazo al lanzarse · paso: pisada · tiro: disparo · carga: antes del Megachoque (se corta si lo interrumpen)
   · suelta: el arma sale, conecte o no · mega: solo si el Megachoque conecta · firma: al elegirlo ── */
const LAT = (h, en, v = 1) => { h.b(88, 0.16, 0.9 * v, en); h.b(72, 0.18, 0.7 * v, en + 0.15); };
export const LUCHA = {
  dema: {   /* cuero, latido y energía que crece */
    leve: [0.14, h => { h.r(0.045, { de: 1100, a: 620, q: 1.6, vol: 1 }); h.r(0.1, { tipo: 'lowpass', de: 900, a: 200, vol: 0.5 }); }], duro: [0.4, h => { h.r(0.07, { de: 950, a: 420, q: 1.4, vol: 1 }); LAT(h, 0.03, 0.8); h.o(440, 0.28, { tipo: 'triangle', vol: 0.16, fin: 660, en: 0.05 }); }],
    aire: [0.15, h => h.r(0.14, { de: 700, a: 1900, vol: 0.8, at: 0.03 })], paso: [0.08, h => { h.b(170, 0.06, 0.6); h.r(0.03, { de: 1500, vol: 0.3 }); }], tiro: [0.3, h => { LAT(h, 0, 0.7); h.o(520, 0.25, { tipo: 'triangle', vol: 0.3, fin: 880 }); }],
    carga: [1.2, h => { [0, 0.3, 0.54, 0.74, 0.9, 1.02].forEach((t, i) => LAT(h, t, 0.5 + i * 0.09)); h.o(146.8, 1.15, { tipo: 'sawtooth', vol: 0.22, fin: 587, at: 0.5, pasa: 1400 }); h.r(1.1, { de: 300, a: 1800, vol: 0.22, at: 0.7 }); }], suelta: [0.34, h => h.r(0.32, { de: 400, a: 1700, vol: 1, at: 0.06, q: 0.6 })],
    mega: [1.4, h => { h.r(0.12, { de: 1000, a: 300, q: 1.2, vol: 1 }); h.b(160, 0.5, 1); LAT(h, 0.34, 0.9); [293.7, 440, 587.3].forEach(f => h.o(f, 1.2, { tipo: 'sawtooth', vol: 0.12, pasa: 1800, at: 0.02 })); }], firma: [0.5, h => { h.r(0.05, { de: 1100, a: 620, q: 1.6, vol: 0.9 }); h.r(0.05, { de: 1300, a: 700, q: 1.6, vol: 0.9, en: 0.11 }); h.b(150, 0.25, 0.8, 0.24); h.o(587, 0.25, { tipo: 'triangle', vol: 0.25, en: 0.24 }); }] },
  oferio: {   /* yunque, forja y martillo */
    leve: [0.3, h => { h.m(560, YUNQUE, 0.26, { vol: 0.4 }); h.b(140, 0.1, 0.5); }], duro: [0.7, h => { h.m(310, YUNQUE, 0.66, { vol: 0.5 }); h.b(100, 0.3, 0.9); h.r(0.4, { k: 'chispa', tipo: 'highpass', de: 3000, vol: 0.6, en: 0.02 }); }],
    aire: [0.24, h => h.r(0.22, { de: 320, a: 900, vol: 0.9, at: 0.07 })], paso: [0.13, h => { h.b(105, 0.11, 0.9); h.m(900, YUNQUE, 0.06, { vol: 0.08 }); }], tiro: [0.4, h => { h.m(720, YUNQUE, 0.3, { vol: 0.35 }); h.r(0.35, { k: 'chispa', tipo: 'highpass', de: 2600, vol: 0.7 }); }],
    carga: [1.2, h => { [0, 0.34, 0.62, 0.86, 1.04].forEach((t, i) => h.m(420 + i * 60, YUNQUE, 0.2, { vol: 0.25 + i * 0.03, en: t })); h.r(1.15, { k: 'pardo', tipo: 'lowpass', de: 300, a: 1600, vol: 0.9, at: 0.8 }); h.r(1.1, { k: 'chispa', tipo: 'highpass', de: 2500, vol: 0.5, at: 0.5 }); }], suelta: [0.4, h => h.r(0.38, { de: 200, a: 900, vol: 1, at: 0.14, q: 0.6 })],
    mega: [1.9, h => { h.b(110, 0.6, 1); h.m(174, YUNQUE, 1.8, { vol: 0.5 }); h.m(233, YUNQUE, 1.2, { vol: 0.2 }); h.r(0.9, { k: 'chispa', tipo: 'highpass', de: 2200, vol: 0.9 }); h.r(0.1, { de: 1800, a: 300, vol: 0.8 }); }], firma: [0.7, h => { h.m(520, YUNQUE, 0.2, { vol: 0.35 }); h.m(390, YUNQUE, 0.5, { vol: 0.5, en: 0.17 }); h.b(110, 0.3, 0.7, 0.17); }] },
  tica: {   /* resortes: se comprime, se estira y vuelve */
    leve: [0.24, h => h.o(310, 0.22, { tipo: 'triangle', vol: 0.7, fin: 520, vib: 90, rapido: 31 })], duro: [0.55, h => { h.o(170, 0.52, { tipo: 'triangle', vol: 0.8, fin: 420, vib: 120, rapido: 21 }); h.o(510, 0.4, { vol: 0.25, fin: 260, vib: 80, rapido: 27 }); }],
    aire: [0.2, h => { h.o(260, 0.18, { vol: 0.5, fin: 640, at: 0.04 }); h.r(0.17, { de: 900, a: 2600, vol: 0.35, at: 0.05 }); }], paso: [0.1, h => h.o(300, 0.08, { vol: 0.5, fin: 430 })], tiro: [0.4, h => h.o(240, 0.38, { tipo: 'triangle', vol: 0.7, fin: 900, vib: 110, rapido: 24 })],
    carga: [1.2, h => { h.o(520, 1.15, { tipo: 'triangle', vol: 0.45, fin: 120, vib: 26, rapido: 14, at: 0.1 }); for (let i = 0; i < 12; i++) h.o(900 - i * 50, 0.05, { tipo: 'square', vol: 0.07, en: 0.05 + i * 0.09 * (1 - i * 0.012), pasa: 2400 }); }], suelta: [0.4, h => { h.o(130, 0.36, { tipo: 'triangle', vol: 0.9, fin: 1100, at: 0.01 }); h.r(0.3, { de: 700, a: 3200, vol: 0.4, at: 0.05 }); }],
    mega: [1.6, h => { h.b(150, 0.4, 0.9); h.o(140, 1.5, { tipo: 'triangle', vol: 0.8, fin: 300, vib: 170, rapido: 12 }); h.o(587, 1.1, { vol: 0.25, fin: 440, vib: 150, rapido: 17 }); h.r(0.12, { de: 2000, a: 500, vol: 0.6 }); }], firma: [0.55, h => { h.o(260, 0.25, { tipo: 'triangle', vol: 0.6, fin: 620, vib: 60, rapido: 26 }); h.o(620, 0.3, { tipo: 'triangle', vol: 0.5, fin: 420, vib: 90, rapido: 22, en: 0.2 }); }] },
  subsi: {   /* pulsos electrónicos y turbina */
    leve: [0.16, h => { h.o(980, 0.06, { tipo: 'square', vol: 0.3, pasa: 3600 }); h.o(1470, 0.09, { tipo: 'square', vol: 0.25, en: 0.045, pasa: 4200 }); h.b(200, 0.08, 0.4); }], duro: [0.45, h => { h.o(700, 0.3, { tipo: 'sawtooth', vol: 0.45, fin: 110, pasa: 2600 }); h.r(0.4, { de: 900, a: 250, vol: 0.5, q: 2 }); h.o(1400, 0.12, { tipo: 'square', vol: 0.14, en: 0.06, pasa: 5000 }); }],
    aire: [0.2, h => { h.r(0.18, { de: 1400, a: 2600, q: 3, vol: 0.9, at: 0.03 }); h.o(220, 0.17, { tipo: 'sawtooth', vol: 0.15, fin: 440, pasa: 1500 }); }], paso: [0.08, h => { h.o(420, 0.04, { tipo: 'square', vol: 0.22, pasa: 1800 }); h.b(160, 0.05, 0.4); }], tiro: [0.34, h => { h.o(1250, 0.28, { tipo: 'sawtooth', vol: 0.4, fin: 240, pasa: 3200 }); h.o(1880, 0.08, { vol: 0.2 }); }],
    carga: [1.2, h => { h.o(90, 1.15, { tipo: 'sawtooth', vol: 0.4, fin: 620, at: 0.6, pasa: 1800 }); h.r(1.15, { de: 400, a: 3000, q: 2, vol: 0.6, at: 0.8 }); [0, 0.25, 0.45, 0.62, 0.76, 0.88, 0.98, 1.07].forEach(t => h.o(1320, 0.05, { tipo: 'square', vol: 0.12, en: t, pasa: 4000 })); }], suelta: [0.6, h => { h.r(0.55, { de: 2600, a: 500, vol: 1, at: 0.02, q: 0.7 }); h.o(300, 0.5, { tipo: 'sawtooth', vol: 0.25, fin: 90, pasa: 900 }); }],
    mega: [1.6, h => { h.b(130, 0.6, 1); h.r(1.4, { tipo: 'lowpass', de: 2600, a: 130, vol: 0.9 }); [880, 1174.7, 1760].forEach((f, i) => h.o(f, 0.5, { tipo: 'square', vol: 0.09, en: 0.08 + i * 0.09, pasa: 4200 })); }], firma: [0.6, h => { [587, 880, 1174.7].forEach((f, i) => h.o(f, 0.13, { tipo: 'square', vol: 0.25, en: i * 0.08, pasa: 3600 })); h.r(0.4, { de: 500, a: 2600, q: 2, vol: 0.3, at: 0.2, en: 0.12 }); }] },
  muro: {   /* piedra, hierro y peso */
    leve: [0.2, h => { h.m(185, PIEDRA, 0.16, { vol: 0.5 }); h.r(0.1, { k: 'grano', de: 1500, a: 600, vol: 0.9 }); }], duro: [0.6, h => { h.b(82, 0.5, 1); h.m(118, PIEDRA, 0.4, { vol: 0.5 }); h.r(0.5, { k: 'grano', de: 1100, a: 240, vol: 1 }); h.m(340, YUNQUE, 0.35, { vol: 0.1 }); }],
    aire: [0.28, h => { h.r(0.26, { de: 180, a: 520, vol: 1, at: 0.09 }); h.r(0.2, { k: 'grano', de: 900, vol: 0.3 }); }], paso: [0.2, h => { h.b(74, 0.17, 1); h.r(0.12, { k: 'grano', de: 800, a: 300, vol: 0.7 }); }], tiro: [0.4, h => { h.m(150, PIEDRA, 0.3, { vol: 0.5 }); h.r(0.35, { k: 'grano', de: 700, a: 1600, vol: 0.9, at: 0.05 }); }],
    carga: [1.2, h => { h.r(1.15, { k: 'grano', de: 260, a: 1100, vol: 1, at: 0.6 }); h.o(46, 1.15, { tipo: 'sawtooth', vol: 0.5, fin: 92, at: 0.7, pasa: 420 }); [0.2, 0.55, 0.85].forEach(t => h.m(150, PIEDRA, 0.15, { vol: 0.3, en: t })); }], suelta: [0.45, h => { h.r(0.42, { k: 'pardo', tipo: 'lowpass', de: 900, a: 300, vol: 1, at: 0.05 }); h.b(85, 0.3, 0.8); }],
    mega: [1.9, h => { h.b(78, 0.9, 1); h.b(60, 0.7, 0.8, 0.13); h.m(96, PIEDRA, 0.9, { vol: 0.5 }); h.r(1.6, { k: 'grano', de: 1400, a: 180, vol: 1 }); h.m(208, GONG, 1.4, { vol: 0.14 }); }], firma: [0.6, h => { h.b(80, 0.4, 1, 0.12); h.m(150, PIEDRA, 0.3, { vol: 0.5, en: 0.12 }); h.r(0.5, { k: 'grano', de: 900, a: 300, vol: 0.7 }); }] },
  volta: {   /* descargas breves */
    leve: [0.13, h => { h.r(0.1, { k: 'rayo', tipo: 'highpass', de: 900, vol: 0.8 }); h.o(1900, 0.07, { tipo: 'sawtooth', vol: 0.2, fin: 300, pasa: 4000 }); }], duro: [0.36, h => { h.r(0.3, { k: 'rayo', tipo: 'highpass', de: 500, vol: 0.9 }); h.o(2400, 0.16, { tipo: 'sawtooth', vol: 0.35, fin: 110, pasa: 4200 }); h.b(160, 0.14, 0.6); }],
    aire: [0.12, h => { h.r(0.11, { de: 1800, a: 4200, vol: 0.9, at: 0.02 }); h.r(0.08, { k: 'rayo', tipo: 'highpass', de: 2500, vol: 0.2 }); }], paso: [0.06, h => h.r(0.045, { de: 2400, a: 1200, vol: 0.5 })], tiro: [0.3, h => { h.r(0.28, { k: 'rayo', de: 1800, a: 900, q: 0.6, vol: 0.9 }); h.o(1500, 0.2, { tipo: 'sawtooth', vol: 0.25, fin: 400, pasa: 4000 }); }],
    carga: [1.2, h => { h.r(1.15, { k: 'rayo', de: 500, a: 3200, q: 0.7, vol: 0.8, at: 0.7 }); h.o(110, 1.15, { tipo: 'sawtooth', vol: 0.3, fin: 220, at: 0.5, pasa: 900 }); h.o(1100, 1.1, { vol: 0.12, fin: 3300, at: 0.8 }); }], suelta: [0.35, h => { h.r(0.3, { k: 'rayo', tipo: 'highpass', de: 700, vol: 1 }); h.o(3000, 0.2, { tipo: 'sawtooth', vol: 0.3, fin: 200, pasa: 4500 }); }],
    mega: [1.6, h => { h.r(0.5, { k: 'rayo', tipo: 'highpass', de: 300, vol: 1 }); h.r(1.5, { k: 'pardo', tipo: 'lowpass', de: 1600, a: 100, vol: 1 }); h.b(120, 0.5, 0.9); h.r(0.7, { k: 'rayo', de: 2600, a: 900, vol: 0.5, en: 0.35 }); }], firma: [0.4, h => { h.r(0.12, { k: 'rayo', tipo: 'highpass', de: 900, vol: 0.8 }); h.r(0.25, { k: 'rayo', tipo: 'highpass', de: 600, vol: 0.9, en: 0.14 }); h.o(2400, 0.2, { tipo: 'sawtooth', vol: 0.25, fin: 300, en: 0.14, pasa: 4000 }); }] },
  nopo: {   /* monedas, sello y campana solemne */
    leve: [0.26, h => { h.m(2093, MONEDA, 0.22, { vol: 0.28 }); h.b(170, 0.1, 0.5); }], duro: [0.7, h => { h.b(112, 0.3, 0.9); h.m(440, GONG, 0.6, { vol: 0.25 }); lluvia(h, 5, 0.25, 1760, 0.16, 0.05); }],
    aire: [0.24, h => { h.r(0.22, { de: 600, a: 1300, vol: 0.9, at: 0.07 }); h.m(2637, MONEDA, 0.08, { vol: 0.03, en: 0.08 }); }], paso: [0.1, h => { h.b(150, 0.07, 0.6); h.o(1300, 0.03, { vol: 0.12 }); }], tiro: [0.4, h => { lluvia(h, 4, 0.14, 1976, 0.25); h.o(880, 0.3, { tipo: 'triangle', vol: 0.2, fin: 1320 }); }],
    carga: [1.2, h => { [146.8, 220, 293.7].forEach((f, i) => h.o(f, 1.15, { tipo: 'sawtooth', vol: 0.2, at: 0.5 + i * 0.1, pasa: 1100 })); [0, 0.4, 0.72, 0.96].forEach((t, i) => h.m(587 * [1, 1.122, 1.189, 1.335][i], GONG, 0.3, { vol: 0.14, en: t })); }], suelta: [0.4, h => h.r(0.38, { de: 300, a: 1100, vol: 1, at: 0.12, q: 0.6 })],
    mega: [2, h => { h.b(105, 0.5, 1); h.r(0.06, { de: 1300, a: 400, vol: 0.8 }); h.m(146.8, GONG, 1.9, { vol: 0.45 }); [293.7, 370, 440].forEach(f => h.o(f, 1.5, { tipo: 'sawtooth', vol: 0.09, pasa: 1500, at: 0.02 })); lluvia(h, 14, 0.9, 1568, 0.16, 0.12); }], firma: [0.8, h => { h.m(293.7, GONG, 0.7, { vol: 0.3 }); lluvia(h, 4, 0.25, 1976, 0.2, 0.08); }] },
  exte: {   /* hojas de un lado, vapor y válvulas del otro */
    leve: [0.22, h => { h.r(0.2, { k: 'grano', tipo: 'highpass', de: 2200, vol: 1 }); h.b(180, 0.09, 0.5); }], duro: [0.6, h => { h.b(108, 0.28, 0.9); h.r(0.5, { tipo: 'highpass', de: 3200, a: 1800, vol: 0.45, at: 0.015 }); h.r(0.35, { k: 'grano', tipo: 'highpass', de: 1800, vol: 0.9 }); h.m(260, YUNQUE, 0.16, { vol: 0.14 }); }],
    aire: [0.24, h => { h.r(0.22, { k: 'grano', tipo: 'highpass', de: 1700, vol: 0.9, at: 0.04 }); h.r(0.2, { de: 600, a: 1500, vol: 0.5, at: 0.05 }); }], paso: [0.1, h => { h.b(140, 0.06, 0.5); h.r(0.08, { k: 'grano', tipo: 'highpass', de: 2600, vol: 0.5 }); }], tiro: [0.5, h => { h.r(0.45, { tipo: 'highpass', de: 2400, a: 1200, vol: 0.5, at: 0.02 }); h.o(140, 0.2, { tipo: 'square', vol: 0.3, fin: 70, pasa: 500 }); }],
    carga: [1.2, h => { h.r(1.15, { k: 'grano', tipo: 'highpass', de: 1400, vol: 0.9, at: 0.7 }); h.r(1.15, { de: 500, a: 2600, q: 1.6, vol: 0.5, at: 0.9 }); [0, 0.28, 0.5, 0.68, 0.83, 0.96, 1.07].forEach(t => h.o(95, 0.09, { tipo: 'square', vol: 0.35, en: t, fin: 60, pasa: 420 })); }], suelta: [0.7, h => { h.r(0.65, { tipo: 'highpass', de: 3800, a: 1100, vol: 0.8, at: 0.02 }); h.o(120, 0.25, { tipo: 'square', vol: 0.3, fin: 55, pasa: 500 }); }],
    mega: [1.9, h => { h.b(98, 0.6, 1); h.r(1.7, { tipo: 'bandpass', de: 3400, a: 500, q: 0.5, vol: 0.7 }); h.r(1.3, { k: 'grano', tipo: 'highpass', de: 1500, vol: 1, en: 0.05 }); h.o(73.4, 1.3, { tipo: 'sawtooth', vol: 0.3, fin: 40, pasa: 420 }); }], firma: [0.6, h => { h.r(0.3, { k: 'grano', tipo: 'highpass', de: 2000, vol: 1 }); h.r(0.35, { tipo: 'highpass', de: 3600, a: 1500, vol: 0.5, en: 0.22, at: 0.02 }); h.b(120, 0.15, 0.6, 0.2); }] }
};

/* ── Ambientes ── un fondo continuo que se repite y detalles sueltos que caen al azar, siempre en segundo plano */
const NUBE = (h, seg, de, vol, k = 'pardo', tipo = 'lowpass') => h.r(seg, { k, tipo, de, vol, at: seg * 0.5 });
export const LUGARES = {
  bolsa: { fondo: [[240, 'pardo', 'lowpass', 1, 0.13], [900, 'blanco', 'bandpass', 0.05, 0.19]], cada: 2.6, suelto: {
    tablero: [0.3, h => [1568, 1568, 1976].forEach((f, i) => h.o(f, 0.05, { tipo: 'triangle', vol: 0.5, en: i * 0.09 }))], papel: [0.4, h => h.r(0.35, { k: 'grano', tipo: 'highpass', de: 2600, vol: 0.8, at: 0.06 })], campana: [1.8, h => h.m(523, GONG, 1.7, { vol: 0.3 })], ciudad: [1.4, h => h.o(233, 1.2, { tipo: 'triangle', vol: 0.3, at: 0.2, pasa: 500 })] } },
  puerto: { fondo: [[520, 'blanco', 'lowpass', 0.55, 0.16], [260, 'pardo', 'lowpass', 0.5, 0.07], [1500, 'blanco', 'bandpass', 0.06, 0.11]], cada: 3.2, suelto: {
    gaviota: [0.9, h => [0, 0.26, 0.5].forEach((t, i) => h.o(1500 - i * 90, 0.22, { tipo: 'triangle', vol: 0.4, fin: 950, en: t, at: 0.05, vib: 60, rapido: 30 }))], cadena: [0.5, h => [0, 0.08, 0.15, 0.24].forEach(t => h.m(980 + t * 900, YUNQUE, 0.08, { vol: 0.25, en: t }))], sirena: [1.9, h => { h.o(110, 1.8, { tipo: 'sawtooth', vol: 0.5, at: 0.3, pasa: 380 }); h.o(138.6, 1.8, { tipo: 'sawtooth', vol: 0.4, at: 0.3, pasa: 380 }); }], ola: [1.9, h => h.r(1.8, { de: 400, a: 1400, vol: 0.7, at: 0.8 })] } },
  feria: { fondo: [[520, 'grano', 'bandpass', 1, 0.31], [1050, 'grano', 'bandpass', 0.5, 0.43], [260, 'pardo', 'lowpass', 0.35, 0.09]], cada: 1.9, suelto: {
    toldo: [0.45, h => { h.r(0.16, { tipo: 'lowpass', de: 900, a: 300, vol: 0.9, at: 0.03 }); h.r(0.14, { tipo: 'lowpass', de: 700, vol: 0.6, en: 0.2, at: 0.03 }); }], cajon: [0.25, h => { h.m(240, PIEDRA, 0.12, { vol: 0.5 }); h.m(290, PIEDRA, 0.1, { vol: 0.35, en: 0.11 }); }], cencerro: [0.5, h => h.m(830, [[1, 1], [1.5, 0.8]], 0.4, { vol: 0.35 })], monedas: [0.4, h => lluvia(h, 3, 0.15, 2093, 0.3)] } },
  boveda: { fondo: [[120, 'pardo', 'lowpass', 1, 0.05], [380, 'pardo', 'bandpass', 0.5, 0.11]], ritmo: true, cada: 3.4, suelto: {
    cerrojo: [0.7, h => { h.b(130, 0.15, 0.8); h.m(330, YUNQUE, 0.5, { vol: 0.25, en: 0.07 }); }], resuena: [1.9, h => h.m(98, GONG, 1.8, { vol: 0.5 })], moneda: [0.4, h => lluvia(h, 2, 0.14, 2349, 0.35)], rueda: [0.8, h => { for (let i = 0; i < 7; i++) h.m(600, YUNQUE, 0.05, { vol: 0.2, en: i * 0.1 }); }] } },
  islas: { fondo: [[1100, 'blanco', 'lowpass', 0.42, 0.06], [2600, 'blanco', 'bandpass', 0.08, 0.17], [240, 'pardo', 'lowpass', 0.35, 0.09]], cada: 2.3, suelto: {
    pajaro: [0.6, h => [0, 0.14, 0.27].forEach((t, i) => h.o(2600 + i * 260, 0.1, { vol: 0.35, fin: 3500 - i * 300, en: t, at: 0.02 }))], silbo: [0.7, h => h.o(1750, 0.6, { vol: 0.3, fin: 2300, at: 0.15, vib: 70, rapido: 11 })], hojas: [0.9, h => NUBE(h, 0.85, 1900, 0.9, 'grano', 'highpass')], aspa: [0.9, h => h.r(0.85, { de: 260, a: 700, vol: 0.9, at: 0.4 })] } }
};

const listo = X => new Promise((si, no) => { X.oncomplete = e => si(e.renderedBuffer); const p = X.startRendering(); if (p && p.then) p.then(si, no); });
/* Junta las recetas en una tira. Devuelve { b: muestras, de: { nombre: [inicio, duración] } }, cada tramo con el mismo pico */
export async function tira(recetas, hz = HZ) {
  const de = {}; let t = 0.02; for (const k in recetas) { de[k] = [t, recetas[k][0] + 0.03]; t += recetas[k][0] + 0.06; }
  const X = new OFF(1, Math.ceil(t * hz), hz), R = ruidos(X); for (const k in recetas) recetas[k][1](taller(X, R, X.destination, de[k][0]));
  const b = await listo(X), d = b.getChannelData(0); for (const k in de) { const a = Math.floor(de[k][0] * hz), z = Math.min(d.length, Math.ceil((de[k][0] + de[k][1]) * hz)); let p = 0; for (let i = a; i < z; i++) p = Math.max(p, Math.abs(d[i])); const g = p > 0.001 ? 0.9 / p : 0, f = Math.min(z - a, hz * 0.006 | 0); for (let i = a; i < z; i++) d[i] *= g * Math.min(1, (z - i) / f); }
  return { b, de };
}
/* Fondo de un lugar: 12 segundos que se repiten sin corte. Cada capa sube y baja despacio un número entero de veces */
export async function fondo(id, hz = 22050) {
  const seg = 12, X = new OFF(1, seg * hz, hz), R = ruidos(X), L = LUGARES[id]; X.createGain();
  for (const [f, k, tipo, v, lento] of L.fondo) { const s = X.createBufferSource(), q = X.createBiquadFilter(), g = X.createGain(), o = X.createOscillator(), a = X.createGain(); s.buffer = R[k]; s.loop = true; q.type = tipo; q.frequency.value = f; q.Q.value = 0.7; g.gain.value = v * 0.6; o.frequency.value = Math.max(1, Math.round(lento * seg)) / seg; a.gain.value = v * 0.38; o.connect(a).connect(g.gain); s.connect(q).connect(g).connect(X.destination); s.start(); o.start(); }
  if (L.ritmo) for (let i = 0; i < 24; i++) { const h = taller(X, R, X.destination, i * 0.5 + 0.01); h.m(i % 4 ? 760 : 520, YUNQUE, 0.05, { vol: i % 4 ? 0.05 : 0.09 }); }   /* engranajes */
  const b = await listo(X), d = b.getChannelData(0), n = hz * 0.05 | 0; let p = 0; for (let i = 0; i < n; i++) { const k = i / n; d[i] = d[i] * k + d[d.length - n + i] * (1 - k); } for (let i = 0; i < d.length; i++) p = Math.max(p, Math.abs(d[i])); for (let i = 0; i < d.length; i++) d[i] *= 0.9 / p; b.fin = seg - 0.05; return b;
}
export const puede = !!OFF; export { listo, ruidos, OFF, pi2 };
