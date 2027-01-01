/* La partida en línea sigue aunque la ventana del juego no se vea, para que la sala no pierda la imagen.
   El navegador detiene el dibujo y frena los temporizadores de una ventana tapada, minimizada o en otra pestaña; un Worker no se frena.
   Aquí solo se sustituye ese pulso, y solo durante una partida en sala: en solitario, al ocultarse, el juego se pausa como siempre.
   Se carga antes que los demás. No cambia reglas, mensajes, preguntas ni notas. */
(() => {
  const real = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden').get, oculta = () => real.call(document), CADA = 66;
  const enSala = () => { const c = window.__mc; return !!(c && c.sala && !c.sala.solo && !c.terminado && !c.cerrada); }, sigue = () => oculta() && enSala();
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window), pon = window.setTimeout.bind(window), quita = window.clearTimeout.bind(window);
  let w = null, aviso = false; const cuadros = new Map(), relojes = new Map();
  try { w = new Worker(URL.createObjectURL(new Blob(['let p=0;onmessage=e=>{const[k,ms]=e.data;if(k==="pulso"){clearInterval(p);p=ms?setInterval(()=>postMessage("pulso"),ms):0}else setTimeout(()=>postMessage(k),ms)}'], { type: 'text/javascript' }))); } catch (e) { return; }
  w.onerror = () => { w = null; };
  const falla = e => pon(() => { throw e; }, 0);
  w.onmessage = e => {
    if (e.data !== 'pulso') { const f = relojes.get(e.data); if (f) f(); return; }
    if (!sigue()) return; const L = [...cuadros], t = performance.now();
    for (const [id, f] of L) if (cuadros.delete(id)) { caf(id); try { f(t); } catch (x) { falla(x); } }
  };
  window.requestAnimationFrame = f => { const id = raf(t => { cuadros.delete(id); f(t); }); cuadros.set(id, f); return id; };
  window.cancelAnimationFrame = id => { cuadros.delete(id); caf(id); };
  window.setTimeout = (f, ms, ...a) => {
    if (typeof f !== 'function' || !w || !sigue()) return pon(f, ms, ...a);
    const id = pon(() => { relojes.delete(id); f(...a); }, ms); relojes.set(id, () => { relojes.delete(id); quita(id); try { f(...a); } catch (x) { falla(x); } }); w.postMessage([id, +ms || 0]); return id;
  };
  window.clearTimeout = id => { relojes.delete(id); quita(id); };
  /* Durante el aviso de cambio se dice la verdad, para que el juego suelte las teclas y guarde el avance */
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculta() && (aviso || !w || !enSala()) });
  addEventListener('visibilitychange', () => { aviso = true; pon(() => { aviso = false; }, 0); if (w) w.postMessage(['pulso', oculta() ? CADA : 0]); }, true);
})();
