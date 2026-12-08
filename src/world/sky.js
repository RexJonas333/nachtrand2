// Himmel, Tageszeit und Licht. Eigener Himmels-Shader mit Sonne, Mond, Sternen, Wolken und Tinten-Polarlicht.
// Die Himmelsfarbe-Funktion wird mit dem Meer geteilt, damit Spiegelungen genau zum Himmel passen.
import * as THREE from 'three';
import { clamp, smoothstep, lerp } from '../core/math.js';

export const skyUniforms = {
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
  uZenith: { value: new THREE.Color() },
  uHorizon: { value: new THREE.Color() },
  uSunColor: { value: new THREE.Color() },
  uSunVis: { value: 1 },
  uTwilight: { value: 0 },
  uNight: { value: 0 },
  uTime: { value: 0 },
  uCloudCover: { value: 0.45 },
  uWind: { value: new THREE.Vector2(1, 0.3) },
};

export const SKY_GLSL = /* glsl */`
uniform vec3 uSunDir, uMoonDir, uZenith, uHorizon, uSunColor;
uniform float uSunVis, uTwilight, uNight, uTime, uCloudCover;
uniform vec2 uWind;
vec3 skyBase(vec3 dir) {
  float y = dir.y;
  float hy = max(y, 0.0);
  vec3 col = mix(uHorizon, uZenith, pow(hy, 0.42));
  col = mix(col, uHorizon * 0.45 + uZenith * 0.1, smoothstep(0.0, -0.3, y));
  float sd = max(dot(dir, uSunDir), 0.0);
  col += uSunColor * (pow(sd, 6.0) * 0.18 + pow(sd, 48.0) * 0.55) * uSunVis;
  // Dämmerungsglut entlang des Horizonts in Sonnenrichtung
  vec2 hz = normalize(dir.xz + 1e-4), sz = normalize(uSunDir.xz + 1e-4);
  float az = dot(hz, sz) * 0.5 + 0.5;
  col += uSunColor * uTwilight * 0.5 * pow(az, 2.5) * exp(-abs(y) * 7.0);
  float md = max(dot(dir, uMoonDir), 0.0);
  col += vec3(0.35, 0.45, 0.7) * (pow(md, 24.0) * 0.12 + pow(md, 300.0) * 0.4) * uNight;
  return col;
}
`;

const NOISE_GLSL = /* glsl */`
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm4(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
`;

function makeDomeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vDir;
      ${SKY_GLSL}
      ${NOISE_GLSL}
      void main() {
        vec3 dir = normalize(vDir);
        vec3 col = skyBase(dir);
        float y = dir.y;

        // Sterne: zwei Schichten Zellrauschen auf der Kugel, funkelnd
        if (uNight > 0.01 && y > -0.05) {
          float stars = 0.0;
          for (int l = 0; l < 2; l++) {
            float sc = l == 0 ? 120.0 : 260.0;
            vec3 p = dir * sc;
            vec3 c = floor(p);
            float h = h31(c + float(l) * 17.0);
            if (h > (l == 0 ? 0.988 : 0.994)) {
              vec3 sp = c + vec3(h31(c + 1.3), h31(c + 2.7), h31(c + 5.1));
              float d = length(p - sp);
              float tw = 0.6 + 0.4 * sin(uTime * (1.5 + h * 4.0) + h * 60.0);
              stars += smoothstep(0.32, 0.0, d) * tw * (l == 0 ? 1.4 : 0.6);
            }
          }
          // Milchstraße als Tintenband
          float band = exp(-pow(dot(dir, normalize(vec3(0.3, 0.55, -0.78))) * 4.0, 2.0));
          float dust = fbm4(dir.xz / (abs(dir.y) + 0.4) * 3.0);
          col += vec3(0.55, 0.6, 0.9) * band * smoothstep(0.35, 0.8, dust) * 0.05 * uNight;
          col += vec3(1.0, 0.95, 0.85) * stars * uNight * smoothstep(-0.05, 0.15, y);
        }

        // Tinten-Polarlicht: schwache Bänder, die über den Nordhimmel ziehen
        if (uNight > 0.01) {
          float az = atan(dir.x, -dir.z);
          float wave = 0.28 + 0.07 * sin(az * 3.0 + uTime * 0.05) + 0.04 * sin(az * 7.0 - uTime * 0.08);
          float ribbon = exp(-pow((y - wave) * 9.0, 2.0)) * smoothstep(0.2, 0.9, -dir.z * 0.5 + 0.5);
          float streak = fbm4(vec2(az * 6.0, y * 4.0 - uTime * 0.03));
          col += mix(vec3(0.05, 0.35, 0.4), vec3(0.35, 0.15, 0.55), streak) * ribbon * streak * 0.22 * uNight;
        }

        // Sonne
        float sd = dot(dir, uSunDir);
        col += uSunColor * smoothstep(0.9993, 0.9997, sd) * 18.0 * uSunVis;
        // Mond mit Phase
        float md = dot(dir, uMoonDir);
        if (md > 0.998) {
          float disc = smoothstep(0.9985, 0.9988, md);
          vec3 t = normalize(cross(uMoonDir, abs(uMoonDir.y) > 0.95 ? vec3(1, 0, 0) : vec3(0, 1, 0)));
          vec3 b = cross(t, uMoonDir);
          vec2 uv = vec2(dot(dir - uMoonDir, t), dot(dir - uMoonDir, b)) / 0.05;
          float lit = smoothstep(-0.2, 0.3, uv.x + 0.35 + sqrt(max(0.0, 1.0 - uv.y * uv.y)) * 0.0);
          float mare = 0.75 + 0.25 * vnoise(uv * 9.0);
          col += vec3(0.85, 0.88, 0.95) * disc * mix(0.06, 1.6 * mare, lit) * max(uNight, 0.15);
        }

        // Wolken: Ebene über dem Archipel, von der Sonne beleuchtet
        if (y > 0.0) {
          vec2 uv = dir.xz / (y + 0.12) * 1.6 + uWind * uTime * 0.004;
          float base = fbm4(uv);
          float cov = smoothstep(1.0 - uCloudCover, 1.0 - uCloudCover + 0.35, base);
          float shade = fbm4(uv + uSunDir.xz * 0.12);
          float light = clamp(base - shade + 0.55, 0.0, 1.0);
          vec3 dayC = mix(vec3(0.55, 0.58, 0.66), vec3(1.0), light);
          vec3 cloudC = dayC * (uSunColor * 0.8 + uZenith * 1.4 + 0.02) ;
          cloudC += uSunColor * pow(max(sd, 0.0), 8.0) * 0.8 * light;
          cloudC = mix(cloudC, vec3(0.008, 0.01, 0.022) + vec3(0.03, 0.035, 0.06) * light, uNight * 0.95);
          float fade = smoothstep(0.0, 0.18, y);
          col = mix(col, cloudC, cov * fade * 0.92);
        }
        if (any(isnan(col)) || any(isinf(col))) col = vec3(0.0);
        gl_FragColor = vec4(clamp(col, 0.0, 200.0), 1.0);
      }`,
  });
}

// Farbpalette nach Sonnenhöhe (lineare Farben)
const PAL = {
  nightZ: new THREE.Color(0.0035, 0.005, 0.016), nightH: new THREE.Color(0.016, 0.02, 0.05),
  dawnZ: new THREE.Color(0.05, 0.07, 0.19), dawnH: new THREE.Color(0.95, 0.46, 0.24),
  dayZ: new THREE.Color(0.09, 0.22, 0.58), dayH: new THREE.Color(0.52, 0.66, 0.82),
  sunDay: new THREE.Color(1.0, 0.93, 0.84), sunLow: new THREE.Color(1.0, 0.46, 0.2),
};

const _fogBlue = new THREE.Color(0x5a6a80), _fogS = new THREE.Color(), _flashZ = new THREE.Color(0.42, 0.48, 0.75), _flashH = new THREE.Color(0.7, 0.74, 0.95);
export class Atmosphere {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.hour = 17;
    this.geo = new THREE.SphereGeometry(1, 48, 24);
    this.mat = makeDomeMaterial();
    this.dome = new THREE.Mesh(this.geo, this.mat);
    this.dome.scale.setScalar(4000);
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;
    scene.add(this.dome);

    // Lichter
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 400;
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbfd3ff, 0x3b3424, 0.6);
    scene.add(this.hemi);
    this.fog = new THREE.FogExp2(0x8899aa, 0.0036);
    scene.fog = this.fog;

    // Für die Umgebungsspiegelung (PBR) eine eigene kleine Szene nur mit dem Himmel
    this.envScene = new THREE.Scene();
    const envDome = new THREE.Mesh(this.geo, this.mat);
    envDome.scale.setScalar(100);
    this.envScene.add(envDome);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envRT = null;
    this.envHour = -99;
    this.envEnabled = true;
    this.shadowSpan = 70;
    this.state = {};
  }

  setShadowQuality(size, span) {
    this.sun.shadow.mapSize.set(size, size);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.shadowSpan = span;
    const c = this.sun.shadow.camera;
    c.left = -span; c.right = span; c.top = span; c.bottom = -span; c.updateProjectionMatrix();
  }

  sunDirection(hour, out = new THREE.Vector3()) {
    const h = (hour - 12) / 24 * Math.PI * 2;
    const E = 0.95; // Mittagshöhe ~54°
    return out.set(-Math.sin(h), Math.cos(h) * Math.sin(E), Math.cos(h) * Math.cos(E) * 0.8 + 0.12).normalize();
  }

  update(hour, dt, time, focus) {
    this.hour = hour;
    const U = skyUniforms;
    const sun = this.sunDirection(hour, U.uSunDir.value);
    U.uMoonDir.value.set(-sun.x * 0.85 + 0.2, -sun.y * 0.9 + 0.15, -sun.z * 0.8 - 0.3).normalize();
    if (U.uMoonDir.value.y < 0.08 && sun.y < 0) U.uMoonDir.value.y = 0.08; // Mond nachts immer sichtbar
    U.uMoonDir.value.normalize();
    U.uTime.value = time;

    const s = sun.y;
    const day = smoothstep(-0.05, 0.35, s);
    const twi = clamp(1 - Math.abs(s - 0.02) / 0.22, 0, 1);
    const night = smoothstep(0.02, -0.2, s);
    U.uTwilight.value = twi;
    U.uNight.value = night;
    U.uSunVis.value = smoothstep(-0.08, 0.02, s);

    const z = new THREE.Color().copy(PAL.nightZ).lerp(PAL.dawnZ, smoothstep(-0.25, 0.0, s)).lerp(PAL.dayZ, day);
    const hz = new THREE.Color().copy(PAL.nightH).lerp(PAL.dawnH, smoothstep(-0.22, 0.02, s) * (1 - day)).lerp(PAL.dayH, day);
    U.uZenith.value.copy(z);
    U.uHorizon.value.copy(hz);
    const sunC = new THREE.Color().copy(PAL.sunLow).lerp(PAL.sunDay, smoothstep(0.02, 0.4, s));
    // Jahreszeit (Haus am Deich): Farben von Himmel und Sonne verschieben
    const M = this.mod;
    if (M) { z.r *= M.zen[0]; z.g *= M.zen[1]; z.b *= M.zen[2]; hz.r *= M.hor[0]; hz.g *= M.hor[1]; hz.b *= M.hor[2]; sunC.r *= M.sun[0]; sunC.g *= M.sun[1]; sunC.b *= M.sun[2]; U.uZenith.value.copy(z); U.uHorizon.value.copy(hz); }
    // Neues Spiel+ „Die zweite Karte“: klarerer, blauerer Taghimmel, wärmere Sonne, weniger Dunst
    if (this.dayLook) {
      const k = this.dayLook * day;
      z.r *= 1 - 0.12 * k; z.g *= 1 + 0.04 * k; z.b *= 1 + 0.2 * k; hz.r *= 1 + 0.06 * k; hz.g *= 1 + 0.06 * k; hz.b *= 1 + 0.02 * k;
      sunC.r *= 1 + 0.05 * k; sunC.b *= 1 - 0.05 * k; U.uZenith.value.copy(z); U.uHorizon.value.copy(hz);
    }
    U.uCloudCover.value = M ? M.cloud : 0.45;
    U.uSunColor.value.copy(sunC);

    // Hauptlicht: Sonne am Tag, Mond in der Nacht
    const moonUp = s < -0.04;
    const ldir = moonUp ? U.uMoonDir.value : sun;
    const lInt = (moonUp ? 0.32 * night : 3.4 * smoothstep(-0.03, 0.18, s)) * (M && !moonUp ? M.sunI : 1);
    this.sun.intensity = lInt;
    this.sun.color.copy(moonUp ? new THREE.Color(0.55, 0.65, 1.0) : sunC);
    // Schattenkamera folgt dem Spieler, auf Texel gerastert gegen Flimmern
    const span = this.shadowSpan, tex = (span * 2) / this.sun.shadow.mapSize.x;
    const fx = Math.round(focus.x / tex) * tex, fz = Math.round(focus.z / tex) * tex;
    this.sun.target.position.set(fx, focus.y, fz);
    this.sun.position.set(fx + ldir.x * 200, focus.y + Math.max(ldir.y, 0.12) * 200, fz + ldir.z * 200);
    this.sun.castShadow = this.shadowsOn !== false && lInt > 0.05;

    this.hemi.color.copy(z).multiplyScalar(2.2).lerp(hz, 0.35);
    this.hemi.groundColor.setRGB(0.09, 0.075, 0.05).multiplyScalar(0.3 + day);
    this.hemi.intensity = (lerp(0.55, 1.1, day) + night * 0.4) * (M ? M.hemiI : 1);

    // Nebel nimmt die Horizontfarbe an; nachts dichter und bläulich
    this.fog.color.copy(hz).lerp(z, 0.25).multiplyScalar(lerp(1.0, 0.85, night));
    this.fog.density = (lerp(0.0026, 0.0046, night) + twi * 0.0007) * (this.fogMul ?? 1);
    if ((this.fogMul ?? 1) > 1.2) this.fog.color.lerp(_fogBlue, 0.35);      // Hafennebel: blaugrau
    if (M) { _fogS.setRGB(M.fog[0], M.fog[1], M.fog[2]); this.fog.color.lerp(_fogS, M.fogK); this.fog.density *= M.fogD; }
    if (this.dayLook) this.fog.density *= 1 - 0.35 * this.dayLook * day;

    // Sturmnacht: Blitz (Licht mit Schatten aus Richtung des Blitzes) und Wetterleuchten am Horizont
    if (M && (M.flash > 0.001 || M.glow > 0.001)) {
      const f = M.flash || 0, gl = M.glow || 0;
      U.uZenith.value.lerp(_flashZ, f * 0.55);
      U.uHorizon.value.lerp(_flashH, Math.min(1, f * 0.7 + gl * 0.3));
      if (f > 0.001) {
        const fd = M.flashDir;
        this.sun.intensity = Math.max(lInt, 5 * f); this.sun.color.setRGB(0.8, 0.86, 1.0);
        this.sun.position.set(fx + fd.x * 200, focus.y + Math.max(fd.y, 0.3) * 200, fz + fd.z * 200);
        this.sun.castShadow = this.shadowsOn !== false;
        this.hemi.intensity += f * 1.6;
      }
      this.fog.color.lerp(_flashH, f * 0.45 + gl * 0.12);
    }
    this.state = { sun, day, night, twi, sunColor: sunC, horizon: hz, zenith: z };

    // Umgebungslicht neu berechnen, wenn sich die Zeit merklich bewegt hat
    if (this.envEnabled && Math.abs(hour - this.envHour) > 0.2) this.refreshEnv();
    if (!this.envEnabled && this.scene.environment) { this.scene.environment = null; }
  }

  refreshEnv() {
    this.envHour = this.hour;
    const rt = this.pmrem.fromScene(this.envScene, 0.02);
    if (this.envRT) this.envRT.dispose();
    this.envRT = rt;
    this.scene.environment = rt.texture;
    this.scene.environmentIntensity = lerp(0.25, 0.9, this.state.day ?? 1) + 0.1;
  }

  // Farbe des Horizonts als CSS (für Titel/Karte)
  horizonCss() { return '#' + skyUniforms.uHorizon.value.clone().convertLinearToSRGB().getHexString(); }
}
