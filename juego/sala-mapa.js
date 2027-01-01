/* Dibujo de la sala para proyectar: arenas con sus luchadores, ordenadas por puntos. Contrato de base/sala-docente.js: { montar, pintar, limpiar } */
import { leerLugar, arena, TONOS } from './arenas.js';
export const tonoDe = p => ({ dema: '#ff4d6d', oferio: '#ff9f1c', tica: '#2ec4b6', subsi: '#4d8dff', muro: '#8d99ae', volta: '#b15cff', nopo: '#1fbf83', exte: '#a4d42e' })[String(p || '')] || '';
export function crearMapaSala() {
  let caja = null; const F = new Map(), pon = (e, x) => { if (e.textContent !== x) e.textContent = x; };
  return {
    montar(c) { caja = c; caja.textContent = ''; caja.classList.add('mc-mapa'); }, limpiar() { F.forEach(f => f.remove()); F.clear(); },
    pintar(js, sala) {
      const eq = (sala && sala.eq) || {}, A = new Map(); js.forEach(j => { const q = leerLugar(eq[j.id]); if (!q) return; if (!A.has(q.g)) A.set(q.g, []); A.get(q.g).push({ j, s: q.s }); }); F.forEach((f, g) => { if (!A.has(g)) { f.remove(); F.delete(g); } });
      [...A].sort((a, b) => a[0] - b[0]).forEach(([g, L]) => { let f = F.get(g); if (!f) { f = document.createElement('div'); f.className = 'arena'; f.innerHTML = '<h3></h3>'; pon(f.firstChild, 'Arena ' + arena(g)); F.set(g, f); caja.append(f); }
        const van = new Set(L.map(x => x.j.id)); [...f.querySelectorAll('.quien')].forEach(d => { if (!van.has(d.dataset.id)) d.remove(); });
        L.sort((a, b) => b.j.puntos - a.j.puntos || a.s - b.s).forEach(({ j, s }, i) => { let d = [...f.children].find(x => x.dataset.id === j.id); if (!d) { d = document.createElement('div'); d.className = 'quien'; d.dataset.id = j.id; d.innerHTML = '<i class="cara"></i><span></span><b></b>'; f.append(d); } if (f.children[i + 1] !== d) f.insertBefore(d, f.children[i + 1]); d.style.setProperty('--c', TONOS[s]); d.classList.toggle('off', !j.activo); if (d.dataset.p !== j.personaje && tonoDe(j.personaje)) { d.dataset.p = j.personaje; d.firstChild.style.background = 'url("' + new URL('./podio/cara-' + j.personaje + '.webp', import.meta.url).href + '") center / cover'; } pon(d.children[1], j.nombre); pon(d.children[2], String(j.puntos)); }); });
    }
  };
}
