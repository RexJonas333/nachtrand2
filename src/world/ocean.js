// Das Tintenmeer: Wellen im Vertex-Shader, Spiegelung des eigenen Himmels, Schaum an der Küste,
// flaches Wasser durchscheinend, und ein schwaches Kartengitter mit Tiefenlinien, das im Wasser schwimmt.
import * as THREE from 'three';
import { SKY_GLSL, skyUniforms } from './sky.js';
import { HEIGHT_GLSL } from './heightfield.js';

export const oceanUniforms = {
  uNormals: { value: null },
  uWaveAmp: { value: 1 },
  uInkGlow: { value: 0 },
  uLevel: { value: 0 },
};

const WAVES = /* glsl */`
uniform float uTime, uWaveAmp;
// Gerstner-Wellen: Richtung xy, Steilheit z, Wellenlänge w
vec3 gerstner(vec4 wv, vec2 p, inout vec3 tangent, inout vec3 binormal) {
  float k = 6.28318 / wv.w;
  float c = sqrt(9.8 / k);
  vec2 d = normalize(wv.xy);
  float f = k * (dot(d, p) - c * uTime * 0.6);
  float a = wv.z / k * uWaveAmp;
  tangent += vec3(-d.x * d.x * (wv.z * sin(f)), d.x * (wv.z * cos(f)), -d.x * d.y * (wv.z * sin(f))) * uWaveAmp;
  binormal += vec3(-d.x * d.y * (wv.z * sin(f)), d.y * (wv.z * cos(f)), -d.y * d.y * (wv.z * sin(f))) * uWaveAmp;
  return vec3(d.x * (a * cos(f)), a * sin(f), d.y * (a * cos(f)));
}
vec3 waveSum(vec2 p, out vec3 n) {
  vec3 t = vec3(1, 0, 0), b = vec3(0, 0, 1);
  vec3 o = vec3(0.0);
  o += gerstner(vec4(1.0, 0.35, 0.07, 34.0), p, t, b);
  o += gerstner(vec4(0.6, 1.0, 0.055, 21.0), p, t, b);
  o += gerstner(vec4(-0.4, 0.9, 0.04, 13.0), p, t, b);
  o += gerstner(vec4(0.9, -0.3, 0.03, 7.5), p, t, b);
  n = normalize(cross(b, t));
  return o;
}
`;

export class Ocean {
  constructor(scene, hfUniforms, normalsTex) {
    oceanUniforms.uNormals.value = normalsTex;
    const geo = new THREE.PlaneGeometry(2600, 2600, 180, 180);
    geo.rotateX(-Math.PI / 2);
    // Gitter zur Mitte hin verdichten: feinere Wellen nahe der Insel
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), f = r < 1 ? 1 : Math.pow(r / 1300, 1.6) * 1300 / r;
      p.setXYZ(i, x * f, 0, z * f);
    }
    geo.computeBoundingSphere();
    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
      transparent: true,
      fog: true,
      lights: false,
      vertexShader: /* glsl */`
        ${WAVES}
        varying vec3 vW;
        varying vec3 vN;
        varying float vCrest;
        #include <fog_pars_vertex>
        void main() {
          vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
          vec3 n;
          float fadeW = 1.0 - smoothstep(500.0, 1200.0, length(p.xz - cameraPosition.xz));
          vec3 o = waveSum(p.xz, n) * fadeW;
          p += o;
          vW = p;
          vN = normalize(mix(vec3(0, 1, 0), n, fadeW));
          vCrest = o.y;
          vec4 mvPosition = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`
        ${SKY_GLSL}
        ${HEIGHT_GLSL}
        uniform sampler2D uNormals;
        uniform float uInkGlow, uLevel;
        varying vec3 vW;
        varying vec3 vN;
        varying float vCrest;
        #include <fog_pars_fragment>
        float oh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float on(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(oh(i), oh(i + vec2(1, 0)), f.x), mix(oh(i + vec2(0, 1)), oh(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          vec3 V = normalize(cameraPosition - vW);
          float dist = length(cameraPosition - vW);
          // Detailnormalen: zwei gegeneinander laufende Lagen
          vec2 uv1 = vW.xz * 0.045 + vec2(uTime * 0.012, uTime * 0.008);
          vec2 uv2 = vW.xz * 0.11 - vec2(uTime * 0.018, -uTime * 0.011);
          vec3 d1 = texture2D(uNormals, uv1).xzy * 2.0 - 1.0;
          vec3 d2 = texture2D(uNormals, uv2).xzy * 2.0 - 1.0;
          float detail = 1.0 - smoothstep(60.0, 400.0, dist);
          vec3 N = normalize(vN + vec3(d1.x + d2.x, 0.0, d1.z + d2.z) * (0.08 + 0.14 * detail));

          float depth = uLevel - hfSample(vW.xz).r;         // Wassertiefe über dem Grund
          float shallow = 1.0 - smoothstep(0.0, 3.5, depth);

          // Tinte: tiefes Blauschwarz mit violettem Stich, flach türkis-grau
          vec3 deep = vec3(0.004, 0.009, 0.022);
          vec3 mid = vec3(0.012, 0.035, 0.06);
          vec3 shal = vec3(0.05, 0.13, 0.13);
          vec3 water = mix(deep, mid, smoothstep(20.0, 2.0, depth));
          water = mix(water, shal, shallow * 0.8);
          // Streulicht der Sonne im Wasser
          water += uSunColor * uSunVis * 0.03 * (1.0 - shallow * 0.5);
          water *= mix(1.0, 0.25, uNight);

          vec3 R = reflect(-V, N);
          R.y = abs(R.y);
          vec3 refl = skyBase(R);
          float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
          vec3 col = mix(water, refl * 0.82, fres * 0.85);
          // Sonnenglanz
          vec3 H = normalize(uSunDir + V);
          col += uSunColor * pow(max(dot(N, H), 0.0), 380.0) * 7.0 * uSunVis;
          vec3 Hm = normalize(uMoonDir + V);
          col += vec3(0.6, 0.7, 1.0) * pow(max(dot(N, Hm), 0.0), 220.0) * 1.2 * uNight;

          // Kartengitter und Tiefenlinien: Tinte, die im Meer schwimmt
          vec2 g = abs(fract(vW.xz / 50.0 + 0.5) - 0.5) * 50.0;
          float wob = (on(vW.xz * 0.08 + uTime * 0.05) - 0.5) * 1.2;
          float grid = 1.0 - smoothstep(0.05, 0.35, min(g.x, g.y) + wob * 0.3);
          float cont = smoothstep(0.9, 0.975, abs(fract(depth / 4.0 + wob * 0.04) - 0.5) * 2.0);
          cont *= smoothstep(0.5, 2.0, depth) * (1.0 - smoothstep(14.0, 26.0, depth));
          float lines = max(grid * 0.5, cont * 0.8) * (1.0 - smoothstep(80.0, 320.0, dist));
          vec3 inkDay = vec3(0.0, 0.0, 0.0);
          vec3 inkNight = vec3(0.25, 0.55, 0.75);
          col = mix(col, col * 0.55 + inkDay, lines * 0.35 * (1.0 - uNight));
          col += inkNight * lines * (uNight * 0.07 + uInkGlow);

          // Schaum: Küstensaum und Wellenkämme
          float foamN = on(vW.xz * 0.9 + uTime * 0.3) * 0.6 + on(vW.xz * 2.7 - uTime * 0.4) * 0.4;
          float shore = smoothstep(0.9, 0.0, depth + sin(uTime * 1.3 + depth * 3.0) * 0.18);
          float crest = smoothstep(0.45, 0.7, vCrest) * detail;
          float foam = clamp(shore * smoothstep(0.4, 0.7, foamN) + crest * smoothstep(0.6, 0.85, foamN) * 0.35, 0.0, 1.0);
          vec3 foamC = mix(vec3(0.85, 0.88, 0.86), vec3(0.15, 0.2, 0.3), uNight * 0.85) * (uSunColor * 0.25 + 0.75);
          col = mix(col, foamC, foam * 0.8);

          float alpha = mix(0.96, 0.35, smoothstep(1.6, 0.0, depth));
          alpha = max(alpha, foam * 0.9);
          alpha = mix(alpha, 1.0, fres * 0.6);
          gl_FragColor = vec4(col, alpha);
          #include <fog_fragment>
        }`,
    });
    Object.assign(mat.uniforms, oceanUniforms, skyUniforms, hfUniforms);
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.name = 'ocean';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
    this.material = mat;
  }

  // Wellenhöhe an einer Stelle (für schwimmende Dinge), gleiche Formel wie im Shader, vereinfacht
  heightAt(x, z, t) {
    const W = [[1.0, 0.35, 0.07, 34.0], [0.6, 1.0, 0.055, 21.0], [-0.4, 0.9, 0.04, 13.0], [0.9, -0.3, 0.03, 7.5]];
    let y = 0;
    for (const [dx, dz, st, wl] of W) {
      const k = 6.28318 / wl, c = Math.sqrt(9.8 / k), l = Math.hypot(dx, dz);
      const f = k * ((dx / l) * x + (dz / l) * z - c * t * 0.6);
      y += st / k * Math.sin(f) * oceanUniforms.uWaveAmp.value;
    }
    return y;
  }

  update(time, camPos) {
    this.mesh.position.set(Math.round(camPos.x / 20) * 20, 0, Math.round(camPos.z / 20) * 20);
  }
}

// Kleiner Teich (Tinte, still, mit Spiegelung): flache Scheibe mit eigenem Material
export function makePond(parent, x, z, level, radius, hfUniforms) {
  const geo = new THREE.CircleGeometry(radius + 8, 64);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
    transparent: true, fog: true,
    vertexShader: /* glsl */`
      varying vec3 vW;
      #include <fog_pars_vertex>
      void main() {
        vec3 p = (modelMatrix * vec4(position, 1.0)).xyz; vW = p;
        vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      ${SKY_GLSL}
      ${HEIGHT_GLSL}
      uniform sampler2D uNormals; uniform float uLevelP;
      varying vec3 vW;
      #include <fog_pars_fragment>
      void main() {
        float depth = uLevelP - hfSample(vW.xz).r;
        if (depth < -0.05) discard;
        vec3 V = normalize(cameraPosition - vW);
        vec3 d = texture2D(uNormals, vW.xz * 0.08 + uTime * 0.004).xzy * 2.0 - 1.0;
        vec3 N = normalize(vec3(d.x * 0.08, 1.0, d.z * 0.08));
        vec3 R = reflect(-V, N); R.y = abs(R.y);
        float fres = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        vec3 ink = vec3(0.01, 0.006, 0.03);
        // Belichtung ist nachts stark angehoben: Spiegelung deshalb nachts deutlich dämpfen, Tinte bleibt dunkel
        vec3 col = mix(ink * mix(1.0, 0.3, uNight), min(skyBase(R), vec3(0.3)) * mix(0.55, 0.1, uNight), fres * 0.8);
        // Im Teich treiben Buchstaben aus Licht: Kreise, die sich langsam ausbreiten
        float r = length(vW.xz - vec2(${x.toFixed(1)}, ${z.toFixed(1)}));
        float ring = smoothstep(0.455, 0.49, abs(fract(r * 0.12 - uTime * 0.05) - 0.5));
        col += vec3(0.35, 0.5, 0.9) * ring * (0.03 - uNight * 0.022);
        float a = mix(0.98, 0.5, smoothstep(0.8, 0.0, depth));
        gl_FragColor = vec4(col, a);
        #include <fog_fragment>
      }`,
  });
  Object.assign(mat.uniforms, skyUniforms, hfUniforms, { uNormals: oceanUniforms.uNormals, uLevelP: { value: level } });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, level, z);
  m.renderOrder = 2;
  m.name = 'pond';
  parent.add(m);
  return m;
}

// Bach: Band entlang des Laufs, Wasserspiegel fällt mit dem Gelände, Tinte fließt sichtbar bergab
export function makeRiver(parent, rv, hfUniforms) {
  const P = rv.pts, W = rv.water, n = P.length / 2, w = rv.width + 1.5;
  const pos = [], uv = [], idx = [];
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const x = P[i * 2], z = P[i * 2 + 1];
    const nx = P[Math.min(i + 1, n - 1) * 2] - P[Math.max(i - 1, 0) * 2], nz = P[Math.min(i + 1, n - 1) * 2 + 1] - P[Math.max(i - 1, 0) * 2 + 1];
    const l = Math.hypot(nx, nz) || 1, px = -nz / l, pz = nx / l;
    if (i > 0) acc += Math.hypot(x - P[(i - 1) * 2], z - P[(i - 1) * 2 + 1]);
    const y = W[i];
    pos.push(x + px * w, y, z + pz * w, x - px * w, y, z - pz * w);
    uv.push(0, acc, 1, acc);
    if (i < n - 1) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
    transparent: true, fog: true, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying vec3 vW; varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv; vec3 p = (modelMatrix * vec4(position, 1.0)).xyz; vW = p;
        vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      ${SKY_GLSL}
      ${HEIGHT_GLSL}
      uniform sampler2D uNormals;
      varying vec3 vW; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main() {
        float depth = vW.y - hfSample(vW.xz).r;
        if (depth < -0.02) discard;
        vec3 V = normalize(cameraPosition - vW);
        vec2 flow = vec2(vUv.x * 3.0, vUv.y * 0.25 - uTime * 0.6);
        vec3 d = texture2D(uNormals, flow * 0.5).xzy * 2.0 - 1.0;
        vec3 d2 = texture2D(uNormals, flow * 0.9 + 0.37).xzy * 2.0 - 1.0;
        vec3 N = normalize(vec3((d.x + d2.x) * 0.18, 1.0, (d.z + d2.z) * 0.18));
        vec3 R = reflect(-V, N); R.y = abs(R.y);
        float fres = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        vec3 ink = mix(vec3(0.02, 0.03, 0.06), vec3(0.05, 0.11, 0.12), smoothstep(0.8, 0.0, depth));
        vec3 col = mix(ink * mix(1.0, 0.3, uNight), skyBase(R) * 0.85, fres);
        col += uSunColor * pow(max(dot(N, normalize(uSunDir + V)), 0.0), 200.0) * 3.0 * uSunVis;
        float foam = smoothstep(0.25, 0.0, depth) * (0.5 + 0.5 * sin(uTime * 3.0 + vUv.y));
        col = mix(col, vec3(0.8), foam * 0.4);
        // Strömungslinien aus Tinte, nachts leuchtend
        float line = smoothstep(0.92, 1.0, sin((vUv.y * 0.8 - uTime * 1.2) + sin(vUv.x * 9.0) * 0.6));
        col += vec3(0.25, 0.5, 0.8) * line * (0.04 + uNight * 0.12);
        gl_FragColor = vec4(col, mix(0.95, 0.45, smoothstep(0.5, 0.0, depth)));
        #include <fog_fragment>
      }`,
  });
  Object.assign(mat.uniforms, skyUniforms, hfUniforms, { uNormals: oceanUniforms.uNormals });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 2;
  m.name = 'river';
  parent.add(m);
  return m;
}
