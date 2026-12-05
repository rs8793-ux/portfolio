import * as THREE from 'three';

// Poured paint on a plaster cast.
// Paint lives in a map wrapped around the cast like a cylinder:
//   u = angle around the vertical axis, v = height (object space, unit height).
// Each texel holds the paint colour (rgb) and its thickness (a). Every frame
//   - where the pointer passes over the cast, paint is laid down,
//   - paint thicker than what the surface can hold runs down into the texel
//     below, at a speed that varies column by column, so it breaks into drips
//     that thin out and stop, like pour paint on a bust.
// A coarse radius map (the cast's outer surface at each angle and height)
// lets the pass find where a texel sits on screen without a ray test.

const QUAD_VS = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const PAINTS = ['#b7a4ec', '#3fb39b', '#f3a6c6', '#f0dc3a', '#7fc3e6', '#f4f0e6'];

export function radiusMap(geo, RB = 160) {
  const rad = new Float32Array(RB * RB);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const u = Math.atan2(x, z) / (Math.PI * 2) + 0.5, v = y + 0.5;
    const iu = Math.min(RB - 1, Math.floor(u * RB)), iv = Math.min(RB - 1, Math.max(0, Math.floor(v * RB)));
    const r = Math.hypot(x, z);
    if (r > rad[iv * RB + iu]) rad[iv * RB + iu] = r;
  }
  // fill empty bins from their neighbours, then soften
  for (let pass = 0; pass < 24; pass++) {
    let empty = 0;
    const next = rad.slice();
    for (let j = 0; j < RB; j++) for (let i = 0; i < RB; i++) {
      if (rad[j * RB + i] > 0) continue;
      empty++;
      let m = 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const jj = j + dj; if (jj < 0 || jj >= RB) continue;
        m = Math.max(m, rad[jj * RB + ((i + di + RB) % RB)]);
      }
      next[j * RB + i] = m;
    }
    rad.set(next);
    if (!empty) break;
  }
  const soft = new Uint16Array(RB * RB);
  for (let j = 0; j < RB; j++) for (let i = 0; i < RB; i++) {
    let s = 0, n = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const jj = j + dj; if (jj < 0 || jj >= RB) continue;
      s += rad[jj * RB + ((i + di + RB) % RB)]; n++;
    }
    soft[j * RB + i] = THREE.DataUtils.toHalfFloat(s / n);
  }
  const t = new THREE.DataTexture(soft, RB, RB, THREE.RedFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.wrapS = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

export function createPaint(renderer, geo, { res = 512 } = {}) {
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  scene.add(quad);
  const opts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.RepeatWrapping };
  let a = new THREE.WebGLRenderTarget(res, res, opts);
  let b = new THREE.WebGLRenderTarget(res, res, opts);

  const clearMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VS,
    fragmentShader: `void main(){ gl_FragColor = vec4(1.0, 1.0, 1.0, 0.0); }`,
    depthTest: false, depthWrite: false,
  });
  const stepMat = new THREE.ShaderMaterial({
    uniforms: {
      uPrev: { value: null },
      uRadius: { value: radiusMap(geo) },
      uTexel: { value: new THREE.Vector2(1 / res, 1 / res) },
      uMVP: { value: new THREE.Matrix4() },
      uCamObj: { value: new THREE.Vector3() },
      uP0: { value: new THREE.Vector2(-9, -9) },
      uP1: { value: new THREE.Vector2(-9, -9) },
      uBrush: { value: 0.05 },
      uAspect: { value: 1 },
      uActive: { value: 0 },
      uDt: { value: 0 },
      uColor: { value: new THREE.Color(PAINTS[0]) },
      uSeed: { value: 0 },
    },
    vertexShader: QUAD_VS,
    fragmentShader: /* glsl */`
      uniform sampler2D uPrev, uRadius;
      uniform vec2 uTexel, uP0, uP1;
      uniform mat4 uMVP;
      uniform vec3 uCamObj, uColor;
      uniform float uBrush, uAspect, uActive, uDt, uSeed;
      varying vec2 vUv;
      float h11(float n){ return fract(sin(n * 127.1) * 43758.5453); }
      float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h11(i), h11(i + 1.0), f); }
      const float HOLD = 0.16;     // what the plaster holds before paint runs
      void main(){
        vec4 o = texture2D(uPrev, vUv);
        vec4 up = texture2D(uPrev, vUv + vec2(0.0, uTexel.y));
        if (vUv.y + uTexel.y > 1.0) up = vec4(1.0, 1.0, 1.0, 0.0);
        // how readily paint runs here: varies across the cast in narrow
        // bands, which is what splits a pour into separate drips
        float k = 0.08 + 0.6 * pow(n1(vUv.x * 170.0), 2.0) + 0.25 * n1(vUv.x * 33.0 + 7.0);
        float outF = max(o.a - HOLD, 0.0) * k;
        float inF  = max(up.a - HOLD, 0.0) * k;
        float a = o.a - outF + inF;
        vec3 col = a > 1e-4 ? (o.rgb * (o.a - outF) + up.rgb * inF) / a : o.rgb;

        if (uActive > 0.0) {
          float th = (vUv.x - 0.5) * 6.2831853, y = vUv.y - 0.5;
          float r = texture2D(uRadius, vUv).r;
          vec3 p = vec3(sin(th) * r, y, cos(th) * r);
          float facing = dot(vec3(sin(th), 0.0, cos(th)), normalize(uCamObj - p));
          vec4 c = uMVP * vec4(p, 1.0);
          vec2 s = c.xy / c.w * 0.5 + 0.5;
          vec2 kk = vec2(uAspect, 1.0);
          vec2 pa = (s - uP0) * kk, ba = (uP1 - uP0) * kk;
          float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
          float d = length(pa - ba * hh);
          float f = (1.0 - smoothstep(uBrush * 0.35, uBrush, d)) * smoothstep(0.0, 0.35, facing);
          f *= 0.35 + 1.1 * n1(vUv.x * 150.0 + uSeed) * (0.6 + 0.4 * n1(vUv.y * 60.0 - uSeed));
          float add = f * uDt * 3.2;
          if (add > 0.0) {
            // fresh paint sits on top of what is there
            col = mix(col, uColor, clamp(add / (a * 0.35 + add) , 0.0, 1.0));
            a += add;
          }
        }
        gl_FragColor = vec4(col, min(a, 2.5));
      }`,
    depthTest: false, depthWrite: false,
  });

  function pass(mat, target) {
    quad.material = mat;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(scene, cam);
    renderer.setRenderTarget(prev);
  }
  function clear() { pass(clearMat, a); pass(clearMat, b); }
  clear();

  const inv = new THREE.Matrix4(), mvp = new THREE.Matrix4();
  let colorIndex = 0, strokeTime = 0;
  // mesh: the painted mesh (its matrixWorld maps unit space to world)
  function update(dt, camera, mesh, p0, p1, active, brush, aspect) {
    const u = stepMat.uniforms;
    mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    u.uMVP.value.copy(mvp);
    inv.copy(mesh.matrixWorld).invert();
    u.uCamObj.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv);
    u.uP0.value.copy(p0); u.uP1.value.copy(p1);
    u.uBrush.value = brush; u.uAspect.value = aspect;
    // a new colour for each stroke, and a change partway through long ones
    strokeTime = active ? strokeTime + dt : 0;
    if (active && strokeTime > 1.6) strokeTime = 0;
    if (active && strokeTime === 0) { colorIndex = (colorIndex + 1) % PAINTS.length; u.uColor.value.set(PAINTS[colorIndex]); u.uSeed.value = Math.random() * 100; }
    // the run of paint is stepped at a fixed rate so drips move at the same
    // speed whatever the frame rate
    const steps = Math.max(1, Math.min(12, Math.round(dt * 150)));
    for (let i = 0; i < steps; i++) {
      u.uPrev.value = a.texture;
      u.uActive.value = i === 0 && active ? 1 : 0;
      u.uDt.value = dt;
      pass(stepMat, b);
      [a, b] = [b, a];
    }
  }
  return {
    update, clear,
    get texture() { return a.texture; },
    get color() { return PAINTS[colorIndex]; },
  };
}
