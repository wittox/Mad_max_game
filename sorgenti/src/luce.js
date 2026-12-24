// Cielo, foschia e ombre condivise da tutti i materiali.
import * as T from 'three';
import { SOLE } from './terreno.js';

export const U = { // valori comuni agli shader
  uSole: { value: new T.Vector3(...SOLE) }, uDatiT: { value: null }, uMeta: { value: 1023.5 }, uZona: { value: null }, uFoschia: { value: 0.00092 }, uTempo: { value: 0 }, uH: { value: null }, uOmbreO: { value: null }, uOmbraDa: { value: 40 }, uInv: { value: new T.Vector2() },
  uUomo: { value: new T.Vector3(0, -9999, 0) }, // piedi di chi cammina
  uFermoPos: { value: new T.Vector3(0, -9999, 0) }, uFermoX: { value: new T.Vector3(1, 0, 0) }, uFermoZ: { value: new T.Vector3(0, 0, 1) }, uFermoM: { value: new T.Vector4(.62, 2, .62, .82) }, // mezzo parcheggiato più vicino: anche lui ha l'ombra di contatto
  uAutoPos: { value: new T.Vector3() }, uAutoX: { value: new T.Vector3(1, 0, 0) }, uAutoZ: { value: new T.Vector3(0, 0, 1) }, uAutoM: { value: new T.Vector4(.62, 2, .62, .82) }, // mezzo del giocatore: posto, assi, ingombro dell'ombra di contatto
};

export const ATMOSFERA = /* glsl */`
uniform vec3 uSole; uniform float uFoschia; uniform highp sampler2D uDatiT; uniform float uMeta;
vec3 aria(vec3 d) { // colore della foschia guardando in direzione d (vicino all'orizzonte)
  float s = clamp(dot(normalize(d), uSole), 0., 1.), az = dot(normalize(d.xz + 1e-5), normalize(uSole.xz)) * .5 + .5;
  vec3 c = mix(vec3(.50, .43, .40), vec3(.98, .70, .44), az * az);
  return c * .80 + vec3(1.0, .62, .30) * (pow(s, 6.) * .32 + pow(s, 40.) * .45);
}
vec3 cielo(vec3 d) {
  float h = max(d.y, 0.), s = clamp(dot(d, uSole), 0., 1.);
  vec3 z = vec3(.115, .20, .33); float ver = dot(normalize(d.xz + 1e-5), normalize(uSole.xz)) * .5 + .5; vec3 m = mix(vec3(.36, .42, .47), vec3(.72, .60, .46), ver * ver);
  vec3 c = mix(m, z, 1. - exp(-h * 3.2)); c = mix(aria(d), c, 1. - exp(-h * 9.));
  return c + vec3(1.0, .66, .36) * pow(s, 26.) * .35 * exp(-h * 1.5);
}`;

// angoli più scuri, prima della resa dei toni: così il sole resta bianco anche in un angolo
T.ShaderChunk.tonemapping_pars_fragment += '\nuniform vec2 uInv;';
T.ShaderChunk.tonemapping_fragment = `#ifdef TONE_MAPPING
if (uInv.x > 0.) { vec2 q = (gl_FragCoord.xy * uInv - vec2(.5, .54)) / vec2(.5, .54) * .7071; gl_FragColor.rgb *= mix(1., .45, clamp((length(q) - .55) / .45, 0., 1.)); }
#endif\n` + T.ShaderChunk.tonemapping_fragment;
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
T.ShaderChunk.lights_fragment_begin = T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef USE_FOG\n directLight.color *= ombraMondo();\n#endif');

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
      void main(){ vec3 d = normalize(vD); vec3 c = cielo(d);
        if (d.y > .015) { vec2 q = d.xz / (d.y + .10); float a = texture2D(uNuv, q * .055 + uTempo * .0004).r, b = texture2D(uNuv, q.yx * .17 + 3.).r; float n = smoothstep(.46, .95, a * .75 + b * .28) * smoothstep(.015, .16, d.y);
          float s = max(dot(d, uSole), 0.); c = mix(c, mix(vec3(.58, .50, .46), vec3(1.15, .86, .60), .35 + .65 * pow(s, 3.)) + pow(s, 24.) * vec3(1.2, .7, .35), n * .55); }
        float s = dot(d, uSole); c += uDisco * (vec3(26., 17., 8.5) * smoothstep(.99972, .99985, s) + vec3(1.6, .95, .45) * pow(max(s, 0.), 900.));
        if (d.y < 0.) c = mix(aria(d), vec3(.30, .20, .13), (1. - smoothstep(-.25, 0., d.y)) * (1. - uDisco));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new T.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = 5; return o;
}
