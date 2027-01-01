/* Materiales de MEGACHOQUE sobre Babylon.js: tela, cuero, piel, barniz, acero y oro para los luchadores; piedra, madera y planta para los
   escenarios. De qué está hecho cada punto viaja en el alfa del color (modelos/comun.py, HECHO) y se lee con vMat: vColor.a no sirve,
   porque Babylon lo deja en 1 cuando la malla no es transparente. La textura se proyecta por los tres lados,
   así que los modelos no necesitan coordenadas. Reflejos calculados con un cielo sencillo: brillan sin cargar mapas pesados. */
import { StandardMaterial, MaterialPluginBase, Color3, Texture } from './motor/babylon.js';
const lin = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const AIRE = { alto: lin('#fff0dc'), medio: lin('#e8b49a'), bajo: lin('#4a3048'), sol: lin('#fff2c8'), bruma: lin('#ecc4b0'), dir: [0.35, 0.8, 0.5], lejos: 46, cerca: -6 };
export const aire = o => { for (const k in o) AIRE[k] = typeof o[k] === 'string' ? lin(o[k]) : o[k]; };
const COMUN = `
vec3 cieloDe(vec3 r){float h=r.y;vec3 c=mix(uMedio,uAlto,smoothstep(0.0,0.75,h));c=mix(c,uBajo,smoothstep(0.02,-0.3,h));float s=max(dot(r,normalize(uDir)),0.0);return c+uSol*(pow(s,40.0)*1.4+pow(s,6.0)*0.25);}
float tres(vec3 p,vec3 n,vec3 can){vec3 w=pow(abs(n),vec3(3.0));w/=(w.x+w.y+w.z);return dot(texture2D(tDet,p.zy).rgb,can)*w.x+dot(texture2D(tDet,p.xz).rgb,can)*w.y+dot(texture2D(tDet,p.xy).rgb,can)*w.z;}
vec3 relieve(vec3 n,vec3 p,float h,float k){vec3 a=dFdx(p),b=dFdy(p);vec3 r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-clamp(k,0.0,1.0)*g+vec3(1e-9));}
float cerca(float a,float b){return clamp(1.0-abs(a-b)*9.0,0.0,1.0);}`;
class Vestido extends MaterialPluginBase {
  constructor(m, o) { super(m, 'Vestido', 200, { VESTIDO: false, CUERPO: false, PISO: false, CARA: false }); this.o = o; this.destello = 0; this.fuego = 0; this.pulso = 0; this.filo = [1, 0.85, 0.7]; this._enable(true); }
  getClassName() { return 'Vestido'; }
  prepareDefines(d) { d.VESTIDO = true; d.CUERPO = !!this.o.cuerpo; d.PISO = !!this.o.piso; d.CARA = !!this.o.cara; }
  isReadyForSubMesh() { return this.o.tex.isReady() && (!this.o.piso || this.o.piso.isReady()); }
  getSamplers(s) { s.push('tDet', 'tPiso'); }
  getUniforms() { const v3 = ['uAlto', 'uMedio', 'uBajo', 'uSol', 'uDir', 'uBruma', 'uFilo'], v4 = ['uEst']; return { ubo: [...v3.map(name => ({ name, size: 3, type: 'vec3' })), ...v4.map(name => ({ name, size: 4, type: 'vec4' }))], fragment: v3.map(n => 'uniform vec3 ' + n + ';').join('') + 'uniform vec4 uEst;' }; }
  bindForSubMesh(u) { const A = AIRE; for (const [n, v] of [['uAlto', A.alto], ['uMedio', A.medio], ['uBajo', A.bajo], ['uSol', A.sol], ['uDir', A.dir], ['uBruma', A.bruma], ['uFilo', this.filo]]) u.updateFloat3(n, v[0], v[1], v[2]); if (this.o.cuerpo) u.updateFloat4('uEst', this.destello, this.fuego, this.pulso, 0); else u.updateFloat4('uEst', A.cerca, A.lejos, this.o.fondo ? 1 : 0, 0); u.setTexture('tDet', this.o.tex); if (this.o.piso) u.setTexture('tPiso', this.o.piso); }
  getCustomCode(t) {
    if (t === 'vertex') return { CUSTOM_VERTEX_DEFINITIONS: 'varying vec3 vLoc;varying vec3 vNlo;varying float vMat;', CUSTOM_VERTEX_MAIN_END: '\n#ifdef VERTEXCOLOR\nvMat=color.a;\n#else\nvMat=0.0;\n#endif\n#ifdef CUERPO\nvLoc=position;vNlo=normal;\n#else\nvLoc=worldPos.xyz;vNlo=normalize(mat3(finalWorld)*normal);\n#endif\n#ifdef CARA\n{float w=gl_Position.w,v=max(w-0.05,1.0);gl_Position.z=(1.0125786*v-2.0125786)/v*w;}\n#endif\n' };
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: 'varying vec3 vLoc;varying vec3 vNlo;varying float vMat;uniform sampler2D tDet;\n#ifdef PISO\nuniform sampler2D tPiso;\n#endif\n' + COMUN,
      CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `float mt=vMat;float espejo=0.0;float liso=0.0;
#ifdef CUERPO
float cuero=cerca(mt,0.2),piel=cerca(mt,0.4),barniz=cerca(mt,0.6),acero=cerca(mt,0.8),oro=smoothstep(0.86,0.97,mt),tela=1.0-smoothstep(0.02,0.12,mt);
float hT=tres(vLoc*2.6,vNlo,vec3(0.0,0.0,1.0)),hC=tres(vLoc*3.1,vNlo,vec3(1.0,0.0,0.0));
float hz=hT*tela+hC*cuero+hC*0.35*(acero+oro);normalW=relieve(normalW,vPositionW,hz*0.0032,1.0);
baseColor.rgb*=1.0+(hT-0.5)*0.2*tela+(hC-0.5)*0.28*cuero+(hC-0.5)*0.3*(acero+oro);
espejo=max(oro,acero*0.8);liso=barniz*0.6+cuero*0.22+piel*0.12;
#else
float madera=cerca(mt,0.2),planta=cerca(mt,0.4),barniz=cerca(mt,0.6),oro=smoothstep(0.86,0.97,mt),acero=cerca(mt,0.8);float lona=cerca(mt,0.3),lumbre=cerca(mt,0.5);float piedra=1.0-clamp(madera+planta*0.6+barniz+oro+acero+lona+lumbre,0.0,1.0);
#ifdef PISO
vec2 uvp=vec2(vPositionW.x/16.4+0.5,vPositionW.z/5.1+0.5);vec3 tp=texture2D(tPiso,uvp).rgb;baseColor.rgb=tp;float hz=dot(tp,vec3(0.4));normalW=relieve(normalW,vPositionW,hz*0.014,1.0);liso=0.22;espejo=0.0;
#else
float hP=tres(vLoc*0.34,vNlo,vec3(1.0,0.0,0.0))*0.65+tres(vLoc*1.1,vNlo,vec3(1.0,0.0,0.0))*0.35,hM=tres(vLoc.yxz*0.45,vNlo.yxz,vec3(0.0,1.0,0.0));
float hz=hP*(piedra+planta)+hM*0.5*madera+hP*0.2*(oro+acero);hz+=hP*0.18*lona;normalW=relieve(normalW,vPositionW,hz*mix(0.03,0.05,uEst.z),1.0);baseColor.rgb*=1.0+(hP-0.5)*0.22*lona+0.16*lona;baseColor.rgb*=1.0+(hP-0.5)*1.15*(piedra+planta)+(hM-0.5)*0.65*madera+(hP-0.5)*0.4*(oro+acero);espejo=max(oro,acero*0.7);liso=barniz*0.5;
#endif
#endif

#ifdef CUERPO
{float g=dot(baseColor.rgb,vec3(0.3,0.59,0.11));baseColor.rgb=max(mix(vec3(g),baseColor.rgb,1.22),0.0)*1.14;}
#endif
vec3 colPropio=baseColor.rgb;baseColor.rgb*=1.0-espejo*0.72;`,
      CUSTOM_FRAGMENT_BEFORE_FOG: `vec3 rr=reflect(-viewDirectionW,normalW);float fr=pow(1.0-max(dot(normalW,viewDirectionW),0.0),3.0);vec3 rf=cieloDe(rr);
color.rgb+=colPropio*rf*espejo*(0.95+fr)+rf*liso*(0.1+0.9*fr);
#ifdef CUERPO
color.rgb+=uFilo*fr*0.42*(0.35+0.65*smoothstep(-0.2,0.6,normalW.y+normalW.x*0.3))*(1.0-espejo*0.5);
color.rgb=mix(color.rgb,colPropio*1.3,smoothstep(0.45,0.48,mt)*(1.0-smoothstep(0.52,0.55,mt)));
color.rgb=mix(color.rgb,mix(color.rgb*vec3(1.5,0.62,0.12)+vec3(0.35,0.1,0.0)*(0.4+fr),color.rgb,0.12),uEst.y);
color.rgb=mix(color.rgb,vec3(1.0,0.97,0.9),clamp(uEst.x*(0.55+fr)+uEst.z*(0.12+fr),0.0,0.6));
#else
color.rgb=mix(color.rgb,colPropio*1.2,lumbre*0.8);
if(uEst.z>0.5){float g=dot(color.rgb,vec3(0.3,0.59,0.11));color.rgb=mix(uBruma,mix(vec3(g),color.rgb,mix(0.84,1.0,lumbre)),mix(0.88,1.0,lumbre));}
float lj=clamp((uEst.x-vPositionW.z)/uEst.y,0.0,1.0);lj=1.0-pow(1.0-lj,1.7);float bajo=smoothstep(-1.5,-11.0,vPositionW.y);color.rgb=mix(color.rgb,uBruma,clamp(lj*0.86+bajo*(uEst.z>0.5?0.6:0.75),0.0,0.97));
#endif
` };
  }
}
/* o: { cuerpo } luchadores · { cuerpo, cara } ojos, cejas y boca: se acercan 5 cm a la cámara (1 y 160: cerca y lejos de la cámara) para que no los tape el contorno de la cabeza · { piso: textura } · { fondo } lejano */
export function vestido(sc, tex, o = {}) { const m = new StandardMaterial('v', sc); m.sideOrientation = 1; m.maxSimultaneousLights = 2; m.specularColor = o.cuerpo ? new Color3(0.13, 0.12, 0.11) : new Color3(0.05, 0.05, 0.045); m.specularPower = 24; m.vestido = new Vestido(m, { tex, ...o }); return m; }
export const textura = (sc, n, repite = true) => { const t = new Texture(new URL('./tex/' + n + '.webp', import.meta.url).href, sc, false, false); t.wrapU = t.wrapV = repite ? 1 : 0; t.anisotropicFilteringLevel = 4; return t; };
