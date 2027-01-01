/* Lee los modelos de Blender (juego/modelos/*.glb). Cada malla se llama «<grupo>__<material>__n». Lector propio y corto: los archivos solo traen
   puntos, normales y colores, así no hace falta el cargador completo de Babylon. */
import { Mesh, VertexData } from './motor/babylon.js';
const G = new Map(), gama = c => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055, NC = { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1 }, TA = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
export async function cargar(nombre) {
  const r = await fetch(new URL('./modelos/' + nombre + '.glb', import.meta.url)); if (!r.ok) throw new Error(nombre + ' ' + r.status);
  const b = await r.arrayBuffer(), n = new DataView(b).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))), ini = 28 + n;
  const lee = (i, sale) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = TA[a.componentType], c = NC[a.type], paso = v.byteStride || c * T.BYTES_PER_ELEMENT, base = ini + (v.byteOffset || 0) + (a.byteOffset || 0), k = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1, o = new Float32Array(a.count * sale); for (let q = 0; q < a.count; q++) { const f = new T(b, base + q * paso, c); for (let w = 0; w < sale; w++) o[q * sale + w] = w < c ? f[w] / k : 1; } const x = a.extras; if (x && x.e) for (let q = 0; q < o.length; q++) o[q] = o[q] * x.e[q % 3] + x.m[q % 3]; /* escenarios en 16 bits: modelos/compacta.py */ return o; };
  for (const nd of j.nodes) { if (nd.mesh === undefined) continue; const [g, m] = nd.name.split('__'), k = m === 'luz' || m === 'piso' ? m : 'vivo'; let d = G.get(g); if (!d) G.set(g, d = {}); const q = d[k] || (d[k] = { p: [], n: [], c: [], i: [], t: 0 });
    for (const pr of j.meshes[nd.mesh].primitives) { const p = lee(pr.attributes.POSITION, 3), c = lee(pr.attributes.COLOR_0, 4), ix = lee(pr.indices, 1); if (!(j.accessors[pr.attributes.COLOR_0].extras || {}).srgb) for (let w = 0; w < c.length; w++) if (w % 4 < 3) c[w] = gama(c[w]); q.p.push(p); q.n.push(lee(pr.attributes.NORMAL, 3)); q.c.push(c); q.i.push(ix.map(x => x + q.t)); q.t += p.length / 3; } }
}
const junta = L => { const t = L.reduce((a, x) => a + x.length, 0), o = new Float32Array(t); let k = 0; for (const x of L) { o.set(x, k); k += x.length; } return o; };
export const hay = g => G.has(g);
/* mats: { vivo, luz }. Devuelve las mallas del grupo, colgadas de padre */
export function modelo(g, padre, mats, escena) {
  const d = G.get(g) || {}, L = []; for (const k in d) { const q = d[k]; if (!q.lista) q.lista = Object.assign(new VertexData(), { positions: junta(q.p), normals: junta(q.n), colors: junta(q.c), indices: Uint32Array.from(junta(q.i)) }); const o = new Mesh(g, escena); q.lista.applyToMesh(o); o.hasVertexAlpha = false; o.material = mats[k]; o.parent = padre; o.isPickable = false; o.esLuz = k === 'luz'; L.push(o); } return L;
}
