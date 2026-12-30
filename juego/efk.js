/* Efectos de Effekseer (licencia MIT, ver efk/LICENCIA-Effekseer.txt) sobre Babylon.js. Son un refuerzo: si no cargan, devuelve null
   y quedan los efectos propios de fx.js. Solo dibuja: nunca cambia reglas ni nota. */
const AQUI = new URL('./efk/', import.meta.url).href;
const guion = src => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('no llegó ' + src)); document.head.append(s); });
export async function crearEfk({ motor, camara, nombres, quieto = () => true, activo = () => true }) {
  try {
    const aire = ms => new Promise(r => setTimeout(r, ms));
    if (!window.effekseer) await guion(AQUI + 'effekseer.min.js'); const E = window.effekseer;
    if (!E.mcListo) await (E.mcListo = new Promise((ok, mal) => E.initRuntime(AQUI + 'effekseer.wasm', ok, () => mal(new Error('wasm')))));
    do await aire(60); while (!quieto());
    const c = E.createContext(), limpia = () => motor.wipeCaches(true); c.init(motor._gl, { instanceMaxCount: 1600, squareMaxCount: 1600 }); c.setRestorationOfStatesFlag(false); limpia();
    const F = {}; for (const n of nombres) { await aire(30); await new Promise((ok, mal) => { F[n] = c.loadEffect(AQUI + n + '.efk', 1, ok, (r, q) => mal(new Error(n + ' ' + r + ' ' + q))); }); limpia(); }
    let vivo = 0;
    return {
      lanza(n, x, y, z, o = {}) { if (!F[n] || !activo() || c.getRestInstancesCount() < 300) return false; const h = c.play(F[n], x, y, z); if (!h) return false; const e = o.esc || 1; h.setRotation(0, o.giro || 0, 0); h.setScale(e, e, e); vivo = 3; return true; },
      limpiar() { c.stopAll(); vivo = 0; },
      cuadro(dt) { if (vivo <= 0) return; vivo -= dt; if (dt > 0) c.update(Math.min(4, dt * 60)); c.setProjectionMatrix(camara.getProjectionMatrix().m); c.setCameraMatrix(camara.getViewMatrix().m); limpia(); c.draw(); limpia(); }
    };
  } catch (e) { console.info('Effekseer no disponible:', e && e.message); return null; }
}
