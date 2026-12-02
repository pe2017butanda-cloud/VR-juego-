/* =====================================================================
   ATMÓSFERA: ciclo día/noche progresivo (cielo procedural con sol, luna, estrellas y nubes),
   luces, niebla y exposición. También enciende ventanas y farolas por la noche.
   p = hora del día (0 = medianoche · .25 = amanecer · .5 = mediodía · .75 = atardecer)
   ===================================================================== */
import * as THREE from 'three';

const K = (o) => {
  const r = { ...o };
  for (const k of ['zen', 'hor', 'hem', 'gnd', 'sun', 'fog', 'cloud', 'glow']) r[k] = new THREE.Color(o[k]);
  return r;
};
// Fotogramas clave del día (se interpolan de forma continua)
const NIGHT = { zen: 0x040813, hor: 0x0e1730, hem: 0x31447a, gnd: 0x10131c, hemI: 0.55, sun: 0xffa860, sunI: 0, fog: 0x0a1124, exp: 1.2, env: 0.12, fill: 0.55, star: 1, cloud: 0x1a2238, glow: 0x101830, cover: 0.45 };
const KF = [
  K({ ...NIGHT, p: 0.0 }),
  K({ ...NIGHT, p: 0.19 }),
  K({ p: 0.25, zen: 0x3a4f86, hor: 0xff9a58, hem: 0xffb98a, gnd: 0x3a2a22, hemI: 0.6, sun: 0xffa860, sunI: 1.3, fog: 0xd89a78, exp: 0.95, env: 0.3, fill: 0.5, star: 0.15, cloud: 0xffb89a, glow: 0xff8a40, cover: 0.5 }),
  K({ p: 0.33, zen: 0x4a86c8, hor: 0xe9c9a0, hem: 0xcfe0ff, gnd: 0x6a5238, hemI: 0.8, sun: 0xffdcaa, sunI: 2.3, fog: 0xd6c9b4, exp: 0.95, env: 0.5, fill: 0.9, star: 0, cloud: 0xfff0e0, glow: 0xffd08a, cover: 0.5 }),
  K({ p: 0.5, zen: 0x2f78d0, hor: 0xbcd6ee, hem: 0xdfeaff, gnd: 0x7a6040, hemI: 0.95, sun: 0xfff3dc, sunI: 3.0, fog: 0xcfd8de, exp: 0.9, env: 0.6, fill: 0.9, star: 0, cloud: 0xffffff, glow: 0xfff0c0, cover: 0.5 }),
  K({ p: 0.67, zen: 0x3f7fcf, hor: 0xf1d4a8, hem: 0xffe6c4, gnd: 0x6a5238, hemI: 0.9, sun: 0xffe0b0, sunI: 2.6, fog: 0xd8c4a4, exp: 0.95, env: 0.55, fill: 0.9, star: 0, cloud: 0xfff0dc, glow: 0xffc070, cover: 0.5 }),
  K({ p: 0.75, zen: 0x27355a, hor: 0xf0a95f, hem: 0xffd9a8, gnd: 0x4a3524, hemI: 0.8, sun: 0xffc78a, sunI: 2.2, fog: 0xc9a584, exp: 0.95, env: 0.5, fill: 0.9, star: 0.05, cloud: 0xffa070, glow: 0xff9a4a, cover: 0.55 }),
  K({ p: 0.82, zen: 0x141d3d, hor: 0x8a4e5c, hem: 0x7a6a9a, gnd: 0x2a2028, hemI: 0.6, sun: 0xff8a5a, sunI: 0.9, fog: 0x4a3548, exp: 1.05, env: 0.25, fill: 0.65, star: 0.5, cloud: 0x6a4a66, glow: 0xff6a40, cover: 0.55 }),
  K({ ...NIGHT, p: 0.9 }),
  K({ ...NIGHT, p: 1.0 }),
];
const NUM = ['hemI', 'sunI', 'exp', 'env', 'fill', 'star', 'cover'];
const COL = ['zen', 'hor', 'hem', 'gnd', 'sun', 'fog', 'cloud', 'glow'];
const ST = { }; COL.forEach((c) => { ST[c] = new THREE.Color(); });
function sample(p) {
  let i = 0;
  while (i < KF.length - 2 && p >= KF[i + 1].p) i++;
  const a = KF[i], b = KF[i + 1], t = THREE.MathUtils.smoothstep((p - a.p) / (b.p - a.p), 0, 1);
  COL.forEach((c) => ST[c].copy(a[c]).lerp(b[c], t));
  NUM.forEach((n) => { ST[n] = a[n] + (b[n] - a[n]) * t; });
  return ST;
}
const sstep = THREE.MathUtils.smoothstep;

const VERT = `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w;
}`;
const FRAG = `
uniform vec3 uZen, uHor, uSunCol, uSunDir, uMoonDir, uCloud, uGlow;
uniform float uStar, uTime, uSunVis, uMoonVis, uCover;
varying vec3 vDir;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHor, uZen, pow(clamp(h, 0.0, 1.0), 0.55));
  col = mix(col, uHor * 0.5, smoothstep(0.0, -0.25, h));
  float sd = max(dot(d, uSunDir), 0.0);
  col += uGlow * (pow(sd, 5.0) * 0.5 + pow(sd, 60.0) * 0.9) * uSunVis;
  col += uSunCol * smoothstep(0.99935, 0.99975, sd) * 3.0 * uSunVis;
  float md = max(dot(d, uMoonDir), 0.0);
  col += vec3(0.78, 0.85, 1.0) * smoothstep(0.9990, 0.9994, md) * 1.8 * uMoonVis;
  col += vec3(0.22, 0.28, 0.5) * pow(md, 30.0) * 0.4 * uMoonVis;
  float s = h3(floor(d * 150.0));
  float star = smoothstep(0.9968, 1.0, s) * (0.65 + 0.35 * sin(uTime * 2.5 + s * 60.0));
  col += vec3(star) * uStar * smoothstep(0.02, 0.25, h);
  if (h > 0.0) {
    vec2 uv = d.xz / (h + 0.22) * 1.3 + vec2(uTime * 0.012, uTime * 0.004);
    float n = fbm(uv);
    float c = smoothstep(1.0 - uCover, 1.0 - uCover + 0.3, n) * smoothstep(0.0, 0.18, h);
    col = mix(col, uCloud * (0.8 + 0.3 * sd), c * 0.88);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createAtmosphere({ scene, renderer, sun, fill, hemi, CONFIG }) {
  const dayLength = CONFIG.dayLength || 360;          // segundos reales que dura un día completo
  let p = CONFIG.startTime ?? 0.7;                    // empieza al final de la tarde
  let clock = 0, nf = 0;

  const U = {
    uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3() }, uMoonDir: { value: new THREE.Vector3() },
    uStar: { value: 0 }, uTime: { value: 0 }, uSunVis: { value: 1 }, uMoonVis: { value: 0 }, uCover: { value: 0.5 },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20),
    new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false }));
  sky.renderOrder = -100; sky.frustumCulled = false;
  scene.add(sky);
  scene.background = null;

  const moon = new THREE.DirectionalLight(0x9db4ff, 0);
  scene.add(moon, moon.target);

  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3(), cam = new THREE.Vector3();

  function update(dt, camera, heroPos, town) {
    clock += dt;
    p = (p + dt / dayLength) % 1;
    const st = sample(p);
    const a = (p - 0.25) * Math.PI * 2, e = Math.sin(a);
    sunDir.set(Math.cos(a) * 0.85, e, 0.4).normalize();
    moonDir.copy(sunDir).multiplyScalar(-1);
    nf = 1 - sstep(e, -0.12, 0.12);                   // 0 = día · 1 = noche

    // luces
    const sunFade = sstep(e, -0.06, 0.12);
    sun.position.copy(heroPos).addScaledVector(sunDir, 60);
    sun.target.position.copy(heroPos);
    sun.color.copy(st.sun); sun.intensity = st.sunI * sunFade;
    moon.position.copy(heroPos).addScaledVector(moonDir, 60);
    moon.target.position.copy(heroPos);
    moon.intensity = 0.85 * (1 - sstep(e, -0.12, 0.04));
    hemi.color.copy(st.hem); hemi.groundColor.copy(st.gnd); hemi.intensity = st.hemI;
    fill.intensity = 0.9 * st.fill;
    renderer.toneMappingExposure = st.exp;
    scene.environmentIntensity = st.env;
    if (scene.fog) { scene.fog.color.copy(st.fog); scene.fog.near = 14 - 4 * nf; scene.fog.far = 80 - 14 * nf; }

    // cielo
    camera.getWorldPosition(cam); sky.position.copy(cam);
    U.uZen.value.copy(st.zen); U.uHor.value.copy(st.hor); U.uSunCol.value.copy(st.sun); U.uGlow.value.copy(st.glow);
    U.uCloud.value.copy(st.cloud); U.uSunDir.value.copy(sunDir); U.uMoonDir.value.copy(moonDir);
    U.uStar.value = st.star; U.uTime.value = clock; U.uCover.value = st.cover;
    U.uSunVis.value = sstep(e, -0.08, 0.03); U.uMoonVis.value = sstep(-e, -0.05, 0.1);

    // ventanas y farolas: apagadas de día, encendidas de noche
    if (town) {
      for (const m of town.lit || []) m.emissiveIntensity = 0.1 + 1.7 * nf;
      for (const g of town.glows || []) g.sprite.material.opacity = nf * g.base * (0.85 + 0.15 * Math.sin(clock * 7 + g.ph));
    }
    return nf;
  }
  return {
    update,
    get night() { return nf; },
    get time() { return p; },
    // hora del día como texto (p. ej. 17:45)
    get clockText() { const m = Math.floor(p * 1440); return `${String((m / 60) | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; },
  };
}