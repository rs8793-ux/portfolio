import * as THREE from 'three';
import { radiusMap } from './paint.js';

// Gold leaf, laid sheet by sheet.
// The cast is wrapped in the same angle-by-height map as the paint, divided
// into square sheets (each row shifted, like laid leaf). When the pointer
// passes over a sheet's centre, that sheet is laid: its progress runs 0 → 1
// as it settles. Each texel stores
//   r: progress of its sheet, g: whether the texel is inside the sheet's
//   ragged edge, b: a per-sheet random (tone and tilt), a: unused.

const QUAD_VS = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export function createGild(renderer, geo, { res = 512, cellsU = 64, cellsV = 44 } = {}) {
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  scene.add(quad);
  const opts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.RepeatWrapping };
  let a = new THREE.WebGLRenderTarget(res, res, opts);
  let b = new THREE.WebGLRenderTarget(res, res, opts);
  const clearMat = new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); }', depthTest: false, depthWrite: false });

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uPrev: { value: null },
      uRadius: { value: radiusMap(geo) },
      uMVP: { value: new THREE.Matrix4() },
      uCamObj: { value: new THREE.Vector3() },
      uP0: { value: new THREE.Vector2(-9, -9) },
      uP1: { value: new THREE.Vector2(-9, -9) },
      uBrush: { value: 0.045 },
      uAspect: { value: 1 },
      uActive: { value: 0 },
      uDt: { value: 0 },
      uCells: { value: new THREE.Vector2(cellsU, cellsV) },
    },
    vertexShader: QUAD_VS,
    fragmentShader: /* glsl */`
      uniform sampler2D uPrev, uRadius;
      uniform mat4 uMVP;
      uniform vec3 uCamObj;
      uniform vec2 uP0, uP1, uCells;
      uniform float uBrush, uAspect, uActive, uDt;
      varying vec2 vUv;
      float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec4 o = texture2D(uPrev, vUv);
        // which sheet this texel belongs to: rows are offset like laid leaf
        float row = floor(vUv.y * uCells.y);
        float shift = h21(vec2(row, 3.7)) * 0.5;
        vec2 cellF = vec2(vUv.x * uCells.x + shift, vUv.y * uCells.y);
        vec2 cell = floor(cellF), local = fract(cellF);
        float rnd = h21(cell);
        if (o.r < 0.001 && uActive > 0.0) {
          vec2 cuv = vec2((cell.x + 0.5 - shift) / uCells.x, (cell.y + 0.5) / uCells.y);
          float th = (cuv.x - 0.5) * 6.2831853, y = cuv.y - 0.5;
          float r = texture2D(uRadius, cuv).r;
          vec3 p = vec3(sin(th) * r, y, cos(th) * r);
          float facing = dot(vec3(sin(th), 0.0, cos(th)), normalize(uCamObj - p));
          vec4 c = uMVP * vec4(p, 1.0);
          vec2 s = c.xy / c.w * 0.5 + 0.5;
          vec2 kk = vec2(uAspect, 1.0);
          vec2 pa = (s - uP0) * kk, ba = (uP1 - uP0) * kk;
          float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
          // a sheet is taken when the brush reaches it, a few at random a
          // little further out, so the edge of the gilding is uneven
          float reach = uBrush * (0.75 + 0.6 * rnd);
          if (length(pa - ba * hh) < reach && facing > 0.05) o.r = 0.001;
        }
        if (o.r > 0.0) o.r = min(1.0, o.r + uDt * (1.6 + rnd));
        // ragged sheet edge, with hairline gaps between sheets
        vec2 e = abs(local - 0.5);
        float edge = max(e.x, e.y);
        float tear = (vn(cellF * 9.0) - 0.5) * 0.09 + (vn(cellF * 31.0) - 0.5) * 0.035;
        float inside = step(edge, 0.47 + tear);
        gl_FragColor = vec4(o.r, inside, rnd, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });

  function pass(m, target) {
    quad.material = m;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(scene, cam);
    renderer.setRenderTarget(prev);
  }
  function clear() { pass(clearMat, a); pass(clearMat, b); }
  clear();

  const inv = new THREE.Matrix4();
  function update(dt, camera, mesh, p0, p1, active, brush, aspect) {
    const u = mat.uniforms;
    u.uMVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    inv.copy(mesh.matrixWorld).invert();
    u.uCamObj.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv);
    u.uP0.value.copy(p0); u.uP1.value.copy(p1);
    u.uBrush.value = brush; u.uAspect.value = aspect;
    u.uActive.value = active ? 1 : 0;
    u.uDt.value = dt;
    u.uPrev.value = a.texture;
    pass(mat, b);
    [a, b] = [b, a];
  }
  return { update, clear, get texture() { return a.texture; } };
}
