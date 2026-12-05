// A small WebGL ray marcher that draws dough as a lit, lumpy signed-distance shape.
// The hero dough is built from eight soft ellipsoids driven by uniforms; each bake on
// the menu gets its own compiled shape. The look is clay: warm wrap lighting, rim
// glow, thumbprint bumps and a surface that "boils" between stop-motion frames.

const VERT = 'attribute vec2 a;varying vec2 vUv;void main(){vUv=a;gl_Position=vec4(a,0.,1.);}';

const COMMON = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;uniform float uScale;uniform vec3 uTarget;uniform float uTilt;
uniform float uSeed;uniform float uBake;uniform float uFlour;uniform float uLump;
uniform float uPrint;uniform float uShiny;uniform float uShadow;uniform float uBase;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float sdEll(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r))+1e-6;return k0*(k0-1.)/k1;}
float sdRBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdTorus(vec3 p,vec2 t){vec2 q=vec2(length(p.xz)-t.x,p.y);return length(q)-t.y;}
float seg2(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 crustCol(vec3 p,vec3 n,float dark){
  float v=noise(p*5.)+noise(p*13.)*.5;
  float top=clamp(n.y,0.,1.);
  vec3 c=mix(vec3(.86,.58,.29),vec3(.50,.25,.10),clamp(top*.8+(v-.7)*.6+dark,0.,1.));
  float bl=smoothstep(.8,.88,noise(p*38.))*smoothstep(.55,.85,noise(p*4.+7.));
  return mix(c,c*.7,bl*top);
}
`;

const MAIN = `
float map(vec3 p){
  float d=shape(p);
  d+=(noise(p*3.1+uSeed)-.5)*uLump+(noise(p*8.3-uSeed*1.3)-.5)*uLump*.45;
  d=smax(d,-(p.y-uBase),.05);
  return d;
}
vec3 nrm(vec3 p){const vec2 k=vec2(1,-1);float e=.0025;
 return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e));}
float occ(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<=4;i++){float h=.05*float(i);o+=(h-map(p+n*h))*s;s*=.65;}return clamp(1.-o*2.2,0.,1.);}
vec3 shade(vec3 p,vec3 rd){
  vec3 n=nrm(p);
  float fp=noise(p*40.+uSeed*.3)+noise(p*90.)*.5;
  n=normalize(n+(fp-.75)*.16*uPrint);
  float spec;vec3 alb=paint(p,n,spec);
  vec3 L=normalize(vec3(-.55,.78,.5));
  vec3 F=normalize(vec3(.85,.1,.5));
  float dif=clamp((dot(n,L)+.35)/1.35,0.,1.);
  float fil=clamp(dot(n,F)*.5+.5,0.,1.);
  float ao=occ(p,n);
  float rim=pow(1.-clamp(dot(n,-rd),0.,1.),2.5);
  vec3 H=normalize(L-rd);
  float sp=pow(max(dot(n,H),0.),uShiny)*spec;
  vec3 col=alb*(vec3(1.06,.97,.86)*dif*.95+vec3(.30,.27,.33)*fil*.45+vec3(.13,.09,.07))*mix(.5,1.,ao);
  col+=alb*vec3(1.,.5,.28)*rim*.28;
  col+=sp*vec3(1.,.96,.88)*mix(.3,1.,ao);
  return col;
}
void main(){
  float asp=uRes.x/uRes.y;
  vec2 uv=vUv*vec2(asp,1.);
  vec3 bk=vec3(0.,sin(uTilt),cos(uTilt));
  vec3 up=vec3(0.,cos(uTilt),-sin(uTilt));
  vec3 ro=uTarget+(vec3(1.,0.,0.)*uv.x+up*uv.y)*uScale+bk*4.;
  vec3 rd=-bk;
  float px=2.*uScale/uRes.y;
  float t=1.4,tm=1.4,dm=1e9;bool hit=false;
  for(int i=0;i<120;i++){
    vec3 p=ro+rd*t;float d=map(p);
    if(d<dm){dm=d;tm=t;}
    if(d<.0007){hit=true;break;}
    t+=d*.6;if(t>7.)break;
  }
  vec4 o=vec4(0.);
  float tg=(uBase-ro.y)/rd.y;
  if(tg>0.&&uShadow>0.){
    vec3 g=ro+rd*tg;
    vec3 L=normalize(vec3(-.55,.78,.5));
    float s1=map(g+L*.3);float s2=map(g+vec3(0.,.04,0.));
    float sh=(1.-smoothstep(-.05,.6,s1))*.55+(1.-smoothstep(0.,.16,s2))*.45;
    o=vec4(vec3(.22,.12,.06),1.)*sh*.42*uShadow;
  }
  float a=hit?1.:1.-smoothstep(0.,px*1.3,dm);
  if(a>0.){
    vec3 c=shade(ro+rd*(hit?t:tm),rd);
    c=pow(clamp(c,0.,1.),vec3(.94));
    o=vec4(c,1.)*a+o*(1.-a);
  }
  gl_FragColor=o;
}`;

// ---------- hero shape: eight ellipsoids, a score, a pull warp, thumbprints ----------
const HERO = `
uniform vec4 uA[8];uniform vec4 uB[8];uniform float uK;uniform float uScore;
uniform vec3 uG;uniform vec3 uPull;uniform float uPR;uniform vec4 uDent[4];uniform vec3 uBack;
float slashW(){return (.025+.035*uBake)*uScore;}
float slashL(vec3 p){return seg2(p.xz,vec2(-.74,-.1),vec2(.74,.13));}
float slashY(){return uA[0].y+uB[0].y*.72;}
vec3 warp(vec3 p){vec3 r=p-uG;r-=uBack*dot(r,uBack);float w=exp(-dot(r,r)/(uPR*uPR));return p-uPull*w;}
float shape(vec3 p){
  p=warp(p);
  float d=1e3;
  for(int i=0;i<8;i++){vec3 q=p-uA[i].xyz;q.xy=rot(uA[i].w)*q.xy;d=smin(d,sdEll(q,uB[i].xyz),uK);}
  if(uScore>0.){float g=max(slashL(p)-slashW(),slashY()-p.y);d=smax(d,-g,.03);}
  for(int i=0;i<4;i++){d=smax(d,-(length(p-uDent[i].xyz)-uDent[i].w),.05);}
  return d;
}
vec3 paint(vec3 p,vec3 n,out float spec){
  p=warp(p);
  float v=noise(p*5.)+noise(p*13.)*.5;
  vec3 dough=vec3(.96,.87,.73)*(.93+v*.07);
  vec3 crust=crustCol(p,n,0.);
  if(uScore>0.){
    float l=slashL(p);
    float inG=(1.-smoothstep(slashW()*.5,slashW()+.06,l))*smoothstep(slashY()-.12,slashY()+.02,p.y);
    crust=mix(crust,vec3(.92,.75,.5),inG*.9);
    dough=mix(dough,dough*.88,inG);
  }
  vec3 c=mix(dough,crust,uBake);
  float fl=smoothstep(.6,.8,noise(p*48.+4.))*smoothstep(.35,.75,noise(p*3.5+2.))*smoothstep(.2,.85,n.y)*uFlour;
  c=mix(c,vec3(.99,.97,.93),fl*.85);
  spec=mix(.38,.14,uBake)*(1.-fl);
  return c;
}`;

// ---------- the bakes on the menu ----------
export const SHAPES = {
  sourdough: { scale: 1.05, target: [0, -0.3, 0], src: `
float cross_(vec3 p){float w=.055;
  float g1=max(abs(p.z)-w,max(abs(p.x)-.56,.17-p.y));float g2=max(abs(p.x)-w,max(abs(p.z)-.56,.17-p.y));return min(g1,g2);}
float shape(vec3 p){float d=sdEll(p-vec3(0.,-.3,0.),vec3(.95,.64,.92));return smax(d,-cross_(p),.04);}
vec3 paint(vec3 p,vec3 n,out float spec){vec3 c=crustCol(p,n,.05);
  float g=cross_(p);c=mix(c,vec3(.93,.77,.52),1.-smoothstep(0.,.07,g));
  float fl=smoothstep(.62,.8,noise(p*46.))*smoothstep(.4,.7,noise(p*3.))*smoothstep(.4,.9,n.y);
  c=mix(c,vec3(.98,.96,.92),fl*.7);spec=.12;return c;}` },
  baguette: { scale: 1.25, target: [0, -0.38, 0], src: `
float cuts(vec3 p){float g=1e3;for(int i=0;i<5;i++){float xc=-1.04+float(i)*.52;
  g=min(g,seg2(p.xz,vec2(xc-.2,-.07),vec2(xc+.2,.07)));}return g;}
vec3 bq(vec3 p){p.xz=rot(.32)*p.xz;return p;}
float shape(vec3 p){p=bq(p);float d=sdEll(p-vec3(0.,-.46,0.),vec3(1.62,.27,.33));
  float g=max(cuts(p)-.04,-.33-p.y);return smax(d,-g,.03);}
vec3 paint(vec3 p,vec3 n,out float spec){p=bq(p);vec3 c=crustCol(p,n,-.05);
  float g=cuts(p);c=mix(c,vec3(.93,.76,.5),(1.-smoothstep(.03,.08,g))*smoothstep(-.42,-.3,p.y));spec=.18;return c;}` },
  croissant: { scale: 1.02, target: [0, -0.38, 0], src: `
float shape(vec3 p){float d=1e3;for(int i=0;i<7;i++){float a=-1.35+float(i)*(2.7/6.);
  float s=mix(1.,.42,pow(abs(a)/1.35,1.3));
  vec3 c=vec3(sin(a)*.8,-.72+.26*s,-cos(a)*.55+.25);
  vec3 q=p-c;q.xz=rot(-a)*q.xz;
  d=smin(d,sdEll(q,vec3(.2*s+.03,.27*s,.36*s)),.05);}return d;}
vec3 paint(vec3 p,vec3 n,out float spec){vec3 c=crustCol(p,n,-.12);
  float s=.5+.5*sin(atan(p.x,p.z+.3)*22.);c*=mix(.88,1.05,s);spec=.75;return c;}` },
  knot: { scale: 0.95, target: [0, -0.36, 0], src: `
float shape(vec3 p){vec3 a=p-vec3(-.17,-.5,0.);a.yz=rot(.35)*a.yz;vec3 b=p-vec3(.2,-.45,.04);b.xy=rot(.45)*b.xy;b.yz=rot(-.3)*b.yz;
  return smin(sdTorus(a,vec2(.36,.17)),sdTorus(b,vec2(.32,.16)),.1);}
vec3 paint(vec3 p,vec3 n,out float spec){vec3 c=crustCol(p,n,-.08);
  float sw=smoothstep(.55,.75,noise(p*9.));c=mix(c,c*.62,sw*.7);
  float pearl=smoothstep(.8,.86,noise(p*34.))*smoothstep(.3,.8,n.y);c=mix(c,vec3(.99,.98,.95),pearl);
  spec=.55;return c;}` },
  focaccia: { scale: 1.12, target: [0, -0.4, 0], src: `
float dimp(vec3 p){vec2 q=mod(p.xz+.16,.32)-.16;return length(vec3(q.x,p.y+.43,q.y))-.075;}
float shape(vec3 p){float d=sdRBox(p-vec3(0.,-.57,0.),vec3(1.12,.15,.76),.12);return smax(d,-dimp(p),.04);}
vec3 paint(vec3 p,vec3 n,out float spec){vec3 c=crustCol(p,n,-.15);
  vec2 cell=floor((p.xz+.16)/.32);float h=fract(sin(dot(cell,vec2(12.9,78.2)))*43758.5);
  vec2 q=mod(p.xz+.16,.32)-.16;
  if(h>.72&&length(q)<.055&&p.y>-.5)c=vec3(.2,.1,.14);
  float r=smoothstep(.82,.86,noise(p*vec3(30.,30.,8.)));c=mix(c,vec3(.24,.34,.15),r*smoothstep(.5,.9,n.y));
  float salt=smoothstep(.9,.93,noise(p*60.));c=mix(c,vec3(1.),salt*.8);
  spec=.85;return c;}` },
  rye: { scale: 1.0, target: [0, -0.3, 0], src: `
float shape(vec3 p){float d=sdRBox(p-vec3(0.,-.38,0.),vec3(.95,.34,.5),.16);
  return smin(d,sdEll(p-vec3(0.,-.12,0.),vec3(.9,.26,.48)),.12);}
vec3 paint(vec3 p,vec3 n,out float spec){vec3 c=mix(vec3(.36,.22,.13),vec3(.2,.11,.06),clamp(n.y*.7+noise(p*7.)*.4-.2,0.,1.));
  float seed=smoothstep(.8,.84,noise(p*vec3(28.,40.,28.)));c=mix(c,vec3(.78,.68,.48),seed);
  float crack=smoothstep(.04,0.,abs(noise(p*6.)-.5))*smoothstep(.5,.9,n.y);c=mix(c,c*1.6,crack*.5);
  spec=.1;return c;}` },
  painchoc: { scale: 0.95, target: [0, -0.42, 0], src: `
float shape(vec3 p){float d=sdRBox(p-vec3(0.,-.55,0.),vec3(.84,.17,.5),.13);
  d-=.009*sin(p.y*95.)*smoothstep(.3,.8,abs(p.x));d-=.006*sin(p.z*36.+p.x*3.);return d*.85;}
vec3 paint(vec3 p,vec3 n,out float spec){vec3 c=crustCol(p,n,-.1);
  float ch=step(.7,abs(p.x))*(step(abs(p.y+.53),.035)+step(abs(p.y+.62),.03))*step(abs(p.z),.32);
  c=mix(c,vec3(.2,.11,.07),clamp(ch,0.,1.));spec=.7;return c;}` },
};

function compile(gl, src, type) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function program(gl, frag) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, VERT, gl.VERTEX_SHADER));
  gl.attachShader(p, compile(gl, COMMON + frag + MAIN, gl.FRAGMENT_SHADER));
  gl.bindAttribLocation(p, 0, 'a');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i);
    const name = info.name.replace(/\[0\]$/, '');
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}
function quad(gl) {
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
function getGL(canvas, opts) {
  return canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, ...opts });
}

// ---------- hero dough: keyframes ----------
// one prim = [cx, cy, cz, rotZ, rx, ry, rz]
const P = (cx, cy, cz, r, rx, ry, rz) => [cx, cy, cz, r, rx, ry, rz];
const fill = (list, base) => { const out = list.slice(); while (out.length < 8) out.push(base.slice()); return out; };

export const KEYS = [
  { name: 'heap', k: .04, lump: .075, flour: .9, prims: [
    P(-.62, -.6, .15, .2, .3, .2, .28), P(.05, -.62, .32, -.3, .26, .18, .24), P(.6, -.6, -.05, .1, .3, .2, .27), P(-.18, -.56, -.3, 0, .3, .24, .28),
    P(.32, -.5, .05, .4, .2, .17, .2), P(-.38, -.45, -.02, -.2, .22, .19, .22), P(0, -.42, 0, 0, .2, .2, .2), P(.8, -.66, .36, 0, .14, .1, .14)] },
  { name: 'gather', k: .12, lump: .06, flour: .7, prims: [
    P(-.38, -.5, .1, .3, .34, .28, .32), P(.12, -.52, .24, -.2, .32, .26, .3), P(.44, -.5, -.05, .1, .32, .28, .3), P(-.1, -.45, -.22, 0, .34, .3, .32),
    P(.22, -.36, 0, .4, .26, .24, .26), P(-.28, -.34, -.02, -.2, .26, .24, .26), P(0, -.28, 0, 0, .24, .24, .24), P(.5, -.6, .25, 0, .16, .12, .16)] },
  { name: 'press', k: .2, lump: .05, flour: .5, prims: fill([
    P(0, -.6, 0, 0, 1.05, .2, .72), P(-.55, -.6, .2, 0, .4, .17, .35), P(.55, -.6, -.1, 0, .4, .17, .35), P(.1, -.58, -.3, 0, .4, .18, .3)], P(0, -.6, 0, 0, .3, .15, .3)) },
  { name: 'roll', k: .2, lump: .04, flour: .35, prims: fill([
    P(0, -.48, 0, .05, 1.35, .26, .3), P(-.9, -.5, 0, 0, .3, .22, .25), P(.9, -.5, 0, 0, .3, .22, .25), P(-.42, -.46, 0, 0, .32, .26, .3), P(.42, -.46, 0, 0, .32, .26, .3)], P(0, -.48, 0, 0, .3, .24, .28)) },
  { name: 'fold', k: .22, lump: .045, flour: .3, prims: fill([
    P(0, -.42, 0, 0, .75, .34, .48), P(-.38, -.34, .08, .4, .38, .3, .36), P(.38, -.34, .08, -.4, .38, .3, .36), P(0, -.2, .1, 0, .4, .28, .36)], P(0, -.4, 0, 0, .4, .3, .4)) },
  { name: 'ball', k: .25, lump: .04, flour: .25, prims: fill([
    P(0, -.3, 0, 0, .66, .48, .62), P(-.32, -.22, .12, .3, .36, .32, .34), P(.3, -.2, .1, -.3, .36, .32, .34), P(0, -.05, .05, 0, .36, .3, .34), P(.1, -.35, .3, 0, .3, .26, .3)], P(0, -.3, 0, 0, .5, .4, .5)) },
  { name: 'round', k: .3, lump: .025, flour: .2, prims: fill([], P(0, -.28, 0, 0, .72, .5, .68)) },
  { name: 'shape', k: .25, lump: .02, flour: .2, prims: fill([
    P(0, -.25, 0, 0, 1.12, .48, .6), P(-.82, -.3, 0, 0, .42, .3, .32), P(.82, -.3, 0, 0, .42, .3, .32)], P(0, -.25, 0, 0, 1.1, .46, .58)) },
  { name: 'proof', k: .25, lump: .018, flour: .95, score: 1, prims: fill([
    P(0, -.21, 0, 0, 1.18, .52, .64), P(-.86, -.28, 0, 0, .44, .32, .34), P(.86, -.28, 0, 0, .44, .32, .34)], P(0, -.21, 0, 0, 1.16, .5, .62)) },
  { name: 'bake', k: .25, lump: .016, flour: .35, score: 1, bake: 1, prims: fill([
    P(0, -.19, 0, 0, 1.2, .55, .66), P(-.87, -.27, 0, 0, .45, .33, .35), P(.87, -.27, 0, 0, .45, .33, .35)], P(0, -.19, 0, 0, 1.18, .53, .64)) },
];

const lerp = (a, b, t) => a + (b - a) * t;
function mixKey(a, b, t) {
  return {
    k: lerp(a.k, b.k, t), lump: lerp(a.lump, b.lump, t), flour: lerp(a.flour, b.flour, t),
    score: lerp(a.score || 0, b.score || 0, t), bake: lerp(a.bake || 0, b.bake || 0, t),
    prims: a.prims.map((pa, i) => pa.map((v, j) => lerp(v, b.prims[i][j], t))),
  };
}

// ---------- JS copy of the hero distance function, for hit tests ----------
function sdEllJS(x, y, z, rx, ry, rz) {
  const k0 = Math.hypot(x / rx, y / ry, z / rz);
  const k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)) + 1e-6;
  return k0 * (k0 - 1) / k1;
}
function sminJS(a, b, k) { const h = Math.max(0, Math.min(1, .5 + .5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); }

export class HeroDough {
  constructor(canvas, { reduced = false } = {}) {
    this.canvas = canvas;
    this.reduced = reduced;
    const gl = getGL(canvas);
    if (!gl) throw new Error('no webgl');
    this.gl = gl;
    quad(gl);
    this.prog = program(gl, HERO);
    this.tilt = .32;
    this.scale = 1.95;
    this.target = [0, -.15, 0];
    this.base = -.72;
    this.state = mixKey(KEYS[0], KEYS[0], 0);
    this.seed = 0;
    this.pull = [0, 0, 0];
    this.pullV = [0, 0, 0];
    this.grab = [0, 10, 0];
    this.dents = [];
    this.dirty = true;
    this.fps = 12;
    this.boil = !reduced;
    this.dragging = false;
    this.springing = false;
    this.lastFrame = -1;
    this.resize();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }
  get back() { return [0, Math.sin(this.tilt), Math.cos(this.tilt)]; }
  get up() { return [0, Math.cos(this.tilt), -Math.sin(this.tilt)]; }
  resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.cw = r.width; this.ch = r.height;
    this.canvas.width = Math.max(2, Math.round(r.width * dpr));
    this.canvas.height = Math.max(2, Math.round(r.height * dpr));
    this.dirty = true;
  }
  // world -> client px (relative to the canvas box)
  toScreen([x, y, z]) {
    const up = this.up, T = this.target;
    const u = (x - T[0]) / this.scale;
    const v = ((x - T[0]) * up[0] + (y - T[1]) * up[1] + (z - T[2]) * up[2]) / this.scale;
    return { x: this.cw / 2 + u * this.ch / 2, y: this.ch / 2 - v * this.ch / 2 };
  }
  ray(px, py) {
    const u = (px - this.cw / 2) / (this.ch / 2), v = (this.ch / 2 - py) / (this.ch / 2);
    const up = this.up, bk = this.back, T = this.target;
    const ro = [T[0] + u * this.scale + bk[0] * 4, T[1] + up[1] * v * this.scale + bk[1] * 4, T[2] + up[2] * v * this.scale + bk[2] * 4];
    return { ro, rd: [-bk[0], -bk[1], -bk[2]], plane: [T[0] + u * this.scale, T[1] + up[1] * v * this.scale, T[2] + up[2] * v * this.scale] };
  }
  mapJS(x, y, z) {
    let d = 1e3;
    for (const p of this.state.prims) {
      const qx0 = x - p[0], qy0 = y - p[1], qz = z - p[2];
      const c = Math.cos(p[3]), s = Math.sin(p[3]);
      const qx = c * qx0 - s * qy0, qy = s * qx0 + c * qy0;
      d = sminJS(d, sdEllJS(qx, qy, qz, p[4], p[5], p[6]), this.state.k);
    }
    return Math.max(d, -(y - this.base));
  }
  hit(px, py) {
    const { ro, rd } = this.ray(px, py);
    let t = 1.4;
    for (let i = 0; i < 80; i++) {
      const p = [ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t];
      const d = this.mapJS(...p);
      if (d < .004) return p;
      t += d * .8;
      if (t > 7) break;
    }
    return null;
  }
  // a world-space top point of the dough, used to place the baker's hand
  topPoint(dx = 0) {
    let best = null;
    for (let y = .9; y > this.base; y -= .02) {
      if (this.mapJS(dx, y, 0) < 0) { best = [dx, y, 0]; break; }
    }
    return best || [dx, this.base, 0];
  }
  sidePoint(sign = 1) {
    for (let x = 2.2 * sign; Math.abs(x) > 0; x -= .02 * sign) {
      if (this.mapJS(x, -.32, 0) < 0) return [x, -.32, 0];
    }
    return [0, -.32, 0];
  }
  setState(st) { this.state = st; this.dirty = true; }
  startPull(world) { this.grab = world; this.dragging = true; this.springing = false; this.pullV = [0, 0, 0]; }
  movePull(dxPx, dyPx) {
    const k = 2 * this.scale / this.ch;
    let wx = dxPx * k, wy = -dyPx * k;
    const up = this.up;
    let v = [wx, wy * up[1], wy * up[2]];
    const L = Math.hypot(...v), max = .78;
    if (L > 0) { const s = max * Math.tanh(L / max) / L; v = v.map((c) => c * s); }
    this.pull = v; this.dirty = true;
  }
  endPull(dent = true) {
    this.dragging = false;
    if (this.reduced) { this.pull = [0, 0, 0]; this.dirty = true; }
    else this.springing = true;
    if (dent && Math.hypot(...this.pull) > .05) {
      const bk = this.back;
      const g = this.grab;
      this.dents.push([g[0] + bk[0] * .07, g[1] + bk[1] * .07, g[2] + bk[2] * .07, .085]);
      if (this.dents.length > 4) this.dents.shift();
    }
  }
  clearDents() { this.dents = []; this.dirty = true; }
  stepSpring(dt) {
    const k = 95, c = 6.5;
    let moving = false;
    for (let i = 0; i < 3; i++) {
      const a = -k * this.pull[i] - c * this.pullV[i];
      this.pullV[i] += a * dt;
      this.pull[i] += this.pullV[i] * dt;
      if (Math.abs(this.pull[i]) > 1e-4 || Math.abs(this.pullV[i]) > 1e-3) moving = true;
    }
    if (!moving) { this.pull = [0, 0, 0]; this.pullV = [0, 0, 0]; this.springing = false; }
    this.dirty = true;
  }
  loop(now) {
    requestAnimationFrame(this.loop);
    if (document.hidden) return;
    const dt = Math.min(.033, (now - (this.prev || now)) / 1000);
    this.prev = now;
    if (this.springing) this.stepSpring(dt);
    const f = Math.floor(now / (1000 / this.fps));
    if (this.boil && f !== this.lastFrame) {
      this.lastFrame = f;
      this.seed = (this.seed + .13 + Math.random() * .1) % 50;
      this.dirty = true;
    }
    if (this.dirty) { this.draw(); this.dirty = false; }
  }
  draw() {
    const gl = this.gl, { p, u } = this.prog, s = this.state;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(p);
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(u.uScale, this.scale);
    gl.uniform3fv(u.uTarget, this.target);
    gl.uniform1f(u.uTilt, this.tilt);
    gl.uniform1f(u.uSeed, this.seed);
    gl.uniform1f(u.uBake, s.bake);
    gl.uniform1f(u.uFlour, s.flour);
    gl.uniform1f(u.uLump, s.lump);
    gl.uniform1f(u.uPrint, 1 - s.bake * .7);
    gl.uniform1f(u.uShiny, 26);
    gl.uniform1f(u.uShadow, 1);
    gl.uniform1f(u.uBase, this.base);
    gl.uniform1f(u.uK, s.k);
    gl.uniform1f(u.uScore, s.score);
    const A = new Float32Array(32), B = new Float32Array(32);
    s.prims.forEach((q, i) => { A.set([q[0], q[1], q[2], q[3]], i * 4); B.set([q[4], q[5], q[6], 0], i * 4); });
    gl.uniform4fv(u.uA, A);
    gl.uniform4fv(u.uB, B);
    gl.uniform3fv(u.uG, this.grab);
    gl.uniform3fv(u.uPull, this.pull);
    gl.uniform1f(u.uPR, .72);
    gl.uniform3fv(u.uBack, this.back);
    const D = new Float32Array(16);
    for (let i = 0; i < 4; i++) D.set(this.dents[i] || [0, 10, 0, 0], i * 4);
    gl.uniform4fv(u.uDent, D);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // Stop-motion kneading. Each frame is a slightly moved pose of the dough, held for
  // 1/12 s, with fresh lumps each frame. `cue(name, frameIndex)` lets the page move
  // the baker's hand in step with the dough.
  async knead({ cue = () => {}, signal } = {}) {
    const fps = 12, ms = 1000 / fps;
    const plan = [
      [0, 1, 8], [1, 2, 6], [2, 3, 8], [3, 4, 7], [4, 5, 7], [5, 6, 7], [6, 7, 8], [7, 8, 6], [8, 9, 12],
    ];
    const wait = (t) => new Promise((r) => setTimeout(r, t));
    this.clearDents();
    this.setState(mixKey(KEYS[0], KEYS[0], 0));
    cue('start', 0, KEYS[0]);
    await wait(ms * 6);
    for (const [a, b, n] of plan) {
      cue(KEYS[b].name, 0, KEYS[b]);
      for (let i = 1; i <= n; i++) {
        if (signal?.aborted) return false;
        const t = i / n;
        const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const st = mixKey(KEYS[a], KEYS[b], e);
        // hand-placed frames are never perfectly smooth
        st.prims = st.prims.map((q) => q.map((v, j) => (j < 3 ? v + (Math.random() - .5) * .012 * (1 - e * .5) : v)));
        this.setState(st);
        cue(KEYS[b].name, i, st, n);
        await wait(ms);
      }
      await wait(ms * (b === 9 ? 2 : 3));
    }
    this.setState(mixKey(KEYS[9], KEYS[9], 0));
    cue('done', 0, KEYS[9]);
    return true;
  }
  finish() { this.clearDents(); this.setState(mixKey(KEYS[9], KEYS[9], 0)); }
}

// Render every bake once into a still, using the same lighting as the hero dough.
export function renderBakes(ids, w = 640, h = 480) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const gl = getGL(c, { preserveDrawingBuffer: true });
  if (!gl) return {};
  quad(gl);
  const out = {};
  for (const id of ids) {
    const def = SHAPES[id];
    try {
      const { p, u } = program(gl, def.src);
      gl.viewport(0, 0, w, h);
      gl.useProgram(p);
      gl.uniform2f(u.uRes, w, h);
      gl.uniform1f(u.uScale, def.scale);
      gl.uniform3fv(u.uTarget, def.target);
      gl.uniform1f(u.uTilt, .55);
      gl.uniform1f(u.uSeed, 3.1);
      gl.uniform1f(u.uBake, 1);
      gl.uniform1f(u.uFlour, 0);
      gl.uniform1f(u.uLump, .012);
      gl.uniform1f(u.uPrint, .25);
      gl.uniform1f(u.uShiny, 30);
      gl.uniform1f(u.uShadow, 1);
      gl.uniform1f(u.uBase, -.72);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      out[id] = c.toDataURL('image/png');
      gl.deleteProgram(p);
    } catch (e) {
      console.warn('bake', id, e.message);
    }
  }
  const lose = gl.getExtension('WEBGL_lose_context');
  if (lose) lose.loseContext();
  return out;
}
