import * as THREE from 'three';

// The scan effect, rebuilt from how the original's splat hover behaves:
//   - the pointer pushes points inside a soft circle around it,
//   - pushed points ride the pointer's velocity ("wind") plus a swirl,
//   - the further a point has travelled, the more its round splat turns
//     into a hard square pixel,
//   - after a run it fades out and comes back in at home,
//   - once the pointer leaves, runs that already started finish and no
//     new ones begin, so the hole closes.
// Instead of a compute pass, the pointer is painted into a small
// screen-space field (R strength, GB velocity, A seconds since painted),
// and every point works out where it is in its own run from that field.

export const PARAMS = {
  radius: 0.068,        // brush radius, fraction of screen height
  radiusTouch: 0.06,
  holdStrength: 0.9,    // seconds for strength to fall to 1/e
  windSeconds: 0.6,
  push: 0.2,            // metres along the push direction at the end of a run
  wind: 0.2,
  swirl: 0.075,
  runMin: 0.85,         // seconds per run
  runMax: 1.55,
  block: 7,             // css px per rebuild block on the marble
};

const QUAD_VS = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export function createField(renderer) {
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  scene.add(quad);

  const opts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  let a = new THREE.WebGLRenderTarget(4, 4, opts);
  let b = new THREE.WebGLRenderTarget(4, 4, opts);

  const initMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VS,
    fragmentShader: `void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, 60.0); }`,
    depthTest: false, depthWrite: false,
  });

  const paintMat = new THREE.ShaderMaterial({
    uniforms: {
      uPrev: { value: null },
      uP0: { value: new THREE.Vector2(-9, -9) },
      uP1: { value: new THREE.Vector2(-9, -9) },
      uVel: { value: new THREE.Vector2() },
      uRadius: { value: PARAMS.radius },
      uAspect: { value: 1 },
      uActive: { value: 0 },
      uDt: { value: 0.016 },
      uHold: { value: PARAMS.holdStrength },
      uWindHold: { value: PARAMS.windSeconds },
    },
    vertexShader: QUAD_VS,
    fragmentShader: /* glsl */`
      uniform sampler2D uPrev;
      uniform vec2 uP0, uP1, uVel;
      uniform float uRadius, uAspect, uActive, uDt, uHold, uWindHold;
      varying vec2 vUv;
      void main(){
        vec4 o = texture2D(uPrev, vUv);
        o.r *= exp(-uDt / uHold);
        o.gb *= exp(-uDt / uWindHold);
        o.a = min(o.a + uDt, 60.0);
        vec2 k = vec2(uAspect, 1.0);
        vec2 p = vUv * k, a = uP0 * k, b = uP1 * k;
        vec2 pa = p - a, ba = b - a;
        float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
        float d = length(pa - ba * h);
        float f = (1.0 - smoothstep(0.0, uRadius, d)) * uActive;
        if (f > 0.0) {
          o.r = max(o.r, f);
          o.gb = mix(o.gb, uVel, f);
          if (f > 0.04) o.a = 0.0;
        }
        gl_FragColor = o;
      }`,
    depthTest: false, depthWrite: false,
  });

  let w = 4, h = 4;
  function pass(mat, target) {
    quad.material = mat;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(scene, cam);
    renderer.setRenderTarget(prev);
  }
  function setSize(cssW, cssH) {
    w = Math.max(8, Math.round(cssW / 4));
    h = Math.max(8, Math.round(cssH / 4));
    a.setSize(w, h); b.setSize(w, h);
    pass(initMat, a); pass(initMat, b);
    paintMat.uniforms.uAspect.value = cssW / cssH;
  }
  function update(dt, p0, p1, vel, active, radius) {
    const u = paintMat.uniforms;
    u.uPrev.value = a.texture;
    u.uP0.value.copy(p0); u.uP1.value.copy(p1);
    u.uVel.value.copy(vel);
    u.uActive.value = active;
    u.uRadius.value = radius;
    u.uDt.value = Math.min(dt, 0.1);
    pass(paintMat, b);
    [a, b] = [b, a];
  }
  return {
    setSize, update,
    get texture() { return a.texture; },
    get texel() { return new THREE.Vector2(1 / w, 1 / h); },
  };
}

// Uniforms shared by every marble surface and every point cloud.
export function createScanUniforms() {
  return {
    uField: { value: null },
    uFieldTexel: { value: new THREE.Vector2(1 / 256, 1 / 256) },
    uRes: { value: new THREE.Vector2(1, 1) },
    uBlock: { value: PARAMS.block },
    uTime: { value: 0 },
    uAssemble: { value: 1 },
    uScanColor: { value: new THREE.Color('#9cc3d6') },
    uCamRight: { value: new THREE.Vector3(1, 0, 0) },
    uCamUp: { value: new THREE.Vector3(0, 1, 0) },
    uLightDir: { value: new THREE.Vector3(0.2, 0.9, 0.4).normalize() },
    uFogColor: { value: new THREE.Color('#10161c') },
    uFogDensity: { value: 0.07 },
    uDpr: { value: 1 },
    uAmp: { value: 1 },    // scales how far points travel (bigger casts, bigger moves)
    uSize: { value: 1 },   // scales point size
  };
}

const NOISE = /* glsl */`
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float n000 = hash13(i), n100 = hash13(i + vec3(1,0,0)), n010 = hash13(i + vec3(0,1,0)), n110 = hash13(i + vec3(1,1,0));
  float n001 = hash13(i + vec3(0,0,1)), n101 = hash13(i + vec3(1,0,1)), n011 = hash13(i + vec3(0,1,1)), n111 = hash13(i + vec3(1,1,1));
  return mix(mix(mix(n000,n100,f.x), mix(n010,n110,f.x), f.y), mix(mix(n001,n101,f.x), mix(n011,n111,f.x), f.y), f.z);
}
float fbm(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
`;

// Plaster/marble: a standard material with faint veining in object space,
// plus the scan mask. Where the field is fresh, screen-space blocks are cut
// out of the surface (that is where its points have lifted off); each block
// comes back after its own delay, so the cast rebuilds in steps.
export function makeMarble(uniforms, { color = '#e7e2d8', roughness = 0.6, normalMap = null, veins = 1, vertexColors = false, paint = null, gild = null, lamp = null } = {}) {
  // a painted cast gets a clear coat, which only shows where paint is
  const mat = paint
    ? new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, normalMap, vertexColors, clearcoat: 1, clearcoatRoughness: 0.12 })
    : new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, normalMap, vertexColors });
  if (normalMap) mat.normalScale.set(1, 1);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, { uVeins: { value: veins } }, paint || {}, gild || {}, lamp || {});
    if (lamp) sh.fragmentShader = '#define LAMP\n' + sh.fragmentShader;
    if (paint) sh.fragmentShader = '#define PAINTED\n' + sh.fragmentShader;
    if (gild) sh.fragmentShader = '#define GILDED\n' + sh.fragmentShader;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vObj;
        uniform sampler2D uField; uniform vec2 uRes; uniform float uBlock, uAssemble, uVeins; uniform vec3 uScanColor;
        #ifdef PAINTED
          uniform sampler2D uPaint; uniform float uPaintBump;
        #endif
        #ifdef GILDED
          uniform sampler2D uGild;
        #endif
        #ifdef LAMP
          uniform vec2 uLampP; uniform float uLampR, uLampOn;
        #endif
        ${NOISE}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec4 fld = texture2D(uField, gl_FragCoord.xy / uRes);
        vec2 cell = floor(gl_FragCoord.xy / uBlock);
        float n1 = hash12(cell);
        float n2 = hash12(cell + 37.17);
        float reform = mix(0.3, 1.35, n2);
        float lit = fld.r * 1.2;
        #ifdef LAMP
          // this cast is lit by the pointer instead of coming apart
          float lampTrail = fld.r;
          lit = 0.0;
        #endif
        float fresh = step(fld.a, reform);
        if ((n1 < lit && fresh > 0.5) || n1 < uAssemble * 1.03) discard;
        float ring = step(n1, lit + 0.14) * step(fld.a, reform + 0.18);
        float rebuilt = step(n1, lit) * (1.0 - fresh) * (1.0 - smoothstep(reform, reform + 0.22, fld.a));
        float asmEdge = step(n1, uAssemble * 1.03 + 0.06) * step(0.001, uAssemble);
        float scanEdge = max(max(ring, rebuilt), asmEdge);
        #ifdef LAMP
          scanEdge = asmEdge;
        #endif
        #ifdef PAINTED
          vec2 puv = vec2(atan(vObj.x, vObj.z) / 6.2831853 + 0.5, vObj.y + 0.5);
          vec4 pnt = texture2D(uPaint, puv);
          float pcov = smoothstep(0.012, 0.05, pnt.a);
        #endif
        #ifdef GILDED
          vec2 guv = vec2(atan(vObj.x, vObj.z) / 6.2831853 + 0.5, vObj.y + 0.5);
          vec4 gld = texture2D(uGild, guv);
          float settle = gld.r;
          float gcov = smoothstep(0.55, 0.9, gld.g) * smoothstep(0.0, 0.12, settle);
          float crk = fbm(vObj * 150.0);
          vec3 gold = mix(vec3(0.62, 0.38, 0.09), vec3(0.86, 0.6, 0.2), gld.b) * (0.86 + 0.28 * crk);
        #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = vObj * 1.7;
        float fv = fbm(q);
        float v = abs(sin(q.x * 1.9 + q.y * 0.7 - q.z * 0.4 + fv * 6.5));
        float vein = 1.0 - smoothstep(0.0, 0.07, v);
        diffuseColor.rgb *= mix(1.0, 0.84, vein * 0.6 * uVeins);
        diffuseColor.rgb *= 0.95 + 0.08 * fv;
        #ifdef PAINTED
          // thin paint lets a little plaster through; thick paint is solid
          diffuseColor.rgb = mix(diffuseColor.rgb, pnt.rgb * (0.92 + 0.08 * smoothstep(0.1, 0.8, pnt.a)), pcov);
        #endif
        #ifdef GILDED
          diffuseColor.rgb = mix(diffuseColor.rgb, gold, gcov);
        #endif`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        #ifdef GILDED
          metalnessFactor = mix(metalnessFactor, 1.0, gcov);
        #endif`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        #ifdef PAINTED
          roughnessFactor = mix(roughnessFactor, 0.3, pcov);
        #endif
        #ifdef GILDED
          roughnessFactor = mix(roughnessFactor, 0.16 + 0.22 * crk, gcov);
        #endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #if defined(PAINTED) || defined(GILDED)
          float hgt = 0.0;
          #ifdef PAINTED
            // the paint's thickness as a height: drips stand proud of the
            // plaster and catch the light along their edges
            hgt += pnt.a * uPaintBump;
          #endif
          #ifdef GILDED
            // each sheet sits at its own slight tilt and is finely crinkled;
            // a sheet still settling stands a little proud
            float tx = gld.b - 0.5, ty = fract(gld.b * 7.31) - 0.5;
            hgt += gcov * ((vObj.x * tx + vObj.y * ty) * 0.05 + crk * 0.0035 + (1.0 - settle) * 0.006);
          #endif
          vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
          float dhx = dFdx(hgt), dhy = dFdy(hgt);
          vec3 R1 = cross(dpdy, normal), R2 = cross(normal, dpdx);
          float det = dot(dpdx, R1);
          vec3 grad = sign(det) * (dhx * R1 + dhy * R2);
          normal = normalize(abs(det) * normal - grad);
        #endif`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #ifdef GILDED
          radiance *= mix(1.0, 7.0, gcov);
        #endif`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef PAINTED
          material.clearcoat *= pcov;
        #endif`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        #ifdef LAMP
          // darkness everywhere but under the beam and the light it leaves behind
          vec2 sp = gl_FragCoord.xy / uRes;
          float aspect = uRes.x / uRes.y;
          float dl = length((sp - uLampP) * vec2(aspect, 1.0));
          float beam = (1.0 - smoothstep(uLampR * 0.2, uLampR, dl)) * uLampOn;
          float shown = clamp(max(beam, lampTrail * 0.75), 0.0, 1.0);
          gl_FragColor.rgb *= 0.035 + 0.965 * shown * shown * (3.0 - 2.0 * shown);
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += uScanColor * scanEdge * 0.55;
        #ifdef GILDED
          totalEmissiveRadiance += gold * gcov * pow(1.0 - settle, 2.0) * 1.4;
        #endif`);
  };
  mat.customProgramCacheKey = () => 'marble-scan' + (normalMap ? '-n' : '') + (vertexColors ? '-c' : '') + (paint ? '-p' : '') + (gild ? '-g' : '') + (lamp ? '-l' : '');
  return mat;
}

// Points sampled on a cast's surface. At rest they are not drawn (the marble
// is); inside a fresh patch of the field each point loops through runs.
export function makePointsMaterial(uniforms, color = '#ebe7de') {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uColor: { value: new THREE.Color(color) } },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */`
      attribute vec3 aNormal;
      attribute vec3 aRand;
      attribute vec3 aColor;
      uniform sampler2D uField; uniform vec2 uFieldTexel;
      uniform float uTime, uAssemble, uDpr, uFogDensity, uAmp, uSize;
      uniform vec3 uCamRight, uCamUp, uLightDir, uColor, uScanColor;
      varying float vAlpha, vSquare;
      varying vec3 vColor;
      const float RUN_MIN = ${PARAMS.runMin.toFixed(3)}, RUN_MAX = ${PARAMS.runMax.toFixed(3)};
      const float PUSH = ${PARAMS.push.toFixed(3)}, WIND = ${PARAMS.wind.toFixed(3)}, SWIRL = ${PARAMS.swirl.toFixed(3)};
      void main(){
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec4 clip = projectionMatrix * viewMatrix * world;
        vec2 suv = clip.xy / clip.w * 0.5 + 0.5;
        vec4 fld = texture2D(uField, suv);

        float run = mix(RUN_MIN, RUN_MAX, aRand.y);
        float life = fract(uTime / run + aRand.z);
        float since = life * run;
        // this run started before the pointer last touched here, and the
        // point sits inside the brush (denser in the middle)
        bool live = aRand.x < fld.r * 1.2 && since >= fld.a;
        float L = live ? life : 0.0;
        float A = clamp(uAssemble * (0.55 + 0.45 * aRand.x), 0.0, 1.0);
        bool assembling = A > 0.001;
        if (assembling) L = max(L, A);
        if (!live && !assembling) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }

        vec3 nW = normalize(mat3(modelMatrix) * aNormal);
        // push away from the brush centre: down the field's gradient
        float rx = texture2D(uField, suv + vec2(uFieldTexel.x, 0.0)).r - texture2D(uField, suv - vec2(uFieldTexel.x, 0.0)).r;
        float ry = texture2D(uField, suv + vec2(0.0, uFieldTexel.y)).r - texture2D(uField, suv - vec2(0.0, uFieldTexel.y)).r;
        vec2 g = -vec2(rx, ry);
        vec2 sd = length(g) > 1e-4 ? normalize(g) : normalize(aRand.yz - 0.5 + 1e-3);
        vec3 dir = normalize(nW * 0.75 + (uCamRight * sd.x + uCamUp * sd.y) * 0.9 + (aRand - 0.5) * 0.5);
        vec3 wind = uCamRight * fld.g + uCamUp * fld.b;
        vec3 p = world.xyz * 1.3 / uAmp;
        float t = uTime * 0.9 + aRand.x * 6.0;
        vec3 swirl = vec3(sin(p.y * 2.1 + t) + sin(p.z * 1.7 - t * 0.8),
                          sin(p.z * 2.3 + t * 0.9) + sin(p.x * 1.9 + t * 1.1),
                          sin(p.x * 2.0 - t * 1.2) + sin(p.y * 1.6 + t * 0.7));
        float s = 1.0 - (1.0 - L) * (1.0 - L);
        world.xyz += (dir * PUSH * s + wind * WIND * s + swirl * SWIRL * s * s) * uAmp;

        vec4 mv = viewMatrix * world;
        gl_Position = projectionMatrix * mv;
        float sq = smoothstep(0.06, 0.42, L);
        vSquare = sq;
        gl_PointSize = mix(1.5, 3.4, sq) * uDpr * uSize;
        float fog = exp(-uFogDensity * uFogDensity * mv.z * mv.z);
        vAlpha = smoothstep(0.0, 0.05, L) * (1.0 - smoothstep(0.72, 1.0, L)) * fog;
        float lam = max(dot(nW, uLightDir), 0.0) * 0.75 + 0.28 + 0.12 * nW.y;
        vColor = mix(uColor * aColor * lam, uScanColor * (0.55 + 0.45 * lam), sq * 0.3);
      }`,
    fragmentShader: /* glsl */`
      varying float vAlpha, vSquare;
      varying vec3 vColor;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float round_ = 1.0 - smoothstep(0.32, 0.5, length(c));
        float a = mix(round_, 1.0, vSquare) * vAlpha;
        if (a < 0.02) discard;
        gl_FragColor = vec4(vColor, a);
      }`,
  });
}
