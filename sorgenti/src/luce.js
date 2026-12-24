// Cielo, foschia e ombre condivise da tutti i materiali.
import * as T from 'three';
import { SOLE } from './terreno.js';

export const U = { // valori comuni agli shader
  uSole: { value: new T.Vector3(...SOLE) }, uDatiT: { value: null }, uMeta: { value: 2047.5 }, uZona: { value: null }, uFoschia: { value: 0.00092 }, uTempo: { value: 0 }, uH: { value: null }, uOmbreO: { value: null }, uOmbraDa: { value: 40 }, uInv: { value: new T.Vector2() },
  uNotte: { value: 0 }, uTono: { value: 0 }, // 0 giorno, 1 notte: per il cielo e i materiali, e per la resa dei colori
  uFaroP: { value: new T.Vector3(0, -9999, 0) }, uFaroX: { value: new T.Vector3(1, 0, 0) }, uFaroZ: { value: new T.Vector3(0, 0, 1) }, uFaroK: { value: 0 }, // fari del mezzo, o torcia di chi cammina: posto, assi, forza
  uFuochi: { value: Array.from({ length: 4 }, () => new T.Vector4(0, -9999, 0, 0)) }, // i quattro fuochi più vicini a chi gioca: posto e forza (di notte illuminano davvero)
  uFuochiR: { value: new T.Vector4(1100, 1100, 1100, 1100) }, // fin dove arrivano, al quadrato: 33 m per un bidone, fino a 95 per una torcia di raffineria
  uUomo: { value: new T.Vector3(0, -9999, 0) }, // piedi di chi cammina
  uFermoPos: { value: new T.Vector3(0, -9999, 0) }, uFermoX: { value: new T.Vector3(1, 0, 0) }, uFermoZ: { value: new T.Vector3(0, 0, 1) }, uFermoM: { value: new T.Vector4(.62, 2, .62, .82) }, // mezzo parcheggiato più vicino: anche lui ha l'ombra di contatto
  uAutoPos: { value: new T.Vector3() }, uAutoX: { value: new T.Vector3(1, 0, 0) }, uAutoZ: { value: new T.Vector3(0, 0, 1) }, uAutoM: { value: new T.Vector4(.62, 2, .62, .82) }, // mezzo del giocatore: posto, assi, ingombro dell'ombra di contatto
};

/** Giorno e notte: colore e forza della luce che fa le ombre, quanto rischiara il cielo, esposizione */
export const LUCI = [{ col: [1, .74, .47], forza: 5.2, cielo: 1.35, esposizione: .90 }, { col: [.50, .68, 1], forza: 2.3, cielo: 6.2, esposizione: 1.55 }];

export const ATMOSFERA = /* glsl */`
uniform vec3 uSole; uniform float uFoschia, uNotte; uniform highp sampler2D uDatiT; uniform float uMeta;
uniform vec3 uFaroP, uFaroX, uFaroZ; uniform float uFaroK; uniform vec4 uFuochi[4], uFuochiR;
float fascio(vec3 p) { // quanta luce dei fari arriva nel punto p del mondo
  vec3 v = p - uFaroP; float a = dot(v, uFaroZ); if (uFaroK <= 0. || a < .15) return 0.; float x = dot(v, uFaroX) / a, y = dot(v, cross(uFaroZ, uFaroX)) / a;
  y += .045; // i fari guardano un po' in basso
  return uFaroK * exp(-x * x * 2.7 - y * y * 7. - max(y - .02, 0.) * 15.) * exp(-a * .036) * smoothstep(.15, 5., a);
}
vec3 ariaNotte(vec3 d) { // la luna sta dove di giorno sta il sole
  float az = dot(normalize(d.xz + 1e-5), normalize(uSole.xz)) * .5 + .5, s = clamp(dot(normalize(d), uSole), 0., 1.);
  return mix(vec3(.036, .062, .098), vec3(.044, .070, .110), az) + vec3(.16, .23, .36) * pow(s, 9.) * .32;
}
vec3 aria(vec3 d) { if (uNotte > .5) return ariaNotte(d); // colore della foschia guardando in direzione d (vicino all'orizzonte)
  float s = clamp(dot(normalize(d), uSole), 0., 1.), az = dot(normalize(d.xz + 1e-5), normalize(uSole.xz)) * .5 + .5;
  vec3 c = mix(vec3(.47, .43, .39), vec3(1.0, .70, .39), az * az);
  return c * .80 + vec3(1.0, .62, .30) * (pow(s, 6.) * .32 + pow(s, 40.) * .45);
}
vec3 cielo(vec3 d) {
  if (uNotte > .5) { float h = max(d.y, 0.), s = clamp(dot(d, uSole), 0., 1.), ver = dot(normalize(d.xz + 1e-5), normalize(uSole.xz)) * .5 + .5;
    vec3 c = mix(mix(vec3(.015, .030, .056), vec3(.020, .038, .070), ver), vec3(.0042, .0070, .0210), 1. - exp(-h * 2.8)); return mix(ariaNotte(d), c, 1. - exp(-h * 7.5)) + vec3(.20, .27, .46) * pow(s, 40.) * .30; }
  float h = max(d.y, 0.), s = clamp(dot(d, uSole), 0., 1.);
  vec3 z = vec3(.058, .165, .285); float ver = dot(normalize(d.xz + 1e-5), normalize(uSole.xz)) * .5 + .5; vec3 m = mix(vec3(.23, .375, .45), vec3(.78, .62, .43), ver * ver);
  vec3 c = mix(m, z, 1. - exp(-h * 3.2)); c = mix(aria(d), c, 1. - exp(-h * 9.));
  return c + vec3(1.0, .66, .36) * pow(s, 26.) * .35 * exp(-h * 1.5);
}`;

// angoli più scuri, prima della resa dei toni: così il sole resta bianco anche in un angolo
T.ShaderChunk.tonemapping_pars_fragment += `
uniform vec2 uInv; uniform float uTono; float gCaldo = 0.; // gCaldo: quanto questo punto è illuminato da un fuoco o dai fari (di notte solo lui resta a colori)
vec3 pellicola(vec3 c) { // la resa dei colori, uguale per tutto: luci verso l'arancio, ombre verso il verde-azzurro, neri pieni
  float l = dot(c, vec3(.2126, .7152, .0722)); if (uTono > .5) { float caldo = max(gCaldo, smoothstep(2.6, 4.8, c.r / (c.b + .010)) * smoothstep(.02, .16, c.r)); return mix(mix(l * vec3(.52, .84, 1.42), c, .22), c, caldo); }
  c = mix(c, c * c * (3. - 2. * c), .30); // di notte resta colorato solo il fuoco
  c *= mix(vec3(.90, 1., 1.09), vec3(1.07, 1., .87), smoothstep(.05, .55, l)); float g = dot(c, vec3(.2126, .7152, .0722)); return max(vec3(0.), g + (c - g) * 1.18);
}`;
T.ShaderChunk.tonemapping_fragment = `#ifdef TONE_MAPPING
if (uInv.x > 0.) { vec2 q = (gl_FragCoord.xy * uInv - vec2(.5, .54)) / vec2(.5, .54) * .7071; gl_FragColor.rgb *= mix(1., .45, clamp((length(q) - .55) / .45, 0., 1.)); }
#endif\n` + T.ShaderChunk.tonemapping_fragment + `
#ifdef TONE_MAPPING
if (uInv.x > 0.) gl_FragColor.rgb = pellicola(gl_FragColor.rgb);
#endif`;
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vMondo;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vMondo = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
 varying vec3 vMondo; ${ATMOSFERA}
 float ombraMondo() { vec2 p = (vMondo.xz + cameraPosition.xz + uMeta + .5) / (uMeta * 2. + 1.); return any(greaterThan(abs(p - .5), vec2(.499))) ? 1. : texture(uDatiT, p).b; }
#endif`;
T.ShaderChunk.fog_fragment = '';
T.ShaderChunk.opaque_fragment += `
#ifdef USE_FOG
{ float dd = length(vMondo), hh = max(cameraPosition.y + vMondo.y * .5, -4.);
  float ff = 1. - exp(-dd * uFoschia * exp(-max(hh, 0.) * .012) - pow(dd * .00036, 2.));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, aria(vMondo), ff); }
#endif
`;
T.ShaderChunk.lights_fragment_begin = T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef USE_FOG\n directLight.color *= ombraMondo();\n#endif').replace('#if defined( RE_IndirectDiffuse )', `#if defined( USE_FOG ) && defined( RE_Direct )
if (uFaroK > 0.) { vec3 pF = vMondo + cameraPosition; float kF = fascio(pF); if (kF > .002) { vec3 vK = uFaroP - pF; vK.y += 3. + length(vK) * .34; float piano = dot(geometryNormal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz); directLight.direction = normalize((viewMatrix * vec4(vK, 0.)).xyz); directLight.color = vec3(1., .88, .66) * kF * mix(.34, 1., smoothstep(.25, .85, piano)); directLight.visible = true; // la luce arriva da più in alto del vero: così schiarisce la strada, e le pareti di fronte non diventano giorno
#ifdef TONE_MAPPING
  gCaldo = max(gCaldo, smoothstep(.05, 1.4, kF));
#endif

  RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); } }
if (uNotte > .5) { vec3 pW = vMondo + cameraPosition; for (int i = 0; i < 4; i++) { vec3 vF = uFuochi[i].xyz - pW; float dF = dot(vF, vF); float R2 = uFuochiR[i]; if (uFuochi[i].w > 0. && dF < R2) { float s = 1. - dF / R2; directLight.direction = normalize((viewMatrix * vec4(vF + vec3(0., .7, 0.), 0.)).xyz); float kB = uFuochi[i].w * s * s / (1. + dF * 176. / R2); directLight.color = vec3(1., .40, .10) * kB; directLight.visible = true;
#ifdef TONE_MAPPING
  gCaldo = max(gCaldo, smoothstep(.02, .5, kB));
#endif
  RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); } } }
#endif
#if defined( RE_IndirectDiffuse )`);

/** Collega a un materiale di three i valori comuni; f(shader) può aggiungere altro. */
export function vesti(mat, f, chiave = '') {
  mat.fog = true; mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); if (f) f(s); }; mat.customProgramCacheKey = () => chiave || mat.type; return mat;
}

export function creaCielo(texNuvole) {
  const geo = new T.SphereGeometry(1, 48, 32);
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: true, uniforms: { ...U, uNuv: { value: texNuvole }, uDisco: { value: 1 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform sampler2D uNuv; uniform float uDisco, uTempo; ${ATMOSFERA}
      float stelle(vec3 d, float k) { vec3 q = d * k, i = floor(q), f = fract(q) - .5; float h = fract(sin(dot(i, vec3(12.9898, 78.233, 37.719))) * 43758.5453), r = length(f - (fract(vec3(h * 91.7, h * 47.3, h * 23.1)) - .5) * .5); return step(.982, h) * (1. - smoothstep(.02, .14 + .10 * fract(h * 3331.), r)) * (.25 + .75 * fract(h * 777.)) * (.72 + .28 * sin(uTempo * (2. + 5. * fract(h * 99.)) + h * 40.)); }
      void main(){ vec3 d = normalize(vD); vec3 c = cielo(d);
        if (uNotte > .5) { float n = 0., s = dot(d, uSole), ver = dot(normalize(d.xz + 1e-5), normalize(uSole.xz)) * .5 + .5;
          if (d.y > .015) { vec2 q = d.xz / (d.y + .10); float a = texture2D(uNuv, q * .055 + uTempo * .0004).r, b = texture2D(uNuv, q.yx * .17 + 3.).r; n = smoothstep(.46, .95, a * .75 + b * .28) * smoothstep(.015, .16, d.y);
            float via = dot(d, normalize(vec3(-.62, .30, .72))); c += vec3(.024, .020, .036) * exp(-via * via * 14.) * smoothstep(.25, .8, b) * uDisco;
            c += vec3(.85, .92, 1.1) * (stelle(d, 95.) * 1.3 + stelle(d.zxy, 170.) * .6) * smoothstep(.02, .22, d.y) * (1. - n) * uDisco;
            c = mix(c, mix(vec3(.022, .036, .060), vec3(.030, .046, .076), ver) + vec3(.20, .26, .42) * pow(max(s, 0.), 5.), n * .60); }
          vec3 mx = normalize(cross(uSole, vec3(0., 1., 0.))), my = cross(mx, uSole); vec2 m = vec2(dot(d, mx), dot(d, my)) / .0235; float r = length(m); if (s > 0. && r < 1.12) c = mix(c, vec3(.86, .91, 1.) * (1.05 - .62 * smoothstep(.36, .66, texture2D(uNuv, m * .085 + .31).r)) * sqrt(max(.0, 1. - r * r * .55)), (1. - smoothstep(.96, 1.04, r)) * uDisco * (1. - n * .45));
          if (d.y < 0.) c = mix(aria(d), vec3(.012, .012, .020), (1. - smoothstep(-.25, 0., d.y)) * (1. - uDisco)); }
        else {
        if (d.y > .015) { vec2 q = d.xz / (d.y + .10); float a = texture2D(uNuv, q * .055 + uTempo * .0004).r, b = texture2D(uNuv, q.yx * .17 + 3.).r; float n = smoothstep(.46, .95, a * .75 + b * .28) * smoothstep(.015, .16, d.y);
          float s = max(dot(d, uSole), 0.); c = mix(c, mix(vec3(.58, .50, .46), vec3(1.15, .86, .60), .35 + .65 * pow(s, 3.)) + pow(s, 24.) * vec3(1.2, .7, .35), n * .55); }
        float s = dot(d, uSole); c += uDisco * (vec3(26., 17., 8.5) * smoothstep(.99972, .99985, s) + vec3(1.6, .95, .45) * pow(max(s, 0.), 900.));
        if (d.y < 0.) c = mix(aria(d), vec3(.30, .20, .13), (1. - smoothstep(-.25, 0., d.y)) * (1. - uDisco)); }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new T.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = 5; return o;
}
