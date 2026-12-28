// Nel Web Worker di three.js serve solo questo: build.mjs lo mette al posto della libreria intera.
export { ShapeUtils } from '../node_modules/three/src/extras/ShapeUtils.js';
export { Vector2 } from '../node_modules/three/src/math/Vector2.js';
export { Vector3 } from '../node_modules/three/src/math/Vector3.js';
export { Vector4 } from '../node_modules/three/src/math/Vector4.js';
export { Matrix3 } from '../node_modules/three/src/math/Matrix3.js';
export { Matrix4 } from '../node_modules/three/src/math/Matrix4.js';
export { Quaternion } from '../node_modules/three/src/math/Quaternion.js';
export { Euler } from '../node_modules/three/src/math/Euler.js';
export { Color } from '../node_modules/three/src/math/Color.js';
export { MathUtils } from '../node_modules/three/src/math/MathUtils.js';
export const ShaderChunk = new Proxy({}, { get: (o, k) => o[k] || '' }); // l'operaio non disegna: i materiali che si trascina dietro non servono
