/* Megachoque · cruz del celular, como la de Desterrado: el pulgar se desliza de una dirección a otra sin levantarse y en diagonal valen las dos.
   juego.js sigue leyendo su palanca de siempre: la cruz le avisa como si fuera un dedo, así que cada dirección hace lo mismo que antes. */
const cruz = document.getElementById('mcCruz'), pal = document.getElementById('mcPalanca'), YO = 7777, X0 = 300, Y0 = 300, LARGO = 46; let dedo = null, va = '';
const avisa = (t, x = 0, y = 0) => pal.dispatchEvent(new PointerEvent(t, { pointerId: YO, clientX: X0 + x * LARGO, clientY: Y0 - y * LARGO, cancelable: true }));
function lee(e) {
  const r = cruz.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = r.y + r.height / 2 - e.clientY, X = Math.abs(x), Y = Math.abs(y); let h = 0, v = 0;
  if (Math.hypot(x, y) > r.width * 0.09) { if (X >= Y * 0.6) h = Math.sign(x); if (Y > X * 0.6) v = Math.sign(y); }
  if (va === h + ',' + v) return; va = h + ',' + v; avisa('pointermove', h, v); for (const [d, on] of [['izq', h < 0], ['der', h > 0], ['arriba', v > 0], ['abajo', v < 0]]) cruz.querySelector('[data-d=' + d + ']').classList.toggle('on', on); }
function suelta() { if (dedo === null) return; dedo = null; va = ''; avisa('pointerup'); cruz.querySelectorAll('.on').forEach(q => q.classList.remove('on')); }
cruz.addEventListener('pointerdown', e => { e.preventDefault(); if (dedo !== null) return; dedo = e.pointerId; try { cruz.setPointerCapture(dedo); } catch (x) {} avisa('pointerdown'); lee(e); });
cruz.addEventListener('pointermove', e => { if (e.pointerId === dedo) lee(e); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => cruz.addEventListener(n, e => { if (e.pointerId === dedo) suelta(); })); cruz.addEventListener('contextmenu', e => e.preventDefault());
/* si sale una pregunta o se cambia de pestaña con el dedo puesto, el luchador no se queda corriendo */
new MutationObserver(suelta).observe(document.getElementById('mcTactil'), { attributes: true, attributeFilter: ['hidden'] }); document.addEventListener('visibilitychange', suelta); addEventListener('blur', suelta);
